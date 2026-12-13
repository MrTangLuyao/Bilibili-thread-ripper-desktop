(function (root) {
  "use strict";
  const api = root.__BTR_DESKTOP__;
  let panel, navButton, scheduled = false;
  const style = document.createElement("style");
  style.textContent = `
    #btr-desktop-settings{padding:24px 0;border-bottom:1px solid var(--line_regular,#303133);color:var(--text1,#d8dce2);font:inherit}
    #btr-desktop-settings h4{margin:0 0 20px;font-size:16px}#btr-desktop-settings .btr-version{margin-left:12px;color:var(--text3,#9499a0);font-size:12px;font-weight:400}
    #btr-desktop-settings .btr-row{display:flex;align-items:center;gap:16px;margin:16px 0;flex-wrap:wrap}
    #btr-desktop-settings button{border:1px solid var(--line_regular,#353638);border-radius:5px;background:var(--bg3,#252729);color:inherit;padding:7px 15px;font:inherit;cursor:pointer}
    #btr-toolbar{appearance:none;display:inline-flex;align-items:center;justify-content:center;flex:0 0 32px;width:32px;height:32px;margin:0 0 0 10px;padding:0;border:0;border-radius:4px;cursor:pointer;color:var(--text2,#9499a0);background:transparent;-webkit-app-region:no-drag;transition:background-color .2s}
    .app_header:has(#btr-toolbar) .header_search--input,.app_header:has(#btr-toolbar) .header_search--bg{right:calc(var(--win_btns_width) + 42px)}
    .app_header:has(#btr-toolbar) .header_search--bg{width:calc(100vw - 106px - var(--header_left) - var(--win_btns_width))}
    .app_player--header-right #btr-toolbar{color:var(--text1,#e3e5e7)}
    #btr-toolbar>svg{display:block;width:20px;height:20px;pointer-events:none}
    #btr-toolbar:hover,#btr-toolbar:focus-visible{background:var(--graph_bg_thick,#81858d29)}
    #btr-toolbar:focus-visible{outline:2px solid currentColor;outline-offset:-2px}
    :fullscreen #btr-toolbar{display:none}
    #btr-desktop-settings .btr-note{font-size:12px;color:var(--text3,#9499a0);line-height:1.7;margin:8px 0}
    .settings_catalog.btr-current .settings_catalog--item:not(#btr-desktop-nav){color:var(--text2,#b3bfca)!important}.settings_catalog.btr-current .settings_catalog--item:not(#btr-desktop-nav):before{display:none!important}
    #btr-desktop-nav{order:-1}.settings_catalog.btr-current #btr-desktop-nav{color:#ef77a3}.settings_catalog.btr-current #btr-desktop-nav:before{display:block!important}
  `;
  (document.head || document.documentElement).append(style);
  const toolbar = document.createElement("button");
  toolbar.type = "button";
  toolbar.id = "btr-toolbar";
  toolbar.className = "no_drag";
  toolbar.title = "BTR 加速設定";
  toolbar.setAttribute("aria-label", toolbar.title);
  toolbar.setAttribute("aria-haspopup", "dialog");
  toolbar.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
    <path d="M7.7 2.5 11.2 6m5.1-3.5L12.8 6"/><rect x="2.1" y="6.2" width="19.8" height="15" rx="3.2"/>
    <path fill="currentColor" stroke="none" d="m13.8 8.2-6.5 6.4h4l-1.1 4.8 6.6-6.8h-4.1z"/></svg>`;
  toolbar.addEventListener("click", event => {
    event.stopPropagation();
    root.__BTR_SETTINGS_PANEL__.toggle();
  });
  toolbar.addEventListener("dblclick", event => event.stopPropagation());
  toolbar.addEventListener("keydown", event => event.stopPropagation());
  const inPlayer = location.pathname === "/player.html";
  function mountToolbar() {
    if (toolbar.isConnected) return;
    const before = inPlayer
      ? document.querySelector(".app_player--header-right .header_icons .icon-pin")?.closest(".app_player--header-icon")
      : document.querySelector(".app_header--right-divider");
    if (before) before.before(toolbar);
  }
  function mount() {
    if (btrSignal.aborted) return;
    scheduled = false;
    mountToolbar();
    if (inPlayer) return;
    const general = document.querySelector(".app_settings .settings_content--item.theme-item");
    const catalog = document.querySelector(".app_settings .settings_catalog");
    if (!general || !catalog) return;
    if (!panel?.isConnected) {
      panel = document.createElement("section"); panel.id = "btr-desktop-settings"; panel.className = "settings_content--item";
      panel.innerHTML = `<h4>BTR 執行緒撕裂者<span class="btr-version">${api.version}</span></h4>
        <div class="btr-row"><button type="button" id="btr-desktop-open-panel">開啟 BTR 設定</button></div>
        <p class="btr-note">設定只保留到本次使用結束。</p>`;
      general.before(panel);
      panel.querySelector("#btr-desktop-open-panel").addEventListener("click", () => root.__BTR_SETTINGS_PANEL__.open());
    }
    if (!navButton?.isConnected) {
      navButton = document.createElement("button"); navButton.type = "button"; navButton.id = "btr-desktop-nav";
      navButton.className = "settings_catalog--item text_ellipsis"; navButton.textContent = "執行緒撕裂者";
      catalog.prepend(navButton);
      navButton.addEventListener("click", () => {
        const scroller = document.querySelector(".app_settings .settings_content");
        if (!scroller || !panel) return;
        scroller.scrollTo({ top: scroller.scrollTop + panel.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 20, behavior: "smooth" });
        catalog.classList.add("btr-current"); navButton.classList.add("active");
      });
      catalog.addEventListener("click", event => { if (!navButton.contains(event.target)) { catalog.classList.remove("btr-current"); navButton.classList.remove("active"); } }, { signal: btrSignal });
      const scroller = document.querySelector(".app_settings .settings_content");
      const updateSelection = () => {
        const top = panel.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
        const selected = scroller.scrollTop < 1 || (top <= 24 && top + panel.offsetHeight > 24);
        catalog.classList.toggle("btr-current", selected); navButton.classList.toggle("active", selected);
      };
      scroller?.addEventListener("scroll", updateSelection, { passive: true, signal: btrSignal });
      if (scroller) updateSelection();
    }
  }
  const observer = new MutationObserver(() => { if (inPlayer && toolbar.isConnected) return; if (!scheduled) { scheduled = true; requestAnimationFrame(mount); } });
  observer.observe(document.documentElement, { childList: true, subtree: true });
  btrSignal.addEventListener("abort", () => {
    observer.disconnect(); toolbar.remove(); style.remove(); panel?.remove();
    navButton?.parentElement?.classList.remove("btr-current"); navButton?.remove();
  }, { once: true });
  mount();
})(globalThis);
