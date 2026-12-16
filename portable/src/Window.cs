using System;
using System.Drawing;
using System.Runtime.InteropServices;
using System.Windows.Forms;

internal sealed class BtrWindow : Form
{
    static readonly Color Navy = Color.FromArgb(27, 39, 65);
    static readonly Color Ink = Color.FromArgb(76, 88, 110);
    static readonly Color Pink = Color.FromArgb(180, 39, 94);
    static readonly Color PalePink = Color.FromArgb(253, 236, 243);
    static readonly Color PaleGreen = Color.FromArgb(223, 245, 234);
    readonly Label status, heading, description;
    readonly Button action;
    readonly float scale;
    readonly ContextMenuStrip menu = new ContextMenuStrip();
    readonly NotifyIcon tray = new NotifyIcon();
    readonly ToolStripMenuItem summary, toggle, primary;
    readonly Icon brand;

    internal event Action Command;
    internal event Action<int> WindowOpened;
    int shellMessage;

    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    static extern int RegisterWindowMessage(string name);
    [DllImport("user32.dll")]
    static extern bool RegisterShellHookWindow(IntPtr handle);
    [DllImport("user32.dll")]
    static extern bool DeregisterShellHookWindow(IntPtr handle);
    [DllImport("user32.dll")]
    static extern uint GetWindowThreadProcessId(IntPtr handle, out int pid);

    protected override void OnHandleCreated(EventArgs e)
    {
        base.OnHandleCreated(e);
        shellMessage = RegisterWindowMessage("SHELLHOOK");
        if (shellMessage != 0 && !RegisterShellHookWindow(Handle)) shellMessage = 0;
    }

    protected override void OnHandleDestroyed(EventArgs e)
    {
        if (shellMessage != 0) DeregisterShellHookWindow(Handle);
        base.OnHandleDestroyed(e);
    }

    protected override void WndProc(ref Message m)
    {
        const int WindowCreated = 1;
        if (shellMessage != 0 && m.Msg == shellMessage && m.WParam == (IntPtr)WindowCreated && WindowOpened != null) {
            int pid;
            if (GetWindowThreadProcessId(m.LParam, out pid) != 0) WindowOpened(pid);
        }
        base.WndProc(ref m);
    }

    // All coordinates and font sizes start at 96 dpi. Never scale an already sized control.
    int Px(int value) { return (int)Math.Round(scale * value, MidpointRounding.AwayFromZero); }
    Rectangle Box(int x, int y, int w, int h) { return new Rectangle(Px(x), Px(y), Px(w), Px(h)); }

