using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Net.Http;
using System.Net.WebSockets;
using System.Reflection;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;

// Communicates only with the two official client pages. The tool accepts no script,
// server address, target ID or launch options from files, command lines or the network.
internal sealed class Player : IDisposable
{
    readonly Bilibili client;
    readonly HttpClient http = new HttpClient(new HttpClientHandler {
        UseProxy = false, AllowAutoRedirect = false, UseCookies = false
    }) { Timeout = TimeSpan.FromSeconds(2), MaxResponseContentBufferSize = 512 * 1024 };
    readonly Dictionary<string, ClientWebSocket> sockets = new Dictionary<string, ClientWebSocket>();
    static readonly JavaScriptSerializer Json = new JavaScriptSerializer();
    const string Gate = "window===top && location.origin==='https://bilipc.bilibili.com' && ['/index.html','/player.html'].includes(location.pathname)";
    static readonly byte[] Check = Command(Gate + " ? window.__BTR_TEMPORARY__?.pulse() || 'new' : 'waiting'");
    static readonly byte[] Pause = Command(Gate + " ? window.__BTR_TEMPORARY__?.pulse(false) : 'waiting'");
    static readonly byte[] Resume = Command(Gate + " ? window.__BTR_TEMPORARY__?.pulse(true) : 'waiting'");
    static readonly byte[] Stop = Command(Gate + " ? window.__BTR_TEMPORARY__?.end() : 'waiting'");
    static readonly byte[] Load = Command(Bundle());

    internal Player(Bilibili app) { client = app; }

    static string Resource(string name)
    {
        using (var reader = new StreamReader(Assembly.GetExecutingAssembly().GetManifestResourceStream(name)))
            return reader.ReadToEnd();
    }
    internal static string Bundle()
    {
        string[] names = { "range-core", "cdn-resolver", "idm-downloader", "native-range-transport",
            "runtime-notices", "diagnostic-report", "stats-panel", "settings", "page-hook", "panel-bridge",
            "settings-panel", "player-settings", "settings-view" };
        var modules = string.Join("\n", names.Select(name => Resource(name + ".js")));
        return Resource("session.js").Replace("/* BTR_MODULES */", modules)
            .Replace("__BTR_VERSION__", "2026.11.15.1 · 臨時版").Replace("__BTR_CHANNEL__", "stable");
    }

    static byte[] Command(string expression)
    {
        return Encoding.UTF8.GetBytes(Json.Serialize(new {
            id = 1, method = "Runtime.evaluate", @params = new { expression, returnByValue = true }
        }));
    }
    internal static bool Eligible(string url, string id)
    {
        Uri page;
        return Uri.TryCreate(url, UriKind.Absolute, out page) && page.Scheme == "https" &&
            page.Host == "bilipc.bilibili.com" && page.IsDefaultPort && page.UserInfo == "" &&
            (page.AbsolutePath == "/index.html" || page.AbsolutePath == "/player.html") &&
            id != null && Regex.IsMatch(id, @"\A[0-9a-fA-F]{32}\z");
    }

    sealed class Page { public string type { get; set; } public string url { get; set; } public string id { get; set; } }
    sealed class Reply {
        public int id { get; set; }
        public Reply result { get; set; }
        public object exceptionDetails { get; set; }
        public string value { get; set; }
    }
    static async Task<string> Request(ClientWebSocket socket, byte[] message, CancellationToken token)
    {
        await socket.SendAsync(new ArraySegment<byte>(message), WebSocketMessageType.Text, true, token);
        var buffer = new byte[32768];
        while (true) {
            int count = 0;
            WebSocketReceiveResult data;
            do {
                if (count == buffer.Length) throw new InvalidDataException("頁面回覆過長。");
                data = await socket.ReceiveAsync(new ArraySegment<byte>(buffer, count, buffer.Length-count), token);
                if (data.MessageType != WebSocketMessageType.Text) throw new WebSocketException();
                count += data.Count;
            } while (!data.EndOfMessage);
            var reply = Json.Deserialize<Reply>(Encoding.UTF8.GetString(buffer, 0, count));
            if (reply.id != 1) continue;
            if (reply.result == null || reply.result.exceptionDetails != null) return "error";
            return reply.result.result == null ? "waiting" : reply.result.result.value;
        }
    }

    internal async Task<string> Refresh(bool? enabled)
    {
        if (!client.Listening()) return "waiting";
        string endpoint = "127.0.0.1:" + client.Port;
        string json = await http.GetStringAsync("http://" + endpoint + "/json/list");
        var pages = Json.Deserialize<Page[]>(json).Where(p => p.type == "page" && Eligible(p.url, p.id))
            .OrderByDescending(p => p.url.StartsWith("https://bilipc.bilibili.com/player.html")).ToArray();
        foreach (var id in sockets.Keys.Where(id => !pages.Any(p => p.id == id)).ToArray()) {
            sockets[id].Dispose(); sockets.Remove(id);
        }
        string best = "waiting";
        foreach (var page in pages) {
            ClientWebSocket socket = null;
            using (var timeout = new CancellationTokenSource(2500)) {
                try {
                    string result;
                    if (!sockets.TryGetValue(page.id, out socket)) {
                        socket = new ClientWebSocket();
                        sockets.Add(page.id, socket);
                        socket.Options.Proxy = null;
                        var url = new Uri("ws://" + endpoint + "/devtools/page/" + page.id);
                        await socket.ConnectAsync(url, timeout.Token);
                        result = await Request(socket, Load, timeout.Token);
                    } else {
                        result = await Request(socket, Check, timeout.Token);
                        if (result == "new") result = await Request(socket, Load, timeout.Token);
                    }
                    if (result == "conflict" || result == "error") return result;
                    if (enabled.HasValue && result != "waiting") {
                        result = await Request(socket, enabled.Value ? Resume : Pause, timeout.Token);
                        enabled = null; // The other windows receive this change via BroadcastChannel.
                    }
                    if (best == "waiting" || best == "retry" || (best == "home" && result == "native") ||
                        result.StartsWith("bytes:")) best = result;
                } catch (Exception error) {
                    if (socket != null) socket.Dispose();
                    sockets.Remove(page.id);
                    if (!(error is WebSocketException || error is OperationCanceledException || error is IOException)) throw;
                    if (best == "waiting") best = "retry";
                }
            }
        }
        return best;
    }

    internal async Task Disconnect()
    {
        using (var timeout = new CancellationTokenSource(1400)) {
            foreach (var socket in sockets.Values) {
                if (socket.State != WebSocketState.Open) continue;
                try { await Request(socket, Stop, timeout.Token); }
                catch (WebSocketException) { continue; } // Client closed first. A lost link also expires in-page.
                catch (OperationCanceledException) { break; }
            }
        }
    }
    public void Dispose()
    {
        foreach (var socket in sockets.Values) socket.Dispose();
        sockets.Clear();
        http.Dispose();
    }
}
