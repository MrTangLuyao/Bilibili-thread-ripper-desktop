using System;
using System.ComponentModel;
using System.Diagnostics;
using System.IO;
using System.Management;
using System.Net;
using System.Net.Sockets;
using System.Runtime.InteropServices;
using System.Security.Cryptography.X509Certificates;
using System.Threading;
using System.Windows.Automation;
using System.Text.RegularExpressions;

// Only the signed Windows desktop client in the user's current session is eligible.
internal sealed class Bilibili : IDisposable
{
    const string Name = "哔哩哔哩";
    readonly Process main;
    readonly string Path;
    internal readonly int Port;
    internal readonly bool PlainLaunch;
    internal readonly DateTime Started;
    internal int Pid { get { return main.Id; } }
    internal bool Exited { get { return main.HasExited; } }

    Bilibili(Process process, string args)
    {
        main = process;
        Path = main.MainModule.FileName;
        Validate(Path);
        Started = main.StartTime.ToUniversalTime();
        PlainLaunch = string.Equals(args.Trim().Trim('"'), Path, StringComparison.OrdinalIgnoreCase);
        var match = Regex.Match(args, @"(?:^|\s)--remote-debugging-port=(\d{1,5})(?=\s|$)");
        if (match.Success) {
            int value = int.Parse(match.Groups[1].Value);
            if (value > 0 && value < 65536) Port = value;
        }
    }

    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    static extern IntPtr FindWindow(string className, string title);
    [DllImport("user32.dll")]
    static extern uint GetWindowThreadProcessId(IntPtr window, out int pid);
    [DllImport("user32.dll")]
    static extern bool IsIconic(IntPtr window);
    [DllImport("user32.dll")]
    static extern bool ShowWindowAsync(IntPtr window, int command);

    static IntPtr HomeWindow()
    {
        return FindWindow("Chrome_WidgetWin_1", "哔哩哔哩 (゜-゜)つロ 干杯~-bilibili");
    }

    // Cheap idle check only. Running() still verifies session, image and publisher.
    internal static bool HomeVisible()
    {
        return HomeWindow() != IntPtr.Zero;
    }

    internal static bool IsClientWindow(int pid)
    {
        try {
            using (var process = Process.GetProcessById(pid)) return process.ProcessName == Name;
        } catch (ArgumentException) { return false; } // Transient window already gone.
          catch (InvalidOperationException) { return false; }
          catch (Win32Exception) { return false; } // A window in another security context.
    }

    internal static Bilibili Running()
    {
        int session;
        using (var self = Process.GetCurrentProcess()) session = self.SessionId;
        using (var query = new ManagementObjectSearcher(
            "SELECT ProcessId, CommandLine FROM Win32_Process WHERE Name='哔哩哔哩.exe' AND SessionId=" + session))
        using (var rows = query.Get()) {
            foreach (ManagementObject row in rows) using (row) {
                var args = (string)row["CommandLine"];
                if (args == null || args.Contains("--type=")) continue;
                Process p;
                try { p = Process.GetProcessById(Convert.ToInt32(row["ProcessId"])); }
                catch (ArgumentException) { continue; }
                try {
                    if (p.ProcessName == Name && !p.HasExited && p.SessionId == session)
                        return new Bilibili(p, args);
                } catch (Exception e) {
                    bool gone = p.HasExited;
                    p.Dispose();
                    if (gone && (e is InvalidOperationException || e is Win32Exception)) continue;
                    throw;
                }
                p.Dispose();
            }
        }
        return null;
    }

    internal void WatchExit(ISynchronizeInvoke ui, Action wake)
    {
        main.SynchronizingObject = ui;
        main.Exited += (sender, e) => wake();
        main.EnableRaisingEvents = true;
    }

    public void Dispose() { main.Dispose(); }
    [DllImport("user32.dll")]
    static extern uint GetDpiForWindow(IntPtr window);

