// Desktop settings panel. All preferences live in this session only.
(function installSettingsPanel(root) {
  "use strict";

  if (root.__BTR_SETTINGS_PANEL__) return;
  const core = root.__BILI_RANGE_CORE__;
  const cdn = root.__BILI_CDN_RESOLVER_FACTORY__;
  if (!core || !cdn) return;
  // The desktop app opens this same panel. It names what the client has no use for and adds
  // its own block (its src/panel-bridge.js); the userscript sets none of this.
  const hostApp = root.__BTR_PANEL_HOST__;

  const CHANNEL = "__BILI_RANGE_ACCELERATOR_V1__";
  // Which script this is: the released one, or the Canary built from main.
  const SCRIPT_CHANNEL = "__BTR_CHANNEL__" === "canary" ? "canary" : "stable";
  const CHANNEL_NAMES = { stable: "正式版", canary: "Canary" };
  // Set by the other of the two scripts when both are switched on (see loader.js).
  const otherScript = () => document.documentElement?.getAttribute("data-btr-also-running") || "";
  const HOST_ID = "__bilibili_thread_ripper_settings__";
  const DIALOG_ID = "__bilibili_thread_ripper_settings_dialog__";
  // The switches of 高级设置: the control's id, the setting it keeps, and whether that setting
  // is on until someone switches it off.
  const SWITCHES = [["wide-race", "wideRace", false], ["auto-concurrency", "autoConcurrency", false], ["secondary-buffer", "secondaryBuffer", false],
    ["audio-acceleration", "audioAcceleration", true], ["episode-enabled", "episodeEnabled", true], ["live-enabled", "liveEnabled", false],
    ["block-international", "blockInternational", false]];
  // 自动清晰度的最高档; 0 is no limit.
  const QUALITY_NAMES = { 32: "480P", 64: "720P", 80: "1080P", 116: "1080P 60 帧", 120: "4K", 0: "不限" };
  // The sliders of 高级设置, by the setting each keeps: the control's id, its stops from left to
  // right, the default among them, and how a stop reads.
  const SLIDERS = {
    concurrency: { id: "concurrency", stops: [4, 8, 16, 32, 64, 128], usual: 8, text: String },
    bufferAheadSeconds: { id: "buffer-ahead", stops: [30, 45, 90, 180], usual: 45, text: (seconds) => `${seconds} 秒` },
    autoQualityMax: { id: "auto-quality-max", stops: [32, 64, 80, 116, 120, 0], usual: 0, text: (quality) => QUALITY_NAMES[quality] }
  };
  const MAX_CUSTOM_HOSTS = 32;
  const HOST_GROUPS = [["大陆节点", cdn.MAINLAND_HOSTS], ["海外节点", cdn.OVERSEAS_HOSTS]];
  const PROJECT_URL = "https://github.com/MrTangLuyao/Bilibili-thread-ripper";
  // GitHub's mark.
  const GITHUB_ICON = `<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"></path></svg>`;
  const BRAND_ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="berry" x1=".22" y1="0" x2=".8" y2="1">
        <stop stop-color="#ff909c"/><stop offset=".44" stop-color="#fc5080"/><stop offset="1" stop-color="#c91e66"/>
      </linearGradient>
      <linearGradient id="rim" x1="0" y1="0" x2=".3" y2="1">
        <stop stop-color="white" stop-opacity=".62"/><stop offset="1" stop-color="white" stop-opacity=".08"/>
      </linearGradient>
    </defs>
    <circle cx="32" cy="32" r="32" fill="url(#berry)"/>
    <circle cx="32" cy="32" r="31.4" fill="none" stroke="url(#rim)" stroke-width="1.2"/>
    <g fill="none" stroke="#fff" stroke-linecap="round">
      <path d="M28 14l6.5 8 9-9" stroke-width="3.6"/>
      <path d="M11 29h3m-7 6h6m-3 6h2" stroke-width="2.7" stroke-opacity=".9"/>
    </g>
    <path fill="#a90c5a" opacity=".28" d="M16 40Q15 51 23 51H41Q50 51 50.7 41L46 39Z"/>
    <path fill="#fff" fill-rule="evenodd" d="M26 21H44Q53 21 52 30L50.7 41Q50 49 41 49H23Q15 49 16 40L17.3 29Q18 21 26 21Z
      M37.2 24.7L25.7 35.4Q24.2 37 26.6 37H32L29.2 44.2Q28.7 46 30.4 44.8L42.9 33.8Q44 32.5 42 32.5H36L38.5 25.4Q39 23.6 37.2 24.7Z"/>
    <path fill="white" d="M51 12Q51.8 16 55 16.5Q51.8 17 51 21Q50.2 17 47 16.5Q50.2 16 51 12Z"/>
  </svg>`;
  // The theme button shows the choice in use: a sun for 浅色, a moon for 深色, and for 自动 a
  // half sun, half moon with a small A in the corner.
  const THEME_ICONS = `<svg class="icon-light" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"></circle><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"></path></svg>`
    + `<svg class="icon-dark" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M20.5 13.8A8.5 8.5 0 1 1 10.2 3.5a6.6 6.6 0 0 0 10.3 10.3z"></path></svg>`
    + `<svg class="icon-auto" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="10" r="4"></circle><path d="M10 6a4 4 0 0 1 0 8z" fill="currentColor" stroke="none"></path><path d="M10 1.7v1.8M10 16.5v1.8M1.7 10h1.8M16.5 10h1.8M4.1 4.1l1.3 1.3M15.9 4.1l-1.3 1.3M4.1 15.9l1.3-1.3"></path><path d="M14.6 22.8l4.1-9 4.1 9M16 19.6h5.4"></path></svg>`;
  const THEME_LABELS = { auto: "自动（跟随系统）", light: "浅色", dark: "深色" };
  const CHEVRON_ICON = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"></path></svg>`;
  // The question mark beside a setting's name; the setting's explanation is a bubble over it.
  const HELP_ICON = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.5a2.5 2.5 0 1 1 3.8 2.1c-.9.6-1.4 1.1-1.4 2.1"/><path d="M12 16.7v.1"/></svg>`;
  const KNOWN_HOSTS = HOST_GROUPS.flatMap(([, hosts]) => hosts);

  // The ripple on everything that can be pressed, the same one as on louie1.com: a circle that
  // grows from where the press landed and fades out. A timer removes each circle after its run,
  // not only animationend: an animation does not run while its element is hidden (a page or
  // tab of the panel not shown), so a leftover ripple would play when shown again.
  const RIPPLE_MS = 600;
  const RIPPLE_CSS = `
    .btr-ripple-host { overflow: hidden; }
    .btr-ripple { position: absolute; display: block; border-radius: 50%; transform: scale(0); background: var(--ripple, rgba(255, 255, 255, .15)); pointer-events: none; animation: btr-ripple ${RIPPLE_MS}ms linear forwards; }
    @keyframes btr-ripple { to { transform: scale(4); opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { .btr-ripple { display: none; } }
  `;

  function ripple(surface, event) {
    if (!surface) return;
    if (root.getComputedStyle(surface).position === "static") surface.style.position = "relative";
    surface.classList.add("btr-ripple-host");
    clearRipples(surface);
    const box = surface.getBoundingClientRect();
    const size = Math.max(surface.clientWidth, surface.clientHeight);
    // Its own element rather than a span, which the panel's span rules (the switches, the
    // choices) would restyle.
    const circle = document.createElement("btr-ripple");
    circle.className = "btr-ripple";
    circle.style.width = circle.style.height = `${size}px`;
    circle.style.left = `${event.clientX - box.left - size / 2}px`;
    circle.style.top = `${event.clientY - box.top - size / 2}px`;
    surface.append(circle);
    const timer = setTimeout(() => circle.remove(), RIPPLE_MS + 50);
    circle.addEventListener("animationend", () => {
      clearTimeout(timer);
      circle.remove();
    }, { once: true });
  }

  function clearRipples(scope) {
    for (const circle of scope?.querySelectorAll(".btr-ripple") || []) circle.remove();
  }

  // One row of a settings list: a name (the label of its control, `id`), a question mark
  // beside it where the setting has an explanation (`tip`, the bubble over the mark, which
  // keeps the line breaks of the text), the control on the right, and what belongs under
  // that line.
  const settingRow = ({ name, id = "", tip = "", control, under = "" }) => `
                <div class="row">
                  <div class="row-line">
                    <span class="row-title">${id ? `<label class="row-name" for="${id}">${name}</label>` : `<span class="row-name">${name}</span>`}${tip ? `<button class="row-help" type="button" aria-label="${tip}">${HELP_ICON}</button>` : ""}</span>
                    ${control}
                  </div>${under}
                </div>`;
  const switchRow = (name, id, tip) => settingRow({ name, id, tip, control: `<label class="switch"><input id="${id}" type="checkbox"><span></span></label>` });
  // A slider with a few stops (SLIDERS), its value on the right; the mark on it is the default.
  const sliderRow = (name, key, value, tip) => settingRow({ name, id: SLIDERS[key].id, tip, control: `<output id="${value}" for="${SLIDERS[key].id}"></output>`, under: `
                  <div class="slider"><i class="slider-fill" aria-hidden="true"></i><i class="slider-tick" aria-hidden="true"></i><input id="${SLIDERS[key].id}" type="range" min="0" max="${SLIDERS[key].stops.length - 1}" step="1"></div>` });

  const PANEL_HTML = `
    <main>
      <header>
        <span class="logo">${BRAND_ICON}</span>
        <div class="title">
          <div class="name">
            <h1>线程撕裂者</h1>
            <span class="version">v__BTR_VERSION__${SCRIPT_CHANNEL === "canary" ? '<b class="canary">Canary</b>' : ""}</span>
          </div>
          <a id="github-link" class="github-link" href="${PROJECT_URL}" target="_blank" rel="noopener noreferrer" title="在 GitHub 上查看项目" aria-label="在 GitHub 上查看项目">${GITHUB_ICON}</a>
          <button id="theme" class="theme-toggle" type="button" data-value="auto">${THEME_ICONS}</button>
        </div>
        <label class="switch" title="启用或停用">
          <input id="enabled" type="checkbox">
          <span></span>
        </label>
      </header>
      <p id="also-running" class="also-running" role="alert" hidden></p>
      <p id="disabled-note" class="disabled-note" role="status" hidden>线程撕裂者已关闭，打开右上角的开关即可启用。</p>

      <div class="view-main">
        <div class="block" data-needs-enabled>
          <h2 class="block-title">接管方式</h2>
          <section class="takeover-select" aria-label="接管方式">
            <label><input type="radio" name="takeover" value="full"><span>全接管</span></label>
            <label><input type="radio" name="takeover" value="compat"><span>兼容模式</span></label>
          </section>
          <p class="takeover-note"><span class="safari-note" hidden>Safari 用户建议使用兼容模式。<br><br></span>全接管：速度最快，几乎不兼容所有的第三方插件。<br>安装第三方增强插件，或遇到任何的问题，请使用兼容模式。</p>
        </div>
        <div class="block" data-needs-enabled>
          <h2 class="block-title">运行状态</h2>
          <button class="run-state" type="button" disabled>
            <span><b id="active-count">0</b> 条线程</span>
            <b class="run-speed">0 KB/s</b>${CHEVRON_ICON}
          </button>
        </div>
      </div>

      <details id="advanced" class="advanced">
        <summary>
          <span class="advanced-title">高级设置${CHEVRON_ICON}</span>
          <small>默认设置在绝大多数场景就是表现最优的。如果你遇到了问题，修改这里的一些设置可能有帮助。</small>
        </summary>
        <div class="advanced-page">
          <div class="page-bar">
            <button id="advanced-back" class="page-back" type="button" aria-label="返回">${CHEVRON_ICON}</button>
            <span class="page-title">高级设置</span>
          </div>
          <div class="tabs" role="tablist" aria-label="高级设置">
            <button id="tab-network" type="button" role="tab" data-tab="network" aria-controls="panel-network" aria-selected="true">网络</button>
            <button id="tab-buffer" type="button" role="tab" data-tab="buffer" aria-controls="panel-buffer" aria-selected="false" tabindex="-1">缓冲</button>
            <button id="tab-features" type="button" role="tab" data-tab="features" aria-controls="panel-features" aria-selected="false" tabindex="-1">功能</button>
            <button id="tab-compare" type="button" role="tab" data-tab="compare" aria-controls="panel-compare" aria-selected="false" tabindex="-1">實測</button>
          </div>
          <div id="panel-network" class="tab-panel" role="tabpanel" aria-labelledby="tab-network" data-tab-panel="network">
            <div class="block" data-needs-enabled>
              <h2 class="block-title">CDN 模式</h2>
              <section class="mode-select" aria-label="CDN 模式">
                <label><input type="radio" name="mode" value="mainland"><span>大陆</span></label>
                <label><input type="radio" name="mode" value="overseas"><span>海外</span></label>
                <label><input type="radio" name="mode" value="custom"><span>自定义</span></label>
              </section>
              <section id="custom-hosts" class="custom-hosts" aria-label="自定义服务器" hidden>
                <div class="custom-head"><span>自定义服务器</span><button type="button" id="all-hosts">全選內建</button><b id="custom-count">0</b></div>
                <p id="custom-empty" class="custom-note">还没选服务器，暂时按大陆 CDN 下载。</p>
                <div id="wide-controls" class="controls list">${switchRow("放寬至 12 站", "wide-race", "影片開始下載時，讓預設的 12 站一起比速度。連線名額不足時會自動縮減。")}</div>
                <div id="known-hosts"></div>
                <fieldset class="host-group">
                  <legend>手动添加</legend>
                  <div id="manual-hosts" class="manual-hosts"></div>
                  <form id="host-form" class="host-form">
                    <input id="host-input" type="text" placeholder="例如 upos-sz-mirrorali.bilivideo.com" spellcheck="false" autocomplete="off" aria-label="服务器地址">
                    <button class="link" type="submit">添加</button>
                  </form>
                  <p id="host-error" class="host-error" role="alert"></p>
                </fieldset>
                <p class="custom-note">只能填 B 站的视频服务器（bilivideo.com、akamaized.net 等），视频的下载地址不会发给别的网站。</p>
              </section>
            </div>
            <div class="block" data-needs-enabled>
              <h2 class="block-title">线程</h2>
              <section class="controls list">${switchRow("自动线程数", "auto-concurrency", "按网络情况自动选择线程数，推荐打开。")}${sliderRow("线程数", "concurrency", "thread-value", "同时下载的连接数。\n打开自动线程数时不适用。")}
              </section>
            </div>
          </div>
          <div id="panel-buffer" class="tab-panel" role="tabpanel" aria-labelledby="tab-buffer" data-tab-panel="buffer" hidden>
            <div class="block" data-needs-enabled>
              <section class="controls buffer-controls list" aria-label="缓冲">${sliderRow("预缓冲时长", "bufferAheadSeconds", "buffer-value", "全接管下往前缓冲多久。\n可能受浏览器 150 MiB 的限制。")}${switchRow("二级缓冲（实验性）", "secondary-buffer", "尝试绕过浏览器的视频缓冲容量限制。")}
              </section>
            </div>
          </div>
          <div id="panel-features" class="tab-panel" role="tabpanel" aria-labelledby="tab-features" data-tab-panel="features" hidden>
            <div class="block">
              <h2 class="block-title">调试</h2>
              <section class="notice-controls list" aria-label="调试">${settingRow({ name: "诊断信息", tip: "反馈问题时点一下，把内容贴到 issue 里。\n里面没有 Cookie、账号信息和下载地址。", control: '<span class="row-action"><span id="debug-copy-status" class="debug-copy-status" role="status"></span><button id="debug-copy" class="link" type="button">复制</button></span>', under: `
                  <textarea id="debug-copy-text" class="debug-copy-text" readonly hidden aria-label="诊断信息"></textarea>` })}
              </section>
            </div>
            <div class="block" data-needs-enabled>
              <h2 class="block-title">加速范围</h2>
              <section class="accel-controls list" aria-label="加速范围">${switchRow("音频加速", "audio-acceleration", "关掉后只加速视频，音频照常下载。")}${switchRow("剧集加速", "episode-enabled", "加速番剧、电影、纪录片等剧集，\n使用兼容模式。")}${switchRow("直播加速（实验性）", "live-enabled")}
              </section>
            </div>
            <div class="block" data-needs-enabled>
              <h2 class="block-title">自动清晰度</h2>
              <section class="quality-controls list" aria-label="自动清晰度">${sliderRow("最高", "autoQualityMax", "quality-value", "菜单选“自动”时最高选到哪一档，\n只在全接管下生效。")}
              </section>
            </div>
            <div class="block" data-needs-enabled>
              <h2 class="block-title">网页版本</h2>
              <section class="site-controls list" aria-label="网页版本">${switchRow("阻止使用国际版", "block-international", "把 B 站重定向到国内版网页。")}
              </section>
            </div>
          </div>
          <div id="panel-compare" class="tab-panel" role="tabpanel" aria-labelledby="tab-compare" data-tab-panel="compare" hidden>
            <div class="block">
              <h2 class="block-title">伺服器實測</h2>
              <section class="compare-box">
                <p id="compare-info">暫停影片，用相同片段比較 4、12 和 22 站。「放寬」讓 12 站都能參與。每次約 32 MB，另計重試流量。</p>
                <button id="compare-start" type="button">開始比較</button>
                <div id="compare-state" role="status"></div>
                <div id="compare-results"></div>
              </section>
              <p class="custom-note">每組測 4 次，時間越短越好。站數只計實際供片的來源。按「採用」才會變更設定。播放或關閉面板即停止測試。</p>
            </div>
          </div>
        </div>
      </details>
    </main>
    <footer class="btr-footer">
      <button id="reset-settings" class="reset-settings" type="button">恢复默认设置</button>
    </footer>`;

  const PANEL_CSS = `
    .btr-popup {
      --scheme: dark; --bg: #17191f; --surface: #20232a; --hover: #292d35;
      --divider: #343943; --control-border: #444b57;
      --text: #f5f7fb; --label: #c9ced9; --button-text: #d9dee8;
      --muted: #949baa; --subtle: #8a93a6; --switch: #313a4c; --track: #3a3e47;
      --error: #f28b85; --success: #9fd9a8; --focus: #fff; --tab: #343943; --tip: #464d5b;
      --shadow: 0 24px 60px rgba(0, 0, 0, .5), 0 2px 10px rgba(0, 0, 0, .3);
    }
    .btr-popup[data-theme="light"] {
      --scheme: light; --bg: #fff; --surface: #f4f5f8; --hover: #e8ebf0;
      --divider: #d6dae2; --control-border: #aeb6c4;
      --text: #202532; --label: #363f50; --button-text: #363f50;
      --muted: #596579; --subtle: #596579; --switch: #758197; --track: #d6dae2;
      --error: #b42318; --success: #227536; --focus: #244e9b; --tab: #fff; --tip: #30353f;
      --shadow: 0 24px 60px rgba(15, 23, 42, .18), 0 2px 10px rgba(15, 23, 42, .08);
    }
    * { box-sizing: border-box; }
    .btr-backdrop { position: fixed; inset: 0; background: rgba(0, 0, 0, .35); }
    .btr-popup { position: fixed; top: 72px; right: 24px; width: 360px; max-width: calc(100vw - 32px); max-height: calc(100vh - 96px); overflow: auto; border: 0; border-radius: 16px; box-shadow: var(--shadow); color-scheme: var(--scheme); font-family: Inter, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif; background: var(--bg); color: var(--text); font-size: 14px; line-height: normal; text-align: left; user-select: none; -webkit-user-select: none; }
    input, textarea { user-select: text; -webkit-user-select: text; }
    /* The panel takes the focus when it opens, for the keyboard; it is no control to outline. */
    .btr-popup:focus { outline: none; }
    main { padding: 18px 18px 14px; }
    header { display: grid; grid-template-columns: 42px 1fr auto; align-items: center; gap: 11px; margin-bottom: 18px; }
    .logo { display: block; width: 42px; height: 42px; }
    h1 { margin: 0; font-size: 17px; letter-spacing: .2px; }
    .name { display: grid; gap: 2px; min-width: 0; }
    .version { color: var(--muted); font-size: 11px; line-height: 1.2; font-variant-numeric: tabular-nums; }
    .version .canary { margin-left: 6px; padding: 0 5px; border-radius: 4px; background: #f5b301; color: #1d1d1f; font-size: 10px; font-weight: 700; }
    .disabled-note { margin: -10px 0 14px; padding: 8px 10px; border-radius: 8px; background: rgba(251, 114, 153, .16); color: var(--text); font-size: 12px; line-height: 1.55; }
    [data-needs-enabled] { transition: opacity .2s ease, filter .2s ease; }
    main.is-off [data-needs-enabled] { opacity: .38; filter: grayscale(1); pointer-events: none; user-select: none; }
    .also-running { margin: -10px 0 14px; padding: 8px 10px; border-radius: 8px; background: rgba(245, 179, 1, .16); color: var(--text); font-size: 12px; line-height: 1.55; }
    .title { display: flex; align-items: center; gap: 8px; min-width: 0; }
    .github-link, .theme-toggle { display: grid; flex: none; place-items: center; width: 26px; height: 26px; border-radius: 6px; color: var(--muted); transition: color 160ms ease, background 160ms ease; }
    .github-link:hover, .theme-toggle:hover { color: var(--text); background: var(--hover); }
    .github-link:focus-visible, .theme-toggle:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
    .github-link svg, .theme-toggle svg { width: 18px; height: 18px; }
    .theme-toggle { margin-left: -6px; padding: 0; border: 0; background: transparent; cursor: pointer; }
    .theme-toggle svg { display: none; }
    .theme-toggle[data-value="auto"] .icon-auto, .theme-toggle[data-value="light"] .icon-light, .theme-toggle[data-value="dark"] .icon-dark { display: block; }
    .switch { position: relative; display: block; width: 42px; height: 24px; }
    .switch input { position: absolute; inset: 0; z-index: 1; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
    .switch span { position: absolute; inset: 0; border-radius: 999px; background: var(--switch); cursor: pointer; transition: 160ms ease; }
    .switch span::after { content: ""; position: absolute; top: 3px; left: 3px; width: 18px; height: 18px; border-radius: 50%; background: #fff; transition: 160ms ease; }
    .switch input:checked + span { background: #fb7299; }
    .switch input:checked + span::after { transform: translateX(18px); }
    .switch input:focus-visible + span { outline: 2px solid var(--focus); outline-offset: 3px; }
    .mode-select { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3px; padding: 3px; border-radius: 10px; background: var(--surface); }
    .mode-select label { position: relative; }
    .mode-select input { position: absolute; opacity: 0; }
    .mode-select span { display: block; padding: 8px 6px; border-radius: 7px; color: var(--muted); background: transparent; font-size: 12px; text-align: center; cursor: pointer; transition: background 180ms ease, color 180ms ease; }
    .mode-select input:not(:checked) + span:hover { color: var(--text); }
    .mode-select input:checked + span { color: #fff; background: #fb7299; }
    .mode-select input:focus-visible + span { outline: 2px solid var(--focus); outline-offset: -3px; }
    .takeover-select { display: grid; grid-template-columns: repeat(2, 1fr); gap: 3px; margin-bottom: 8px; padding: 3px; border-radius: 10px; background: var(--surface); }
    .takeover-select label { position: relative; }
    .takeover-select input { position: absolute; opacity: 0; }
    .takeover-select span { display: block; padding: 8px 6px; border-radius: 7px; color: var(--muted); background: transparent; font-size: 12px; text-align: center; cursor: pointer; transition: background 180ms ease, color 180ms ease; }
    .takeover-select input:not(:checked) + span:hover { color: var(--text); }
    .takeover-select input:checked + span { color: #fff; background: #fb7299; }
    .takeover-select input:focus-visible + span { outline: 2px solid var(--focus); outline-offset: -3px; }
    .takeover-note { margin: 0; padding: 0 2px; color: var(--subtle); font-size: 11px; line-height: 1.6; }
    .compare-box { padding:14px; border-radius:12px; background:var(--surface); color:var(--label); font-size:12px; line-height:1.6; font-variant-numeric:tabular-nums; }
    .compare-box p { margin:0 0 10px; }
    #compare-start { width:100%; padding:8px; font:inherit; font-weight:600; border:none; border-radius:7px; cursor:pointer; color:#fff; background:#b92c5a; }
    #compare-start:disabled { opacity:.65; cursor:default; }
    #compare-state:not(:empty) { margin-top:10px; }
    .compare-line { margin-top:9px; padding-top:8px; border-top:1px solid var(--divider); }
    .compare-line strong { color:var(--text); font-size:13px; }
    .compare-line small { display:block; clear:both; font-size:11px; color:var(--subtle); }
    .compare-line button, #all-hosts { border:none; border-radius:4px; padding:2px 6px; background:var(--tab); font:inherit; color:var(--text); cursor:pointer; }
    .compare-line button { float:right; }
    .compare-line button:hover, #all-hosts:hover { color:var(--focus); }
    .custom-hosts { margin-top: 8px; padding: 14px 16px; border-radius: 12px; background: var(--surface); }
    .custom-hosts[hidden] { display: none; }
    .custom-head { display: flex; align-items: center; justify-content: space-between; color: var(--label); font-size: 13px; }
    .custom-head b { min-width: 28px; padding: 2px 8px; border-radius: 5px; background: #fb7299; color: #fff; font-size: 12px; text-align: center; }
    .custom-note { margin: 8px 0 0; color: var(--subtle); font-size: 11px; line-height: 1.6; }
    .custom-note[hidden] { display: none; }
    .host-group { min-width: 0; margin: 12px 0 0; padding: 10px 0 0; border: 0; border-top: 1px solid var(--divider); }
    .host-group legend { padding: 0 0 4px; color: var(--label); font-size: 12px; }
    .host-option { display: flex; align-items: center; gap: 7px; margin-top: 7px; color: var(--label); font-size: 11px; overflow-wrap: anywhere; cursor: pointer; }
    .host-option input { flex: none; width: 14px; height: 14px; margin: 0; accent-color: #fb7299; cursor: pointer; }
    .manual-host { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 7px; color: var(--label); font-size: 11px; overflow-wrap: anywhere; }
    .manual-host button { flex: none; width: 22px; height: 22px; padding: 0; border: 0; border-radius: 50%; background: transparent; color: var(--muted); font: inherit; line-height: 22px; cursor: pointer; transition: background 160ms ease, color 160ms ease; }
    .host-form { display: flex; align-items: center; gap: 6px; margin-top: 10px; }
    .host-form input { flex: 1; min-width: 0; padding: 7px 10px; border: 0; border-radius: 8px; background: var(--bg); color: var(--text); font: inherit; font-size: 12px; }
    .host-error { min-height: 0; margin: 6px 0 0; color: var(--error); font-size: 11px; }
    .host-error:empty { display: none; }
    .host-form input:focus-visible, .host-form button:focus-visible, .manual-host button:focus-visible, .host-option input:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
    /* One kind of list for every setting: a card of rows, each a name with its control on the
       right and a slider under it where there is one. */
    .list { border-radius: 12px; background: var(--surface); }
    .row { padding: 11px 16px 12px; }
    .row + .row { border-top: 1px solid var(--divider); }
    .row-line { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 24px; }
    .row-title { display: flex; align-items: center; min-width: 0; }
    .row-name { min-width: 0; color: var(--label); font-size: 13px; }
    label.row-name { cursor: pointer; }
    .row .switch { flex: none; }
    output { flex: none; color: var(--muted); font-size: 12px; font-variant-numeric: tabular-nums; }
    .row.is-changed output { color: #fb7299; font-weight: 600; }
    .row.is-off .slider { opacity: .4; pointer-events: none; }
    /* The question mark beside a name, larger to the pointer than it looks. The explanation is
       its label, drawn as a bubble over it while the pointer or the keyboard is on it: it
       takes no room in the row and is gone the moment the pointer leaves. Where there is no
       room over the mark the bubble opens under it (.is-low). */
    .row-help { position: relative; display: grid; flex: none; place-items: center; width: 32px; height: 32px; margin: -4px 0 -4px -3px; padding: 0; border: 0; border-radius: 50%; background: transparent; color: var(--subtle); cursor: help; transition: color 160ms ease; }
    .row-help svg { width: 15px; height: 15px; }
    .row-help:hover, .row-help:focus-visible { color: var(--text); }
    .row-help:focus-visible { outline: 2px solid var(--focus); outline-offset: -7px; }
    .row-help::before, .row-help::after { position: absolute; z-index: 3; display: none; pointer-events: none; animation: btr-tip 140ms ease-out; }
    /* The tail: a triangle from the bubble's edge down to the mark, drawn over that edge and
       over the bubble's shadow so the two read as one shape. */
    .row-help::before { content: ""; bottom: calc(100% - 4px); left: 10px; z-index: 4; border: 6px solid transparent; border-bottom: 0; border-top-color: var(--tip); }
    .row-help::after { content: attr(aria-label); bottom: calc(100% + 1px); left: -44px; box-sizing: border-box; background: var(--tip); width: max-content; max-width: 260px; padding: 8px 11px; border-radius: 9px; box-shadow: 0 6px 18px rgba(0, 0, 0, .28); color: #fff; font-size: 11.5px; line-height: 1.6; text-align: left; white-space: pre-line; }
    .row-help.is-low::before { top: calc(100% - 4px); bottom: auto; border-top: 0; border-bottom: 6px solid var(--tip); }
    .row-help.is-low::after { top: calc(100% + 1px); bottom: auto; }
    .row-help:hover::before, .row-help:hover::after, .row-help:focus-visible::before, .row-help:focus-visible::after { display: block; }
    @keyframes btr-tip { from { opacity: 0; } }
    /* A slider: the mark (--mark) is the default, the colored part runs from it to the thumb (--at). */
    .slider { position: relative; height: 18px; margin-top: 5px; }
    .slider::before { content: ""; position: absolute; top: 7px; right: 0; left: 0; height: 4px; border-radius: 2px; background: var(--track); }
    .slider-fill { position: absolute; top: 7px; left: calc(7px + (100% - 14px) * min(var(--at, 0), var(--mark, 0))); width: calc((100% - 14px) * (max(var(--at, 0), var(--mark, 0)) - min(var(--at, 0), var(--mark, 0)))); height: 4px; border-radius: 2px; background: #fb7299; pointer-events: none; }
    .slider-tick { position: absolute; top: 4px; left: calc(7px + (100% - 14px) * var(--mark, 0)); width: 2px; height: 10px; margin-left: -1px; border-radius: 1px; background: var(--muted); opacity: .55; pointer-events: none; }
    input[type="range"] { position: absolute; inset: 0; width: 100%; height: 18px; margin: 0; appearance: none; -webkit-appearance: none; border: 0; outline: 0; background: transparent; cursor: pointer; }
    input[type="range"]::-webkit-slider-runnable-track { height: 18px; background: transparent; }
    input[type="range"]::-webkit-slider-thumb { width: 14px; height: 14px; margin-top: 2px; appearance: none; -webkit-appearance: none; border: 0; border-radius: 50%; background: #fff; box-shadow: 0 0 0 1px rgba(0, 0, 0, .14), 0 1px 3px rgba(0, 0, 0, .32); }
    input[type="range"]::-moz-range-thumb { width: 14px; height: 14px; border: 0; border-radius: 50%; background: #fff; box-shadow: 0 0 0 1px rgba(0, 0, 0, .14), 0 1px 3px rgba(0, 0, 0, .32); }
    input[type="range"]:focus-visible::-webkit-slider-thumb { box-shadow: 0 0 0 2px #fb7299, 0 1px 3px rgba(0, 0, 0, .32); }
    /* A quiet button: the one kind for what a row or a form does. */
    .link { flex: none; padding: 4px 8px; border: 0; border-radius: 6px; background: transparent; color: #fb7299; font: inherit; font-size: 12px; cursor: pointer; transition: background 160ms ease; }
    .link:hover { background: var(--hover); }
    .link:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
    .row-action { display: flex; flex: none; align-items: center; gap: 6px; min-width: 0; }
    .manual-host button:hover { background: var(--hover); color: var(--text); }
    .debug-copy-status { color: var(--success); font-size: 11px; }
    .debug-copy-status.failed { color: var(--error); }
    /* 恢复默认设置 and 关闭: the two buttons of the panel, side by side and of one shape. */
    .reset-settings, .btr-close { min-width: 0; margin: 0; padding: 11px 8px; border: 0; border-radius: 12px; font: inherit; font-size: 13px; text-align: center; cursor: pointer; transition: background 160ms ease, color 160ms ease; }
    .reset-settings { background: var(--surface); color: var(--label); }
    .reset-settings:hover { background: var(--hover); }
    .reset-settings[data-asking] { color: var(--error); font-weight: 600; }
    .reset-settings:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
    .debug-copy-text { width: 100%; height: 120px; margin-top: 10px; padding: 6px; border: 1px solid var(--control-border); border-radius: 6px; background: var(--bg); color: var(--button-text); font: 11px/1.4 Consolas, monospace; resize: vertical; }
    .debug-copy-text[hidden] { display: none; }
    /* 运行状态. Where BTR 统计信息 can be opened (a page with a player), the card is the way
       to it and says so with an arrow. */
    .run-state { display: flex; align-items: baseline; gap: 10px; width: 100%; padding: 12px 16px; border: 0; border-radius: 12px; background: var(--surface); color: var(--label); font: inherit; font-size: 13px; text-align: left; cursor: pointer; transition: background 160ms ease; }
    .run-state:hover { background: var(--hover); }
    .run-state:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
    .run-state:disabled { background: var(--surface); cursor: default; }
    .run-state:disabled svg { display: none; }
    .run-state svg { flex: none; align-self: center; width: 16px; height: 16px; color: var(--muted); transform: rotate(-90deg); }
    .run-speed { margin-left: auto; }
    .run-state b { color: var(--text); font-size: 15px; font-weight: 700; font-variant-numeric: tabular-nums; }
    /* 恢复默认设置 and 关闭 stay at the bottom of every page of the panel, solid for the content
       scrolling under them. */
    .btr-footer { position: sticky; bottom: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 8px; padding: 8px 18px 16px; background: var(--bg); box-shadow: 0 -10px 12px var(--bg); }
    .btr-close { background: #4a515e; color: #fff; font-weight: 600; }
    .btr-close:hover { background: #565e6c; }
    .btr-popup[data-theme="light"] .btr-close { background: #dde1e8; color: #1f2329; }
    .btr-popup[data-theme="light"] .btr-close:hover { background: #d0d5de; }
    .btr-close:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
    .advanced > summary { display: block; padding: 14px 16px; border-radius: 12px; background: var(--surface); list-style: none; cursor: pointer; transition: background 160ms ease; }
    .advanced > summary::-webkit-details-marker { display: none; }
    .advanced > summary:hover { background: var(--hover); }
    .advanced > summary:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
    .advanced-title { display: flex; align-items: center; justify-content: space-between; color: var(--label); font-size: 13px; }
    .advanced-title svg { flex: none; width: 16px; height: 16px; color: var(--muted); }
    .advanced > summary small { display: block; margin-top: 6px; color: var(--subtle); font-size: 11px; line-height: 1.6; }
    .view-main, .tab-panel { display: grid; gap: 14px; align-content: start; min-width: 0; }
    .view-main { margin-bottom: 14px; }
    .tab-panel[hidden], [data-host-hidden] { display: none !important; }
    .block { min-width: 0; }
    .block-title { margin: 0 0 6px 2px; color: var(--subtle); font-size: 11px; font-weight: 600; line-height: 1.4; }
    /* 高级设置 is a page of its own: its entry leads in, its bar back, and its tabs keep each
       part short enough for one screen. */
    main.is-advanced .view-main, main.is-advanced .advanced > summary { display: none; }
    .advanced > summary .advanced-title svg { transform: rotate(-90deg); }
    .page-bar { display: flex; align-items: center; gap: 4px; margin: -4px 0 12px -6px; }
    .page-back { display: grid; flex: none; place-items: center; width: 30px; height: 30px; padding: 0; border: 0; border-radius: 8px; background: transparent; color: var(--muted); cursor: pointer; transition: background 160ms ease, color 160ms ease; }
    .page-back:hover { background: var(--hover); color: var(--text); }
    .page-back:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
    .page-back svg { width: 18px; height: 18px; transform: rotate(90deg); }
    .page-title { color: var(--text); font-size: 15px; font-weight: 600; }
    /* Further from what is under it than the blocks are from each other, so the tabs do not
       read as one more block of the page they switch. */
    .tabs { display: grid; grid-template-columns: repeat(4, 1fr); gap: 3px; margin-bottom: 24px; padding: 3px; border-radius: 10px; background: var(--surface); }
    .tabs button { padding: 7px 4px; border: 0; border-radius: 7px; background: transparent; color: var(--muted); font: inherit; font-size: 12px; cursor: pointer; transition: background 180ms ease, color 180ms ease; }
    .tabs button:hover { color: var(--text); }
    .tabs button[aria-selected="true"] { background: var(--tab); color: var(--text); font-weight: 600; box-shadow: 0 1px 2px rgba(0, 0, 0, .12); }
    .tabs button:focus-visible { outline: 2px solid var(--focus); outline-offset: -2px; }
    .host-option { border-radius: 4px; }
    .btr-popup { --ripple: rgba(251, 114, 153, .35); }
    .btr-popup[data-theme="light"] { --ripple: rgba(251, 114, 153, .3); }
    .mode-select input:checked + span, .takeover-select input:checked + span, .switch input:checked + span { --ripple: rgba(255, 255, 255, .35); }
    ${RIPPLE_CSS}
  `;

  let current = null;
  // bridge.js sends the stored settings when they load or change, and the page its stats.
  let latestSettings = null;
  let latestStats = null;

  // The desktop report does not read account or site cookies.
  function diagnostics() {
    const readErrors = [];
    const errorText = (error) => String(error?.message || error?.name || error || "unknown error").slice(0, 160);
    const read = (name, fact, fallback = null) => {
      try { return fact(); } catch (error) {
        readErrors.push(`${name}: ${errorText(error)}`);
        return fallback;
      }
    };
    const snapshot = {
      capturedAt: Date.now(),
      timeOrigin: performance.timeOrigin,
      now: performance.now(),
      btr: read("btr", () => ({
        version: "__BTR_VERSION__",
        channel: SCRIPT_CHANNEL,
        otherBuild: ["stable", "canary"].includes(otherScript()) ? otherScript() : "",
        scriptManager: document.documentElement?.getAttribute("data-btr-userscript-manager") || "",
        host: hostApp ? "desktop" : "userscript"
      })),
      env: read("env", () => ({ userAgent: navigator.userAgent, language: navigator.language, viewport: `${root.innerWidth}x${root.innerHeight}`, page: `${location.origin}${location.pathname}` })),
      settings: latestSettings ? { ...latestSettings } : null,
      site: null,
      // The video takeover runs on the www and m pages only (page-hook.js).
      video: read("video", () => {
        const api = root.__biliThreadRipperDebug;
        return typeof api?.report === "function" ? JSON.parse(api.report()) : null;
      }),
      stats: read("stats", () => root.__biliThreadRipperDebug?.getStats?.() ?? null),
      autoThreads: read("autoThreads", () => root.__BILI_IDM_DOWNLOADER_FACTORY__?.autoConcurrency?.status?.() ?? null),
      media: read("media", () => root.__BTR_RUNTIME_NOTICES__?.history?.() ?? [], []),
      live: read("live", () => {
        // The live player often sits in a live.bilibili.com iframe, where its module runs with
        // its own clock. Another site's frame cannot be read, and is no module of ours.
        const modules = [];
        const views = [root];
        for (const frame of document.querySelectorAll("iframe")) {
          try { if (frame.contentWindow) views.push(frame.contentWindow); } catch (_error) {}
        }
        let frames = 0;
        for (const view of views) {
          let api = null;
          try { api = view.__biliThreadRipperLiveDebug; } catch (_error) {}
          if (!api || typeof api.getStats !== "function") continue;
          const frame = view === root ? "top" : `iframe ${++frames}`;
          read(`live ${frame}`, () => modules.push({
            frame,
            timeOriginDelta: Math.round((Number(view.performance?.timeOrigin) || performance.timeOrigin) - performance.timeOrigin),
            stats: api.getStats(),
            context: api.getContext?.() ?? null,
            events: api.getEvents?.() ?? []
          }));
        }
        return modules;
      }, []),
      readErrors
    };
    try {
      const formatter = root.__BTR_DIAGNOSTIC_REPORT__;
      if (typeof formatter?.render !== "function") throw new Error("the formatter is not loaded");
      return String(formatter.render(snapshot));
    } catch (error) {
      // The facts as they are, still without any address's query or text in Chinese.
      const text = `BTR diagnostics: formatter failed: ${errorText(error)}\n${JSON.stringify(snapshot, null, 1)}`;
      return text.replace(/((?:https?:)?\/\/[^\s"'?#]+)[?#][^\s"']*/gi, "$1").replace(/[^\x00-\x7f]/g, "?");
    }
  }
  const post = (type, payload) => root.postMessage({ channel: CHANNEL, type, payload }, "*");

  function open(options = {}) {
    if (current) return;
    // A modal <dialog> sits in the browser's top layer and is the only interactive part of
    // the page while it is open. A plain fixed layer can end up under the page's own
    // top-layer elements, or inside a part of the page made inert, and then clicks on it
    // land on whatever is beneath (issue #8).
    const dialog = document.createElement("dialog");
    dialog.id = DIALOG_ID;
    dialog.style.cssText = "all:initial!important;display:block!important;position:fixed!important;inset:0!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;margin:0!important;padding:0!important;border:0!important;background:transparent!important;overflow:visible!important;z-index:2147483646!important;";
    const dialogStyle = document.createElement("style");
    dialogStyle.textContent = `#${DIALOG_ID}::backdrop{background:transparent}`;
    const host = document.createElement("div");
    host.id = HOST_ID;
    host.style.cssText = "all:initial!important;position:fixed!important;inset:0!important;";
    dialog.append(dialogStyle, host);
    const shadow = host.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = PANEL_CSS + (hostApp?.css || "");
    const backdrop = document.createElement("div");
    backdrop.className = "btr-backdrop";
    const panel = document.createElement("div");
    panel.className = "btr-popup";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "线程撕裂者设置");
    panel.tabIndex = -1;
    panel.innerHTML = PANEL_HTML;
    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.className = "btr-close";
    closeButton.textContent = "关闭";
    panel.querySelector(".btr-footer").append(closeButton);
    shadow.append(style, backdrop, panel);
    // The line for Safari users only where it applies: Safari, and every browser on iOS
    // (all of them WebKit underneath).
    panel.querySelector(".safari-note").hidden = !/apple/i.test(navigator.vendor || "");

    const $ = (id) => shadow.getElementById(id);
    // The released script and the Canary are both switched on: only this one runs.
    const other = otherScript();
    if (other) {
      const alsoRunning = $("also-running");
      alsoRunning.textContent = `正式版和 Canary 同时启用了。现在生效的是${CHANNEL_NAMES[SCRIPT_CHANNEL]}，${CHANNEL_NAMES[other] || other}没有运行。请在脚本管理器里只启用一个。`;
      alsoRunning.hidden = false;
    }
    for (const selector of hostApp?.hide || []) {
      for (const node of panel.querySelectorAll(selector)) (node.closest(".block") || node).dataset.hostHidden = "";
    }
    if (hostApp?.projectUrl) $("github-link").href = hostApp.projectUrl;
    hostApp?.mount?.(panel);
    const advanced = $("advanced");
    const panelMain = panel.querySelector("main");
    const tabs = [...panel.querySelectorAll('[role="tab"]:not([data-host-hidden])')];
    const tabPanels = [...panel.querySelectorAll("[data-tab-panel]")];
    const still = () => root.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const EASE = "cubic-bezier(.2, .8, .2, 1)";
    // The panel's height glides to what it shows next instead of jumping there.
    const resize = (change) => {
      const from = panel.offsetHeight;
      change();
      const to = panel.offsetHeight;
      if (still() || Math.abs(to - from) < 2) return;
      panel.style.overflow = "hidden";
      panel.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration: 240, easing: EASE }).finished
        .finally(() => { panel.style.overflow = ""; }).catch(() => {});
    };
    const enter = (node, from) => {
      if (node && !still()) node.animate([{ opacity: 0, transform: from }, { opacity: 1, transform: "none" }], { duration: 240, easing: EASE });
    };
    let advancedTab = "network";
    const selectTab = (name) => {
      advancedTab = name;
      for (const tab of tabs) {
        tab.setAttribute("aria-selected", String(tab.dataset.tab === name));
        tab.tabIndex = tab.dataset.tab === name ? 0 : -1;
      }
      for (const part of tabPanels) part.hidden = part.dataset.tabPanel !== name;
    };
    const showAdvanced = (show, animate = true) => {
      const change = () => {
        advanced.open = show;
        panelMain.classList.toggle("is-advanced", show);
      };
      if (!animate) return change();
      clearRipples(panel);
      resize(change);
      enter(panel.querySelector(show ? ".advanced-page" : ".view-main"), show ? "translateX(18px)" : "translateX(-18px)");
    };
    // The panel always opens on its first page; "自定义" in the gear menu opens it on the
    // custom servers, under 网络.
    selectTab("network");
    showAdvanced(options.advanced === true, false);
    advanced.querySelector("summary").addEventListener("click", (event) => {
      event.preventDefault();
      showAdvanced(true);
      // From the keyboard, the focus follows to the page's way back.
      if (event.detail === 0) $("advanced-back").focus();
    });
    $("advanced-back").addEventListener("click", (event) => {
      showAdvanced(false);
      if (event.detail === 0) advanced.querySelector("summary").focus();
    });
    for (const tab of tabs) {
      tab.addEventListener("click", () => {
        if (tab.dataset.tab === advancedTab) return;
        resize(() => selectTab(tab.dataset.tab));
        enter(tabPanels.find((part) => !part.hidden), "translateY(6px)");
      });
    }
    // The arrow keys go from tab to tab, as in any tab list.
    panel.querySelector(".tabs").addEventListener("keydown", (event) => {
      const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
      if (!step) return;
      event.preventDefault();
      const next = tabs[(tabs.findIndex((tab) => tab.dataset.tab === advancedTab) + step + tabs.length) % tabs.length];
      next.focus();
      next.click();
    });
    // A press ripples over the colored part of a switch or of a choice, otherwise over the
    // control itself; not over a question mark, whose bubble the ripple would cut off.
    panel.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || !(event.target instanceof Element)) return;
      const target = event.target.closest("button:not(.row-help), a[href], summary, .switch, .mode-select label, .takeover-select label, .host-option");
      if (!target || target.matches(":disabled")) return;
      ripple(target.matches(".switch, .mode-select label, .takeover-select label") ? target.querySelector("span") : target, event);
    });
    const enabled = $("enabled");
    const disabledNote = $("disabled-note");
    const needsEnabled = [...panel.querySelectorAll("[data-needs-enabled]")];
    const theme = $("theme");
    const systemTheme = root.matchMedia("(prefers-color-scheme: dark)");
    const systemColors = () => (systemTheme.matches ? "dark" : "light");
    const applyTheme = () => {
      panel.dataset.theme = theme.dataset.value === "auto" ? systemColors() : theme.dataset.value;
    };
    const showTheme = (value) => {
      theme.dataset.value = value;
      theme.title = `面板主题：${THEME_LABELS[value]}。点击切换`;
      theme.setAttribute("aria-label", theme.title);
      applyTheme();
    };
    systemTheme.addEventListener("change", applyTheme);
    const resetSettings = $("reset-settings");
    const customSection = $("custom-hosts");
    const hostInput = $("host-input");
    const hostError = $("host-error");
    const activeCount = $("active-count");
    const totalSpeed = panel.querySelector(".run-speed");
    let customHosts = [];

    const save = (update) => post("settings-update", update);
    let comparing = null;
    const compareStart = $("compare-start"), compareState = $("compare-state"), results = $("compare-results");
    if (location.pathname !== "/player.html") {
      $("compare-info").textContent = "請在影片視窗暫停播放，再點右上角的閃電小電視開啟實測。";
      compareStart.disabled = true;
    }
    compareStart.addEventListener("click", async event => {
      if (!event.isTrusted) return;
      if (comparing) { comparing.abort(); return; }
      comparing = new AbortController();
      results.replaceChildren();
      compareStart.textContent = "停止實測";
      $("compare-info").hidden = true;
      try {
        const report = await root.__BTR_DESKTOP__.compareServers(comparing.signal, (step, name) => {
          compareState.textContent = step < 0 ? name : `正在測試 ${name}　${step + 1} / 16`;
        });
        compareState.textContent = `每次 ${(report.length / 1048576).toFixed(2)} MB，顯示下載耗時中位數`;
        for (const row of report.rows) {
          const line = document.createElement("div");
          line.className = "compare-line";
          const sorted = row.times.slice().sort((a, b) => a - b);
          const result = document.createElement("strong");
          const summary = row.failed ? `${row.failed} 次失敗` : Math.round((sorted[1] + sorted[2]) / 2) + " 毫秒";
          result.textContent = `${row.name}　${summary}`;
          const detail = document.createElement("small");
          detail.textContent = `${row.used} 站 · ${(row.received / 1048576).toFixed(2)} MB · ${row.times.join("/") || "—"} ms`;
          if (!row.failed) {
            const apply = document.createElement("button");
            apply.type = "button";
            apply.textContent = "採用";
            apply.title = row.hosts.join("\n");
            apply.addEventListener("click", () => {
              save({ mode: "custom", customHosts: row.hosts, wideRace: row.expand });
              compareState.textContent = `已改用${row.name}，從下一段下載生效。`;
            });
            line.append(apply);
          }
          line.append(result, detail);
          results.append(line);
        }
      } catch (error) {
        $("compare-info").hidden = false;
        compareState.textContent = error.message;
      } finally {
        comparing = null;
        compareStart.textContent = "重新比較";
      }
    });
    $("all-hosts").addEventListener("click", () => setCustomHosts([...new Set([...customHosts, ...KNOWN_HOSTS])].slice(0, MAX_CUSTOM_HOSTS)));

    // A slider at the stop of `value`: the mark stays on the default, the colored part runs
    // from it to the thumb, and the value turns pink once it is not the default. With 自动线程数
    // on, the slider of the threads is out of use and says so; it keeps the viewer's own count.
    function showSlider(key, value) {
      const { id, stops, usual, text } = SLIDERS[key];
      const input = $(id), row = input.closest(".row"), top = stops.length - 1;
      const index = stops.indexOf(stops.includes(Number(value)) ? Number(value) : usual);
      const off = key === "concurrency" && $("auto-concurrency").checked;
      input.value = String(index);
      input.disabled = off;
      input.setAttribute("aria-valuetext", text(stops[index]));
      input.parentElement.style.setProperty("--mark", String(stops.indexOf(usual) / top));
      input.parentElement.style.setProperty("--at", String(index / top));
      row.querySelector("output").value = off ? "自动" : text(stops[index]);
      row.classList.toggle("is-off", off);
      row.classList.toggle("is-changed", !off && stops[index] !== usual);
    }

    function setMode(mode) {
      for (const radio of shadow.querySelectorAll('input[name="mode"]')) radio.checked = radio.value === mode;
      customSection.hidden = mode !== "custom";
    }

    function renderHosts() {
      $("custom-count").textContent = String(customHosts.length);
      $("custom-empty").hidden = customHosts.length > 0;
      $("wide-controls").hidden = !cdn.isDefaultPool(customHosts);
      const known = $("known-hosts");
      known.replaceChildren(...HOST_GROUPS.map(([title, hosts]) => {
        const group = document.createElement("fieldset");
        group.className = "host-group";
        const legend = document.createElement("legend");
        legend.textContent = title;
        group.append(legend, ...hosts.map((value) => {
          const label = document.createElement("label");
          label.className = "host-option";
          const input = document.createElement("input");
          input.type = "checkbox";
          input.value = value;
          input.checked = customHosts.includes(value);
          const text = document.createElement("span");
          text.textContent = value;
          label.append(input, text);
          return label;
        }));
        return group;
      }));
      $("manual-hosts").replaceChildren(...customHosts.filter((value) => !KNOWN_HOSTS.includes(value)).map((value) => {
        const row = document.createElement("div");
        row.className = "manual-host";
        const text = document.createElement("span");
        text.textContent = value;
        const remove = document.createElement("button");
        remove.type = "button";
        remove.dataset.remove = value;
        remove.textContent = "×";
        remove.setAttribute("aria-label", `删除 ${value}`);
        row.append(text, remove);
        return row;
      }));
    }

    function setCustomHosts(next) {
      customHosts = next;
      renderHosts();
      save({ customHosts });
    }

    function render(settings) {
      showTheme(settings.theme);
      enabled.checked = settings.enabled;
      disabledNote.hidden = settings.enabled !== false;
      panelMain.classList.toggle("is-off", settings.enabled === false);
      for (const node of needsEnabled) node.inert = settings.enabled === false;
      for (const radio of shadow.querySelectorAll('input[name="takeover"]')) radio.checked = radio.value === settings.takeover;
      for (const [id, key, usual] of SWITCHES) $(id).checked = usual ? settings[key] !== false : settings[key] === true;
      for (const key of Object.keys(SLIDERS)) showSlider(key, settings[key]);
      setMode(settings.mode);
      customHosts = settings.customHosts;
      renderHosts();
    }

    enabled.addEventListener("change", () => save({ enabled: enabled.checked }));
    // Each click goes on to the next choice: from 自动 to the colors the system is not showing,
    // then to the ones it is (now kept by hand), then back to 自动.
    theme.addEventListener("click", () => {
      const system = systemColors();
      const other = system === "dark" ? "light" : "dark";
      const current = theme.dataset.value;
      const next = current === "auto" ? other : current === other ? system : "auto";
      showTheme(next);
      save({ theme: next });
    });
    for (const [id, key] of SWITCHES) $(id).addEventListener("change", (event) => save({ [key]: event.target.checked }));
    for (const [key, { id, stops }] of Object.entries(SLIDERS)) {
      $(id).addEventListener("input", (event) => {
        const value = stops[Number(event.target.value)];
        showSlider(key, value);
        save({ [key]: value });
      });
    }
    // A bubble that would leave the top of the panel opens under its question mark instead.
    const placeBubble = (event) => {
      const help = event.target instanceof Element ? event.target.closest(".row-help") : null;
      if (help) help.classList.toggle("is-low", help.getBoundingClientRect().top - panel.getBoundingClientRect().top < 96);
    };
    panel.addEventListener("pointerover", placeBubble);
    panel.addEventListener("focusin", placeBubble);
    for (const radio of shadow.querySelectorAll('input[name="mode"]')) {
      radio.addEventListener("change", () => {
        if (!radio.checked) return;
        setMode(radio.value);
        save({ mode: radio.value });
      });
    }
    for (const radio of shadow.querySelectorAll('input[name="takeover"]')) {
      radio.addEventListener("change", () => { if (radio.checked) save({ takeover: radio.value }); });
    }
    $("known-hosts").addEventListener("change", (event) => {
      const input = event.target;
      if (!(input instanceof HTMLInputElement) || !KNOWN_HOSTS.includes(input.value)) return;
      if (input.checked && customHosts.length >= MAX_CUSTOM_HOSTS) {
        input.checked = false;
        hostError.textContent = `最多选 ${MAX_CUSTOM_HOSTS} 个服务器。`;
        return;
      }
      hostError.textContent = "";
      setCustomHosts(input.checked ? [...customHosts.filter((value) => value !== input.value), input.value] : customHosts.filter((value) => value !== input.value));
    });
    $("manual-hosts").addEventListener("click", (event) => {
      const value = event.target instanceof HTMLElement ? event.target.dataset.remove : "";
      if (value) setCustomHosts(customHosts.filter((item) => item !== value));
    });
    $("host-form").addEventListener("submit", (event) => {
      event.preventDefault();
      const value = core.normalizeCdnHost(hostInput.value);
      if (!value) hostError.textContent = "这不是 B 站的视频服务器地址。";
      else if (customHosts.includes(value)) hostError.textContent = "这个服务器已经在列表里了。";
      else if (customHosts.length >= MAX_CUSTOM_HOSTS) hostError.textContent = `最多选 ${MAX_CUSTOM_HOSTS} 个服务器。`;
      else {
        hostError.textContent = "";
        hostInput.value = "";
        setCustomHosts([...customHosts, value]);
      }
    });
    // It asks in place: the second click is the answer, and going elsewhere takes the question back.
    let resetAsked = 0;
    const stopAsking = () => {
      root.clearTimeout(resetAsked);
      delete resetSettings.dataset.asking;
      resetSettings.textContent = "恢复默认设置";
    };
    resetSettings.addEventListener("click", () => {
      if (resetSettings.dataset.asking) {
        stopAsking();
        post("settings-reset");
        current?.close();
        return;
      }
      resetSettings.dataset.asking = "true";
      resetSettings.textContent = "确认？";
      resetAsked = root.setTimeout(stopAsking, 4000);
    });
    resetSettings.addEventListener("blur", stopAsking);
    const copyStatus = $("debug-copy-status");
    const copyText = $("debug-copy-text");
    const copyButton = $("debug-copy");
    let copyDoneTimer = 0;
    copyButton.addEventListener("click", async () => {
      const text = diagnostics();
      let copied = false;
      try { await navigator.clipboard.writeText(text); copied = true; } catch (_error) {}
      if (!copied) {
        // Without the clipboard API (or its permission): select the text for the viewer.
        copyText.hidden = false;
        copyText.value = text;
        copyText.focus();
        copyText.select();
        try { copied = document.execCommand("copy"); } catch (_error) {}
      }
      // Done, the button says so in place for a moment, keeping its width; otherwise the note
      // next to it points to the text to copy by hand.
      root.clearTimeout(copyDoneTimer);
      copyStatus.classList.toggle("failed", !copied);
      copyStatus.textContent = copied ? "" : "没能自动复制，请手动复制下面的内容";
      if (!copied) return;
      if (!copyButton.style.minWidth) copyButton.style.minWidth = `${copyButton.offsetWidth}px`;
      copyButton.textContent = "已复制";
      copyDoneTimer = root.setTimeout(() => { copyButton.textContent = "复制"; }, 2500);
    });

    // Keys typed into the panel belong to it. The shadow root hides the input from the page,
    // so the player's shortcuts (space, F, arrows) would otherwise react to them.
    const keepKeys = (event) => { if (event.key !== "Escape") event.stopPropagation(); };
    for (const type of ["keydown", "keyup", "keypress"]) panel.addEventListener(type, keepKeys);

    // 运行状态 opens BTR 统计信息 over the player (stats-panel.js), and this panel, which
    // would lie in front of it, closes.
    const runState = panel.querySelector(".run-state");
    runState.disabled = !root.__BILI_STATS_PANEL__?.available();
    runState.addEventListener("click", () => { if (root.__BILI_STATS_PANEL__.open()) close(); });

    // The threads and the speed now: asking for stats makes the page send fresh ones. The
    // numbers run to their new values instead of jumping there.
    const shown = { threads: 0, speed: 0 };
    let rollFrame = 0;
    const showRunState = (threads, speed) => {
      activeCount.textContent = String(Math.round(threads));
      totalSpeed.textContent = core.formatSpeed(speed);
    };
    const refresh = () => {
      const from = { ...shown };
      shown.threads = Math.max(0, Math.trunc(Number(latestStats?.activeThreads) || 0));
      shown.speed = Math.max(0, Number(latestStats?.totalSpeedBps) || 0);
      root.cancelAnimationFrame(rollFrame);
      if (still() || (from.threads === shown.threads && from.speed === shown.speed)) showRunState(shown.threads, shown.speed);
      else {
        const startedAt = performance.now();
        const roll = (now) => {
          if (current?.host !== host) return;
          const progress = Math.min(1, (now - startedAt) / 360);
          const eased = 1 - (1 - progress) ** 3;
          showRunState(from.threads + (shown.threads - from.threads) * eased, from.speed + (shown.speed - from.speed) * eased);
          if (progress < 1) rollFrame = root.requestAnimationFrame(roll);
        };
        rollFrame = root.requestAnimationFrame(roll);
      }
      post("get-stats");
    };
    const timer = setInterval(refresh, 400);
    const onKey = (event) => { if (event.key === "Escape") close(); };
    // However the panel was found, the viewer has found it.
    const close = () => {
      if (current?.host !== host) return;
      current = null;
      comparing?.abort();
      clearInterval(timer);
      root.cancelAnimationFrame(rollFrame);
      systemTheme.removeEventListener("change", applyTheme);
      document.removeEventListener("keydown", onKey, true);
      clearRipples(panel);
      dialog.remove();
    };
    // Changes made elsewhere (the gear menu, another tab) arrive as new settings.
    current = { host, close, render };
    backdrop.addEventListener("click", close);
    closeButton.addEventListener("click", close);
    document.addEventListener("keydown", onKey, true);
    // Esc on a modal dialog closes it natively; clean up the same way as the button.
    dialog.addEventListener("cancel", (event) => { event.preventDefault(); close(); });
    (document.body || document.documentElement).append(dialog);
    try { dialog.showModal(); }
    catch (_error) { dialog.setAttribute("open", ""); }
    // Until bridge.js sends the stored settings, its defaults: 自动线程数 is on there, while
    // normalizeSettings on its own leaves it off.
    render(latestSettings || core.normalizeSettings({ autoConcurrency: true }));
    post("get-settings");
    refresh();
    panel.focus();
  }

  const toggle = () => (current ? current.close() : open());

  btrSignal.addEventListener("abort", () => current?.close(), { once: true });

  root.addEventListener("message", (event) => {
    if (event.source !== root || event.data?.channel !== CHANNEL) return;
    if (event.data.type === "settings") {
      latestSettings = core.normalizeSettings(event.data.payload);
      current?.render(latestSettings);
    } else if (event.data.type === "stats") {
      latestStats = event.data.payload;
    } else if (event.data.type === "open-settings" && root.top === root) {
      // "自定义" in the gear menu: the custom servers are under 高级设置.
      open({ advanced: true });
    }
  }, { signal: btrSignal });

  // Settings sent before this file ran went unheard.
  post("get-settings");

  root.__BTR_SETTINGS_PANEL__ = Object.freeze({ open, close: () => current?.close(), toggle, isOpen: () => Boolean(current) });
})(globalThis);
