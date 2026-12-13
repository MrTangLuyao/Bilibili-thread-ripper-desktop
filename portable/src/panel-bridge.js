(function (root) {
  "use strict";
  // Connect the panel to this session's settings and hide browser-only options.
  const api = root.__BTR_DESKTOP__;
  const CHANNEL = "__BILI_RANGE_ACCELERATOR_V1__";
  const post = (type, payload) => root.postMessage({ channel: CHANNEL, type, payload }, "*");
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (_) {}
    const area = document.createElement("textarea");
    area.value = text; area.style.cssText = "position:fixed;opacity:0";
    (document.querySelector("dialog") || document.body).append(area);
    area.select();
    try { return document.execCommand("copy"); } catch (_) { return false; } finally { area.remove(); }
  }

  function mount(panel) {
    const notice = document.createElement("p");
    notice.className = "btr-session-note";
    notice.textContent = "設定只保留到本次使用結束。";
    panel.querySelector(".view-main").prepend(notice);
    // 接管方式 as in the browser version, greyed out: the client only has the compatibility
    // mode (its settings always say "compat", so that choice shows as picked).
    for (const radio of panel.querySelectorAll('.takeover-select input[name="takeover"]')) radio.disabled = true;
    panel.querySelector(".takeover-select").setAttribute("aria-disabled", "true");
    panel.querySelector(".takeover-note").textContent = "桌面版僅支援相容模式。";
    // The client cannot open links in a browser: the GitHub button copies the address instead.
    const link = panel.querySelector("#github-link");
    link.title = link.ariaLabel = "複製專案連結";
    link.removeAttribute("target");
    const copyStatus = document.createElement("p");
    copyStatus.className = "btr-copy-status";
    copyStatus.setAttribute("role", "status");
    link.closest("header").after(copyStatus);
    link.addEventListener("click", async event => {
      event.preventDefault();
      copyStatus.textContent = await copy(link.href) ? "已複製專案連結" : "複製失敗，專案連結為 " + link.href;
    });
  }

  root.__BTR_PANEL_HOST__ = Object.freeze({
    projectUrl: "https://github.com/MrTangLuyao/Bilibili-thread-ripper-desktop",
    // 缓冲, 加速范围, 自动清晰度 and 网页版本 are the browser version's: the client plays by
    // itself.
    hide: [".accel-controls", ".quality-controls", ".site-controls", "#tab-buffer", "#panel-buffer"],
    css: `
      .tabs { grid-template-columns: repeat(3, 1fr); }
      .takeover-select { opacity: .38; filter: grayscale(1); pointer-events: none; user-select: none; }
      .btr-session-note, .btr-copy-status { margin: 0; color: var(--subtle); font-size: 11px; line-height: 1.6; overflow-wrap: anywhere; }
      .btr-copy-status { padding: 0 12px 8px; }
      .btr-copy-status:empty { display: none; }
    `,
    mount
  });

  // The panel's 运行状态 and 复制诊断信息 are answered by src/page-hook.js, as in the browser.
  api.onSettings(settings => post("settings", settings));
  root.addEventListener("message", event => {
    if (event.source !== root || event.data?.channel !== CHANNEL) return;
    if (event.data.type === "get-settings") post("settings", api.getSettings());
    else if (event.data.type === "settings-update") api.setSettings(event.data.payload);
    else if (event.data.type === "settings-reset") api.resetSettings();
  }, { signal: btrSignal });
})(globalThis);
