using System;
using System.ComponentModel;
using System.Diagnostics;
using System.Drawing;
using System.Management;
using System.Net.Http;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;

// A new client may have several windows. Only its first discovery can spend
// this restart, and a replacement that drops its launch options cannot loop.
internal sealed class RestartGuard
{
    readonly DateTime startedAt;
    DateTime armedAfter;
    bool attempted;

    internal RestartGuard(DateTime now) { startedAt = armedAfter = now; }
    internal bool ShouldRestart(DateTime started, bool plain)
    {
        return plain && !attempted && started >= armedAfter;
    }

    internal void Begin(DateTime now)
    {
        attempted = true;
        armedAfter = now.AddSeconds(30);
    }

    // A replacement with the expected options ends the loop guard even if
    // its home page hasn't loaded. The next process may arrive before Idle.
    internal void ReplacementSeen() { armedAfter = startedAt; attempted = false; }
    internal void Idle() { attempted = false; }
}

internal sealed class Program
{
    [System.Runtime.InteropServices.DllImport("user32.dll")]
    static extern bool SetProcessDPIAware();

    [STAThread]
    static void Main()
    {
        SetProcessDPIAware();
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        bool first;
        using (var show = new EventWaitHandle(false, EventResetMode.AutoReset, @"Local\BTR.Temporary.Desktop.Show", out first)) {
            if (!first) { show.Set(); return; }
            float scale;
            using (var graphics = Graphics.FromHwnd(IntPtr.Zero)) scale = graphics.DpiX / 96f;
            using (var form = new BtrWindow(scale)) {
                Program app;
                using (var self = Process.GetCurrentProcess())
                    app = new Program(form, self.StartTime.ToUniversalTime());
                var ui = SynchronizationContext.Current;
                var listener = ThreadPool.RegisterWaitForSingleObject(show, (state, expired) => {
                    ui.Post(_ => { if (!app.closing && !form.IsDisposed) form.RestoreWindow(); }, null);
                }, null, Timeout.Infinite, false);
                try { Application.Run(form); }
                finally { listener.Unregister(null); app.Release(); app.timer.Dispose(); }
            }
        }
    }

    readonly BtrWindow window;
    readonly RestartGuard restart;
    readonly System.Windows.Forms.Timer timer = new System.Windows.Forms.Timer();
    Bilibili client;
    Player player;
    DateTime since, burstUntil;
    volatile bool closing;
    bool busy, pending, failed, paused, restartRequested;
    int discoveryRetries;
    bool? changeEnabled;

    Program(BtrWindow form, DateTime started)
    {
        restart = new RestartGuard(started);
        window = form;
        window.Command += () => {
            if (failed) { failed = false; Release(); }
            else if (player != null) changeEnabled = paused;
            else if (!busy && client != null && client.PlainLaunch) restartRequested = true;
            Wake();
        };
        timer.Tick += (sender, e) => {
            if (client != null || discoveryRetries > 0 || Bilibili.HomeVisible()) Wake();
        };
        window.WindowOpened += pid => {
            if (closing || (failed && client != null)) return;
            if (client != null) {
                if (pid != client.Pid || player == null) return;
                burstUntil = DateTime.UtcNow.AddSeconds(3);
            } else {
                if (!Bilibili.IsClientWindow(pid)) return;
                discoveryRetries = 4;
            }
            Wake();
        };
        window.Shown += (sender, e) => {
            Wake();
        };
        window.FormClosing += (sender, e) => {
            if (e.CloseReason == CloseReason.WindowsShutDown || window.IsDisposed) return;
            if (closing && !busy && player == null) return;
            e.Cancel = true;
            if (closing) return;
            closing = true;
            timer.Stop();
            window.ShowState("正在停止", "正在結束本次連線。", "", false);
            if (!busy) window.BeginInvoke(new Action(Finish));
        };
    }

    void Release()
    {
        timer.Stop();
        if (player != null) player.Dispose();
        if (client != null) client.Dispose();
        client = null;
        player = null;
        changeEnabled = null;
        failed = paused = restartRequested = false;
    }

    async void Finish()
    {
        try {
            if (player != null) await player.Disconnect();
        } finally {
            Release();
            window.Close();
        }
    }

    void Error(string detail)
    {
        failed = true;
        window.ShowState("暫時無法接入", detail, "重新檢查", false);
    }

    async void Wake()
    {
        if (closing) return;
        if (busy) { pending = true; return; }
        busy = true;
        timer.Stop();
        try {
            do {
                pending = false;
                if (client != null && client.Exited) {
                    Release();
                    restart.Idle();
                    discoveryRetries = 3;
                }
                await Step();
            } while (pending && !closing);
        } catch (InvalidOperationException e) { Error(e.Message); }
          catch (Exception e) {
            if (e is Win32Exception || e is ManagementException || e is UnauthorizedAccessException)
                Error("請確認 B 站和 BTR 都是以一般使用者身分開啟，再重新檢查。");
            else Error("未能連線。錯誤代碼 " + e.HResult.ToString("X8"));
        } finally {
            busy = false;
            if (closing) Finish();
            else if (client == null) {
                // Shell events can be missed while Explorer or the tray restarts.
                timer.Interval = discoveryRetries > 0 ? 450 : 5000;
                timer.Start();
            }
            else if (!failed && player != null) {
                timer.Interval = DateTime.UtcNow < burstUntil ? 300 : paused ? 4000 : 1800;
                timer.Start();
            }
        }
    }

