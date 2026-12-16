using System;
using System.Drawing;
using System.Linq;
using System.Windows.Forms;

static class WindowChecks
{
    [System.Runtime.InteropServices.DllImport("user32.dll")]
    static extern bool SetProcessDPIAware();

    static void CheckRestart()
    {
        var now = DateTime.UtcNow;
        var guard = new RestartGuard(now);
        var existing = now.AddMinutes(-5);
        if (guard.AskOnce(existing, false) || guard.AskOnce(now.AddSeconds(1), true) ||
            !guard.AskOnce(existing, true) || guard.AskOnce(existing, true))
            throw new Exception("Existing ordinary launch must prompt exactly once");
        if (guard.ShouldRestart(now.AddMinutes(-5), true) || guard.ShouldRestart(now.AddSeconds(2), false))
            throw new Exception("Existing playback or special launch was not preserved");
        if (!guard.ShouldRestart(now.AddSeconds(1), true)) throw new Exception("Original shortcut missed");
        guard.Begin(now.AddSeconds(2));
        if (guard.ShouldRestart(now.AddMinutes(1), true)) throw new Exception("Duplicate window restarted");
        guard.Idle();
        if (guard.ShouldRestart(now.AddSeconds(5), true)) throw new Exception("Replacement restarted in a loop");
        if (!guard.ShouldRestart(now.AddMinutes(1), true)) throw new Exception("Restart stayed disabled");
        guard.Begin(now.AddMinutes(1));
        guard.ReplacementSeen();
        if (guard.ShouldRestart(now.AddSeconds(-1), true) || guard.ShouldRestart(now.AddMinutes(2), false))
            throw new Exception("Replacement removed existing playback protection");
        if (!guard.ShouldRestart(now.AddMinutes(1).AddSeconds(1), true))
            throw new Exception("New process missed when the two launches have no idle scan between them");
        guard.Idle();
        if (!guard.ShouldRestart(now.AddMinutes(1).AddSeconds(3), true)) throw new Exception("Next shortcut missed");
        guard.Begin(now.AddMinutes(2));
        guard.ReplacementSeen();
        guard.Idle();
        if (!guard.ShouldRestart(now.AddMinutes(2).AddSeconds(4), true))
            throw new Exception("Exit during startup blocked the next shortcut");
        foreach (double zoom in new[] { 1, 1.25, 1.5, 1.75, 2, 2.5, 3 }) {
            var area = new System.Windows.Rect(-1920, 150, 1800, 1050);
            var close = new System.Windows.Rect(area.Right - 64 * zoom, area.Top + 22 * zoom, 32 * zoom, 32 * zoom);
            if (!Bilibili.CaptionGeometry(area, close)) throw new Exception("Caption not recognized");
            close.Offset(-42 * zoom, 0);
            if (Bilibili.CaptionGeometry(area, close)) throw new Exception("Maximize mistaken for Close");
        }
        Console.WriteLine("Restart guard OK");
    }

    static void CheckText(Control control, float scale)
    {
        var size = TextRenderer.MeasureText(control.Text, control.Font, new Size(control.Width, int.MaxValue),
            TextFormatFlags.WordBreak | TextFormatFlags.NoPrefix);
        if (size.Height > control.Height || size.Width > control.Width)
            throw new Exception("Text does not fit at " + scale + ": " + control.Text + " " + size + " " + control.Size);
    }

    [STAThread]
    static void Main(string[] args)
    {
        SetProcessDPIAware();
        CheckRestart();
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        foreach (float scale in new[] { 1f, 1.25f, 1.5f, 1.75f, 2f, 2.5f, 3f })
        using (var window = new BtrWindow(scale)) {
            window.ShowState("正在重新開啟 B 站", "正在退出。", "", false);
            if (window.Controls.OfType<Button>().Single().Enabled) throw new Exception("Restart allowed twice");
            window.ShowState("等候 B 站開啟", "按下方按鈕可直接啟動，省去重開時間。用原本的 B 站捷徑開啟時，BTR 仍會自動重開一次。", "直接開啟 B 站並加速", false);
            foreach (Control c in window.Controls) CheckText(c, scale);
            window.ShowState("B 站已在執行", "已保留目前的播放。想啟用加速時，可按下方按鈕重新開啟 B 站。", "重新開啟並加速", false);
            var handle = window.Handle;
            window.PerformAutoScale();
            window.PerformLayout();
            var controls = window.Controls.Cast<Control>().ToArray();
            var button = controls.OfType<Button>().Single();
            if (!button.Enabled || button.Text != "重新開啟並加速") throw new Exception("Missing action");
            foreach (var c in controls) {
                if (!window.ClientRectangle.Contains(c.Bounds)) throw new Exception("Clipped: " + c.Text);
                if (controls.Any(other => other != c && c.Bounds.IntersectsWith(other.Bounds)))
                    throw new Exception("Overlap: " + c.Text);
                CheckText(c, scale);
            }
            window.ShowState("影片加速已生效", "已下載 264.05 MB  ·  7680 × 4320\n最近跳轉到出畫的時間（秒）\n未緩衝 0.74   ·   未緩衝 1.55   ·   未緩衝 0.43", "暫停加速", true);
            foreach (var c in controls) CheckText(c, scale);
            using (var bitmap = new Bitmap(window.Width, window.Height)) {
                window.DrawToBitmap(bitmap, new Rectangle(Point.Empty, bitmap.Size));
                // Hidden forms may not paint child windows. Render each one at its actual client coordinates.
                var origin = window.PointToScreen(Point.Empty);
                foreach (var control in controls) {
                    var bounds = control.Bounds;
                    bounds.Offset(origin.X - window.Left, origin.Y - window.Top);
                    control.DrawToBitmap(bitmap, bounds);
                }
                if (args.Length == 1 && scale == 1.75f) bitmap.Save(args[0], System.Drawing.Imaging.ImageFormat.Png);
            }
            Console.WriteLine("{0:P0} layout and text OK, action {1}", scale, button.Bounds);
        }
    }
}