    // The client's caption is custom. Windows' standard close message only hides it.
    // Hit-test the caption, then verify all three controls. Never click a screen coordinate.
    AutomationElement CloseButton(AutomationElement document, IntPtr handle, System.Windows.Rect area, bool scan)
    {
        double scale = GetDpiForWindow(handle) / 96.0;
        var point = new System.Windows.Point(area.Right - 48 * scale, area.Top + 38 * scale);
        var image = AutomationElement.FromPoint(point);
        if (image != null && image.Current.ProcessId == Pid && image.Current.ControlType == ControlType.Image) {
            var hit = CaptionButton(image, area);
            if (hit != null) return hit;
        }
        // During startup the caption often appears before the feed has finished rendering.
        if (!scan) return null;
        // A covering window must not prevent discovery or receive a click.
        foreach (AutomationElement icon in document.FindAll(TreeScope.Descendants,
            new PropertyCondition(AutomationElement.ControlTypeProperty, ControlType.Image))) {
            var bounds = icon.Current.BoundingRectangle;
            if (bounds.IsEmpty || bounds.Left < area.Right - 110 * scale ||
                bounds.Top > area.Top + 90 * scale || icon.Current.ProcessId != Pid) continue;
            var found = CaptionButton(icon, area);
            if (found != null) return found;
        }
        return null;
    }

    internal static bool CaptionGeometry(System.Windows.Rect area, System.Windows.Rect box)
    {
        if (box.IsEmpty || box.Width < 24 || box.Width > 144 || Math.Abs(box.Width - box.Height) > 3)
            return false;
        // Electron's zoom can differ from Windows scaling on a second monitor.
        double unit = box.Width / 32;
        return Math.Abs(area.Right - box.Right - 32 * unit) <= 10 * unit &&
            Math.Abs(box.Top - area.Top - 22 * unit) <= 10 * unit;
    }

    static AutomationElement CaptionButton(AutomationElement image, System.Windows.Rect area)
    {
        var tree = TreeWalker.RawViewWalker;
        var button = tree.GetParent(image);
        if (button == null || button.Current.ControlType != ControlType.Custom ||
            tree.GetNextSibling(button) != null) return null;
        var box = button.Current.BoundingRectangle;
        if (!CaptionGeometry(area, box)) return null;
        double scale = box.Width / 32;
        var sibling = button;
        for (int n = 1; n <= 2; n++) {
            sibling = tree.GetPreviousSibling(sibling);
            if (sibling == null || sibling.Current.ControlType != ControlType.Custom) return null;
            var other = sibling.Current.BoundingRectangle;
            if (Math.Abs(box.Top - other.Top) > 2 || Math.Abs(box.Width - other.Width) > 2 ||
                Math.Abs(box.Left - other.Left - n * 42 * scale) > 4) return null;
        }
        return button;
    }

    static AutomationElement Option(AutomationElement dialog, string text, ControlType type)
    {
        var controls = dialog.FindAll(TreeScope.Descendants, new AndCondition(
            new PropertyCondition(AutomationElement.NameProperty, text),
            new PropertyCondition(AutomationElement.ControlTypeProperty, type)));
        // Electron also exposes the outer label. The nested control holds the actual state.
        return controls.Count == 0 ? null : controls[controls.Count - 1];
    }

    bool ConfirmExit(AutomationElement root, System.Windows.Rect area, Func<bool> cancelled, bool scan)
    {
        // Locate the dialog heading without walking the whole video feed.
        const string heading = "点击关闭按钮以后：";
        var label = AutomationElement.FromPoint(new System.Windows.Point(
            area.Left + area.Width / 2, area.Top + area.Height / 2 - 74 * captionScale));
        if (label == null || label.Current.ProcessId != Pid || label.Current.Name != heading) {
            if (!scan) return false;
            label = root.FindFirst(TreeScope.Descendants,
                new PropertyCondition(AutomationElement.NameProperty, heading));
        }
        if (label == null) return false;
        var dialog = TreeWalker.RawViewWalker.GetParent(label);
        // A hit on the text can return an inner text run instead of the heading.
        for (int level = 0; level < 3 && dialog != null &&
            dialog.Current.BoundingRectangle.Height < 120 * captionScale; level++)
            dialog = TreeWalker.RawViewWalker.GetParent(dialog);
        if (dialog == null || dialog.Current.ProcessId != Pid || dialog.Current.BoundingRectangle.Width >= area.Width)
            return false;
        var exit = Option(dialog, "退出应用", ControlType.RadioButton);
        var remember = Option(dialog, "不再提示", ControlType.CheckBox);
        var ok = Option(dialog, "确定", ControlType.Button);
        if (exit == null || remember == null || ok == null || cancelled()) return false;
        object toggle, selection, confirm;
        if (!remember.TryGetCurrentPattern(TogglePattern.Pattern, out toggle) ||
            !exit.TryGetCurrentPattern(SelectionItemPattern.Pattern, out selection) ||
            !ok.TryGetCurrentPattern(InvokePattern.Pattern, out confirm)) return false;
        var save = (TogglePattern)toggle;
        var choice = (SelectionItemPattern)selection;
        if (save.Current.ToggleState != ToggleState.Off) return false;
        if (!choice.Current.IsSelected) {
            object select;
            if (!exit.TryGetCurrentPattern(InvokePattern.Pattern, out select)) return false;
            ((InvokePattern)select).Invoke();
        }
        for (int i = 0; i < 10 && !choice.Current.IsSelected; i++) Thread.Sleep(80);
        if (!choice.Current.IsSelected || save.Current.ToggleState != ToggleState.Off || cancelled()) return false;
        // Confirmation can destroy the dialog before Windows finishes returning
        // from Invoke. The actual process exit is still the only launch signal.
        try { ((InvokePattern)confirm).Invoke(); }
        catch (ElementNotAvailableException) { return true; }
        catch (COMException) { return true; }
        return true;
    }

