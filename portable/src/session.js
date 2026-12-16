(() => {
  "use strict";
  if (window !== top || location.origin !== "https://bilipc.bilibili.com" ||
      !["/index.html", "/player.html"].includes(location.pathname) || !document.documentElement)
    return "waiting";
  if (window.__BTR_TEMPORARY__) return window.__BTR_TEMPORARY__.pulse();

  const names = [
    "__BILI_RANGE_CORE__", "__BILI_CDN_RESOLVER_FACTORY__", "__BILI_IDM_DOWNLOADER_FACTORY__",
    "__BILI_NATIVE_RANGE_PLAYER_FACTORY__", "__BTR_RUNTIME_NOTICES__", "__BTR_DIAGNOSTIC_REPORT__",
    "__BILI_STATS_PANEL__", "__BTR_DESKTOP__", "__biliThreadRipperDebug", "__BTR_PANEL_HOST__",
    "__BTR_SETTINGS_PANEL__", "__BTR_TEMPORARY__"
  ];
  if (names.some(name => name in window)) return "conflict";
  const lifetime = new AbortController();
  const btrSignal = lifetime.signal;
  let timeout;
  function end() {
    clearTimeout(timeout);
    lifetime.abort();
    window.__BTR_DESKTOP__?.close();
    for (const name of names) delete window[name];
    return "ended";
  }
  function pulse(enabled) {
    clearTimeout(timeout);
    timeout = setTimeout(end, 15000);
    const api = window.__BTR_DESKTOP__;
    if (typeof enabled === "boolean") api.setSettings({ enabled });
    if (!api.getSettings().enabled) return "disabled";
    if (location.pathname === "/index.html") return "home";
    const { route, playback, takeover, stats } = api.getStatus();
    // The client keeps an empty player window alive after the user closes a video.
    if (!route || !playback || (document.hidden && playback.paused)) return "home";
    if (takeover !== "compat") return "native";
    const state = "bytes:" + stats.acceleratedBytes;
    if (!playback.width || !playback.height) return state;
    const seeks = (stats.seeks || []).map(item => (item.buffered ? "b" : item.replay ? "r" : "n") + item.ms);
    return [state, playback.width, playback.height, ...seeks].join(":");
  }
  try {
    /* BTR_MODULES */
    if (!window.__BTR_DESKTOP__?.getStatus || !window.__BTR_SETTINGS_PANEL__) throw Error("BTR incomplete");
    window.__BTR_TEMPORARY__ = Object.freeze({ pulse, end });
    window.addEventListener("pagehide", end, { once: true, signal: btrSignal });
    return pulse();
  } catch (error) {
    end();
    throw error;
  }
})()