    internal BtrWindow(float displayScale)
    {
        scale = displayScale;
        AutoScaleMode = AutoScaleMode.None;
        SuspendLayout();
        BackColor = Color.FromArgb(245, 247, 252);
        ForeColor = Navy;
        FormBorderStyle = FormBorderStyle.FixedSingle;
        MaximizeBox = false;
        StartPosition = FormStartPosition.CenterScreen;
        ClientSize = new Size(Px(488), Px(386));
        DoubleBuffered = true;
        Icon = new Icon(typeof(BtrWindow), "BTR.ico");
        brand = new Icon(Icon, Px(46), Px(46));

        MakeLabel("BTR", 83, 17, 168, 32, 24, Navy, BackColor, FontStyle.Bold);
        MakeLabel("B 站桌面加速", 84, 49, 194, 22, 14, Ink, BackColor);
        status = MakeLabel("", 373, 29, 91, 30, 14, Pink, PalePink, FontStyle.Bold);
        status.TextAlign = ContentAlignment.MiddleCenter;
        heading = MakeLabel("", 46, 109, 396, 38, 24, Navy, Color.White, FontStyle.Bold);
        description = MakeLabel("", 46, 155, 396, 80, 16, Ink, Color.White);
        action = new Button {
            Bounds = Box(46, 244, 396, 44), BackColor = Pink, ForeColor = Color.White,
            Font = new Font("Microsoft JhengHei UI", Px(16), FontStyle.Bold, GraphicsUnit.Pixel),
            FlatStyle = FlatStyle.Flat, UseVisualStyleBackColor = false, Cursor = Cursors.Hand
        };
        action.FlatAppearance.BorderSize = 0;
        action.FlatAppearance.MouseOverBackColor = Color.FromArgb(158, 29, 80);
        action.Click += (sender, e) => RunAction();
        Controls.Add(action);
        AcceptButton = action;
        MakeLabel("按「−」縮到系統匣，按「×」退出 BTR。\n完全退出 B 站後，本機連線才會關閉。",
            25, 326, 438, 54, 14, Ink, BackColor);

        menu.ShowImageMargin = false;
        summary = new ToolStripMenuItem { Enabled = false };
        toggle = new ToolStripMenuItem("顯示主視窗", null, (sender, e) => {
            if (Visible) Hide();
            else RestoreWindow();
        });
        primary = new ToolStripMenuItem("", null, (sender, e) => RunAction());
        menu.Items.AddRange(new ToolStripItem[] {
            summary, new ToolStripSeparator(), toggle, primary, new ToolStripSeparator(),
            new ToolStripMenuItem("退出 BTR", null, (sender, e) => Close())
        });
        tray.Icon = Icon;
        tray.ContextMenuStrip = menu;
        tray.MouseClick += (sender, e) => { if (e.Button == MouseButtons.Left) RestoreWindow(); };
        tray.BalloonTipClicked += (sender, e) => RestoreWindow();
        Shown += (sender, e) => tray.Visible = true;
        Resize += (sender, e) => { if (WindowState == FormWindowState.Minimized) Hide(); };
        VisibleChanged += (sender, e) => toggle.Text = Visible ? "縮到系統匣" : "顯示主視窗";
        ShowState("等候啟動", "正在準備加速，請稍候。", "", false);
        ResumeLayout(false);
    }

    internal void RestoreWindow()
    {
        // Show re-applies the last native window state, so restore after showing.
        if (!Visible) Show();
        WindowState = FormWindowState.Normal;
        Activate();
    }

    void RunAction()
    {
        if (action.Text == "縮到系統匣") Hide();
        else if (action.Enabled && Command != null) Command();
    }

    internal void ShowState(string title, string detail, string button, bool connected)
    {
        if (heading.Text != title) {
            Text = tray.Text = "BTR 加速 · " + title;
            summary.Text = title;
            heading.Text = title;
        }
        status.Text = connected ? "已連線" : "未連線";
        status.BackColor = connected ? PaleGreen : PalePink;
        status.ForeColor = connected ? Color.FromArgb(23, 100, 67) : Pink;
        description.Text = detail;
        if (action.Text != button) action.Text = primary.Text = button;
        action.Enabled = action.Visible = button.Length != 0;
        primary.Available = action.Enabled && button != "縮到系統匣";
    }

    Label MakeLabel(string text, int x, int y, int width, int height, int size,
        Color color, Color background, FontStyle style = FontStyle.Regular)
    {
        var label = new Label {
            Text = text, Bounds = Box(x, y, width, height), TextAlign = ContentAlignment.TopLeft,
            Font = new Font("Microsoft JhengHei UI", Px(size), style, GraphicsUnit.Pixel),
            ForeColor = color, BackColor = background, UseMnemonic = false
        };
        Controls.Add(label);
        return label;
    }

    protected override void OnPaint(PaintEventArgs e)
    {
        base.OnPaint(e);
        e.Graphics.FillRectangle(Brushes.White, Box(24, 88, 440, 220));
        e.Graphics.DrawIcon(brand, Box(24, 22, 46, 46));
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing && !IsDisposed) {
            tray.Visible = false;
            tray.Dispose();
            menu.Dispose();
            brand.Dispose();
            Icon.Dispose();
        }
        base.Dispose(disposing);
    }
}