    static bool IsTransientUiError(Exception e)
    {
        return e is ElementNotAvailableException || e is COMException;
    }

    internal bool RequestExit(Func<bool> cancelled)
    {
        if (!PlainLaunch) return false;
        var clock = Stopwatch.StartNew();
        bool closeRequested = false;
        int dialogChecks = 0;
        long requestedAt = 0;
        while (clock.ElapsedMilliseconds < 24000 && !cancelled() && !Exited) {
            try {
                if (!closeRequested) {
                    requestedAt = clock.ElapsedMilliseconds;
                    TryClose(cancelled, ref closeRequested, requestedAt >= 2500);
                } else if (clock.ElapsedMilliseconds - requestedAt > 12000) break;
            } catch (Exception e) {
                // Re-read the dialog after a repaint, without invoking Close twice.
                if (!IsTransientUiError(e)) throw;
            }
            if (main.WaitForExit(clock.ElapsedMilliseconds < 2500 ? 50 : 220)) return closeRequested;
            if (!closeRequested || cancelled()) continue;
            try {
                var handle = HomeWindow();
                int owner;
                if (handle == IntPtr.Zero || GetWindowThreadProcessId(handle, out owner) == 0 || owner != Pid)
                    handle = closeHandle;
                if (GetWindowThreadProcessId(handle, out owner) == 0 || owner != Pid) continue;
                var root = AutomationElement.FromHandle(handle);
                if (!ConfirmExit(root, root.Current.BoundingRectangle, cancelled,
                    ++dialogChecks >= 5)) continue;
            } catch (Exception e) {
                if (!IsTransientUiError(e)) throw;
                continue;
            }
            for (int tick = 0; tick < 80 && !cancelled(); tick++)
                if (main.WaitForExit(250)) return true;
            break;
        }
        return closeRequested && Exited;
    }

    IntPtr closeHandle;
    double captionScale;
    void TryClose(Func<bool> cancelled, ref bool closeRequested, bool scan)
    {
        main.Refresh();
        var handle = HomeWindow();
        int owner;
        if (handle == IntPtr.Zero || GetWindowThreadProcessId(handle, out owner) == 0 || owner != Pid) {
            handle = main.MainWindowHandle;
            if (handle == IntPtr.Zero || !main.MainWindowTitle.Contains(Name)) return;
        }
        if (IsIconic(handle)) { ShowWindowAsync(handle, 9); return; }
        if (handle != IntPtr.Zero) {
            var root = AutomationElement.FromHandle(handle);
            // Asking Electron for its document makes the individual caption controls
            // available. Until then a hit test only returns the whole window.
            var document = root.FindFirst(TreeScope.Descendants, new AndCondition(
                new PropertyCondition(AutomationElement.ControlTypeProperty, ControlType.Document),
                new NotCondition(new PropertyCondition(AutomationElement.NameProperty, "Chrome Legacy Window"))));
            var area = root.Current.BoundingRectangle;
            var close = document != null && document.Current.Name.Contains(Name) ? CloseButton(document, handle, area, scan) : null;
            object invoke;
            if (close != null && close.TryGetCurrentPattern(InvokePattern.Pattern, out invoke) && !cancelled()) {
                closeHandle = handle;
                captionScale = close.Current.BoundingRectangle.Width / 32;
                closeRequested = true;
                ((InvokePattern)invoke).Invoke();
            }
        }
    }