    async Task Restart()
    {
        if (restartRequested) window.Hide();
        restartRequested = false;
        window.ShowState("正在重新開啟 B 站", "已偵測到 B 站。等原視窗正常退出後，BTR 會重新開啟一次並連接播放器。", "", false);
        // Let the newly created main window finish its startup work.
        await Task.Delay(900);
        if (closing || client.Exited) { pending = !closing; return; }
        bool stopped = await Task.Run(() => client.RequestExit(() => closing));
        if (closing) return;
        if (!stopped) {
            if (client.Exited) { pending = true; return; }
            window.ShowState("B 站尚未退出", "如果 B 站已縮到系統匣，請先還原首頁，並把關閉方式設為詢問或退出，再試一次。", "重新開啟並加速", false);
            return;
        }
        await Task.Delay(750);
        if (closing) return;
        var start = await Task.Run(() => client.PrepareRestart());
        if (closing) return;
        Release();
        if (start != null) {
            window.ShowState("正在啟動加速", "正在等候 B 站首頁載入，請稍候。", "", false);
            using (var launched = Process.Start(start)) {
                if (launched == null) throw new InvalidOperationException("未能重新啟動 B 站，請用原捷徑打開。");
                restart.Begin(DateTime.UtcNow);
                discoveryRetries = 8;
            }
        }
        pending = true;
    }

    async Task Step()
    {
        if (client == null) {
            if (discoveryRetries > 0) discoveryRetries--;
            client = await Task.Run(() => Bilibili.Running());
            if (closing) return;
            failed = false;
            if (client == null) {
                restart.Idle();
                if (discoveryRetries > 0) return;
                window.ShowState("等候 B 站開啟", "照常點原本的 B 站捷徑。BTR 會自動重開 B 站一次並接入加速，完全退出後會回到待命。", "縮到系統匣", false);
                return;
            }
            discoveryRetries = 0;
            client.WatchExit(window, Wake);
            if (client.Exited) { pending = true; return; }
            if (client.Port == 0) {
                if (restart.ShouldRestart(client.Started, client.PlainLaunch)) await Restart();
                else if (client.PlainLaunch)
                    window.ShowState("B 站已在執行", "為了保留現有視窗，這次沒有自動重開。按下方按鈕可退出並重開 B 站一次，會中斷目前播放。", "重新開啟並加速", false);
                else
                    window.ShowState("保留目前的 B 站", "這次啟動帶有其他開啟選項。為免遺失原本的內容，BTR 已保留這個視窗。", "縮到系統匣", false);
                return;
            }
            restart.ReplacementSeen();
            player = new Player(client);
            since = DateTime.UtcNow;
            burstUntil = since.AddSeconds(5);
        }
        if (restartRequested) { await Restart(); return; }
        if (player == null || failed) return;
        string state;
        var requested = changeEnabled;
        changeEnabled = null;
        try { state = await player.Refresh(requested); }
        catch (HttpRequestException) { state = "retry"; }
        catch (OperationCanceledException) { state = "retry"; }
        if (closing || client.Exited) return;
        if (state == "waiting" || state == "retry") {
            if ((DateTime.UtcNow - since).TotalSeconds > 18)
                window.ShowState("尚未接上 B 站", "未找到可用的官方頁面。BTR 會繼續等候，無需重開 B 站。", "縮到系統匣", false);
            else window.ShowState("正在連接 B 站", "正在等候官方首頁或播放器載入。", "縮到系統匣", false);
            return;
        }
        since = DateTime.UtcNow;
        paused = state == "disabled";
        long bytes;
        var fields = state.Split(':');
        if (state == "conflict")
            Error("偵測到其他版本的 BTR。為免重複加速，已保留原狀。");
        else if (state == "error")
            Error("這個頁面無法啟用加速，影片仍由官方播放器下載。");
        else if (paused)
            window.ShowState("加速已暫停", "影片改由官方播放器下載。按下方按鈕即可恢復加速。", "恢復加速", true);
        else if (state == "home")
            window.ShowState("已接上 B 站首頁", "請開一段影片。點右上角的閃電小電視，可以調整這次的下載設定。", "暫停加速", true);
        else if (state == "native")
            window.ShowState("目前由官方播放器下載", "已連上播放頁面，這段影片目前沒有加速。", "暫停加速", true);
        else if (state.StartsWith("bytes:") && long.TryParse(fields[1], out bytes) && bytes > 0) {
            var detail = "已下載 " + (bytes / 1048576.0).ToString("0.00") + " MB";
            int width, height;
            if (fields.Length >= 4 && int.TryParse(fields[2], out width) && int.TryParse(fields[3], out height))
                detail += "  ·  " + width + " × " + height;
            if (fields.Length > 4) {
                detail += "\n最近跳轉到出畫的時間（秒）\n";
                for (int i = 4; i < fields.Length && i < 7; i++) {
                    int ms;
                    if (fields[i].Length > 1 && int.TryParse(fields[i].Substring(1), out ms))
                        detail += (i > 4 ? "   ·   " : "") + (fields[i][0] == 'b' ? "已緩衝 " : fields[i][0] == 'r' ? "回看 " : "未緩衝 ") + (ms / 1000.0).ToString("0.00");
                }
            } else detail += "\n拖動進度條後，這裡會顯示跳轉到出畫的時間。";
            window.ShowState("影片加速已生效", detail, "暫停加速", true);
        }
        else window.ShowState("已接上播放器", "正在等候第一段影片資料，下載成功後會在這裡顯示。", "暫停加速", true);
    }
}
