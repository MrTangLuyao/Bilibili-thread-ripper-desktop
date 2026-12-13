(function (root) {
  "use strict";
  if (root.__BTR_DESKTOP__) return;
  const changes = new BroadcastChannel("BTR.Desktop.Temporary.1");
  const listeners = new Set();
  const source = Math.random().toString(36);
  let revision = 0, writer = "";
  function normalize(value) {
    const s = root.__BILI_RANGE_CORE__.normalizeSettings(value);
    return {
      enabled: s.enabled, takeover: "compat", autoConcurrency: value.autoConcurrency !== false,
      wideRace: s.wideRace && s.mode === "custom" && root.__BILI_CDN_RESOLVER_FACTORY__.isDefaultPool(s.customHosts),
      concurrency: s.concurrency, mode: s.mode, customHosts: s.customHosts, theme: s.theme
    };
  }
  const defaults = { mode: "custom", wideRace: false, customHosts: root.__BILI_CDN_RESOLVER_FACTORY__.DEFAULT_HOSTS };
  let current = normalize(defaults);
  function publish() {
    changes.postMessage({ revision, writer, settings: current });
  }
  function apply(settings) {
    current = normalize(settings);
    for (const notify of listeners) notify(api.getSettings());
  }
  function change(settings) {
    revision++;
    writer = source;
    apply(settings);
    publish();
    return api.getSettings();
  }
  function close() {
    changes.close();
    listeners.clear();
    root.removeEventListener("pagehide", close);
  }
  const api = {
    version: "2026.11.15.1 · 臨時版", adapterRevision: 1,
    getSettings: () => ({ ...current, customHosts: current.customHosts.slice() }),
    setSettings: patch => change({ ...current, ...patch }),
    resetSettings: () => change(defaults),
    onSettings(fn) { listeners.add(fn); fn(api.getSettings()); return () => listeners.delete(fn); },
    close
  };
  // A newly opened player asks the other live windows. Never consult the client profile.
  changes.onmessage = ({ data }) => {
    if (data === "hello") { if (revision) publish(); return; }
    if (!Number.isSafeInteger(data?.revision) || typeof data.writer !== "string" || !data.settings) return;
    if (data.revision < revision || (data.revision === revision && data.writer <= writer)) return;
    revision = data.revision;
    writer = data.writer;
    apply(data.settings);
  };
  Object.defineProperty(root, "__BTR_DESKTOP__", { configurable: true, value: api });
  root.addEventListener("pagehide", close, { once: true });
  changes.postMessage("hello");
})(globalThis);