    // Prepare only after the old instance has released its single-instance lock.
    internal ProcessStartInfo PrepareRestart()
    {
        if (!PlainLaunch || !Exited) return null;
        return PrepareStart(Path);
    }

    internal static ProcessStartInfo PrepareStart(string path)
    {
        using (var other = Running()) if (other != null) return null;
        Validate(path);
        int port;
        var local = new TcpListener(IPAddress.Loopback, 0);
        try {
            local.Start();
            port = ((IPEndPoint)local.LocalEndpoint).Port;
        } finally { local.Stop(); }
        return new ProcessStartInfo(path, "--remote-debugging-address=127.0.0.1 --remote-debugging-port=" + port) {
            UseShellExecute = false, WorkingDirectory = System.IO.Path.GetDirectoryName(path)
        };
    }

    // Match the listening process, port and loopback address before making a connection.
    [DllImport("iphlpapi.dll")]
    static extern int GetExtendedTcpTable(IntPtr table, ref int size, bool ordered, int family, int kind, int reserved);
    internal bool Listening()
    {
        int size = 0;
        const int IPv4 = 2, OwnerPidListeners = 3;
        int code = GetExtendedTcpTable(IntPtr.Zero, ref size, false, IPv4, OwnerPidListeners, 0);
        if (code != 122) throw new Win32Exception(code);
        IntPtr table = Marshal.AllocHGlobal(size);
        try {
            code = GetExtendedTcpTable(table, ref size, false, IPv4, OwnerPidListeners, 0);
            if (code == 122) return false;
            if (code != 0) throw new Win32Exception(code);
            int count = Marshal.ReadInt32(table);
            for (int i = 0; i < count; i++) {
                int row = 4 + i * 24;
                if (Marshal.ReadInt32(table, row + 20) == Pid &&
                    Marshal.ReadInt32(table, row + 4) == 0x0100007f &&
                    (ushort)IPAddress.NetworkToHostOrder(Marshal.ReadInt16(table, row + 8)) == Port) return true;
            }
            return false;
        } finally { Marshal.FreeHGlobal(table); }
    }

    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    sealed class FileInfoTrust
    {
        public int Size = Marshal.SizeOf(typeof(FileInfoTrust));
        public string File;
        public IntPtr Handle, KnownSubject;
    }
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    sealed class Trust
    {
        public int Size = Marshal.SizeOf(typeof(Trust));
        public IntPtr Policy, Sip;
        public int NoUI = 2, Revocation, FileChoice = 1;
        public IntPtr Info;
        public int Action;
        public IntPtr State, Url;
        public int CacheOnly = 0x1000, Context;
        public IntPtr SignatureSettings;
    }
    [DllImport("wintrust.dll", ExactSpelling = true)]
    static extern int WinVerifyTrust(IntPtr window, [In] ref Guid policy, [In] Trust data);

    internal string ClientPath { get { return Path; } }

    static void Validate(string Path)
    {
        if (!string.Equals(System.IO.Path.GetFileName(Path), Name + ".exe", StringComparison.OrdinalIgnoreCase) ||
            !File.Exists(Path) || !File.Exists(System.IO.Path.Combine(System.IO.Path.GetDirectoryName(Path), "resources", "app.asar")))
            throw new InvalidOperationException("沒有找到官方客戶端，請先用原來的捷徑開啟 B 站。");
        var policy = new Guid("00AAC56B-CD44-11D0-8CC2-00C04FC295EE");
        var file = new FileInfoTrust { File = Path };
        var data = new Trust { Info = Marshal.AllocHGlobal(file.Size) };
        try {
            Marshal.StructureToPtr(file, data.Info, false);
            if (WinVerifyTrust(new IntPtr(-1), ref policy, data) != 0)
                throw new InvalidOperationException("Windows 未能確認官方程式簽名，已停止接入。");
        } finally {
            Marshal.DestroyStructure(data.Info, typeof(FileInfoTrust));
            Marshal.FreeHGlobal(data.Info);
        }
        using (var cert = new X509Certificate2(X509Certificate.CreateFromSignedFile(Path)))
            if (cert.GetNameInfo(X509NameType.SimpleName, false) != "上海哔哩哔哩科技有限公司")
                throw new InvalidOperationException("發行者不符合本版支援的 B 站簽名，已停止接入。");
    }
}
