"use strict";

const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const vm = require("node:vm");

const scripts = ["shared/range-core.js", "shared/cdn-resolver.js", "src/settings.js"].map(filename =>
  new vm.Script(readFileSync(path.join(__dirname, "..", filename), "utf8"), { filename })
);

function createSession() {
  const channels = new Set();
  const deliveries = [];
  const storageAccesses = [];

  class BroadcastChannel extends EventTarget {
    constructor(name) {
      super();
      this.name = name;
      channels.add(this);
    }

    postMessage(data) {
      assert.ok(channels.has(this), "a closed channel must not send messages");
      for (const peer of channels) {
        if (peer === this || peer.name !== this.name) continue;
        const message = structuredClone(data);
        deliveries.push(() => {
          if (!channels.has(peer)) return;
          const event = new MessageEvent("message", { data: message });
          peer.dispatchEvent(event);
          peer.onmessage?.(event);
        });
      }
    }

    close() {
      channels.delete(this);
    }
  }

  return {
    open() {
      const events = new EventTarget();
      const window = {
        URL,
        BroadcastChannel,
        console,
        addEventListener: events.addEventListener.bind(events),
        removeEventListener: events.removeEventListener.bind(events)
      };
      for (const storage of ["localStorage", "sessionStorage", "indexedDB"]) {
        Object.defineProperty(window, storage, {
          get() {
            storageAccesses.push(storage);
            throw new Error("Persistent storage is disabled in this test");
          }
        });
      }
      const context = vm.createContext(window);
      for (const script of scripts) script.runInContext(context);
      return {
        settings: window.__BTR_DESKTOP__,
        close() {
          events.dispatchEvent(new Event("pagehide"));
        }
      };
    },
    deliverMessages() {
      for (let count = 0; deliveries.length; count += 1) {
        assert.ok(count < 100, "settings messages must stop after synchronization");
        deliveries.shift()();
      }
    },
    channels,
    storageAccesses
  };
}

test("open windows receive changes and a later window inherits their current settings", () => {
  const session = createSession();
  const first = session.open();
  const second = session.open();
  session.deliverMessages();

  const seen = [];
  const unsubscribe = second.settings.onSettings(settings => seen.push(settings.concurrency));
  first.settings.setSettings({ concurrency: 32, mode: "overseas" });
  session.deliverMessages();
  assert.equal(second.settings.getSettings().mode, "overseas");
  assert.deepEqual(seen, [8, 32]);
  unsubscribe();

  first.close();
  const later = session.open();
  session.deliverMessages();
  assert.equal(later.settings.getSettings().concurrency, 32);
  assert.equal(later.settings.getSettings().mode, "overseas");

  later.settings.resetSettings();
  session.deliverMessages();
  assert.equal(second.settings.getSettings().concurrency, 8);
  assert.equal(second.settings.getSettings().mode, "custom");
  assert.equal(second.settings.getSettings().customHosts.length, 12);
  assert.deepEqual(seen, [8, 32]);
});

test("closing every window discards choices and never accesses browser storage", () => {
  const session = createSession();
  const first = session.open();
  const second = session.open();
  session.deliverMessages();
  first.settings.setSettings({ enabled: false, mode: "overseas", concurrency: 64 });
  session.deliverMessages();
  assert.equal(second.settings.getSettings().enabled, false);

  first.close();
  second.close();
  assert.equal(session.channels.size, 0);

  const { settings } = session.open();
  session.deliverMessages();
  const fresh = settings.getSettings();
  assert.equal(fresh.enabled, true);
  assert.equal(fresh.mode, "custom");
  assert.equal(new Set(fresh.customHosts).size, 12);
  assert.equal(fresh.wideRace, false);
  assert.equal(settings.setSettings({ wideRace: true }).wideRace, true);
  assert.equal(settings.setSettings({ customHosts: fresh.customHosts.slice(1) }).wideRace, false);
  assert.equal(settings.resetSettings().wideRace, false);
  assert.equal(settings.setSettings({ wideRace: true }).wideRace, true);
  assert.equal(settings.setSettings({ mode: "overseas" }).wideRace, false);
  assert.ok(fresh.customHosts.some(host => host.startsWith("cn-hk-")));
  assert.ok(fresh.customHosts.some(host => host.includes("mirror08ct")));
  assert.equal(fresh.concurrency, 8);
  assert.deepEqual(session.storageAccesses, []);
});

test("custom servers are reduced to allowed host names before other windows receive them", () => {
  const session = createSession();
  const first = session.open();
  const second = session.open();
  session.deliverMessages();
  const changed = first.settings.setSettings({
    mode: "custom",
    customHosts: [
      " https://UPOS-SZ-MIRRORALI.BILIVIDEO.COM/video.m4s?token=example ",
      "upos-sz-mirrorali.bilivideo.com",
      "upos-sz-mirrorali.bilivideo.com.example.org",
      "https://upos-sz-mirrorali.bilivideo.com@outside.example.org/video.m4s",
      "outside.example.org"
    ]
  });
  session.deliverMessages();

  assert.equal(second.settings.getSettings().mode, "custom");
  const allowed = ["upos-sz-mirrorali.bilivideo.com"];
  assert.deepEqual(Array.from(changed.customHosts), allowed);
  assert.deepEqual(Array.from(second.settings.getSettings().customHosts), allowed);
});

test("automatic threads preserve the chosen manual count, and invalid counts use eight", () => {
  const { settings } = createSession().open();
  assert.equal(settings.getSettings().autoConcurrency, true);
  assert.equal(settings.getSettings().enabled, true);

  const manual = settings.setSettings({ enabled: false, autoConcurrency: false, concurrency: 16 });
  assert.equal(manual.enabled, false);
  assert.equal(manual.autoConcurrency, false);
  assert.equal(manual.concurrency, 16);

  const automatic = settings.setSettings({ enabled: true, autoConcurrency: true });
  assert.equal(automatic.enabled, true);
  assert.equal(automatic.autoConcurrency, true);
  assert.equal(automatic.concurrency, 16);
  assert.equal(settings.setSettings({ autoConcurrency: false }).concurrency, 16);
  assert.equal(settings.setSettings({ concurrency: 17 }).concurrency, 8);
});


const sessionSource = readFileSync(path.join(__dirname, "../src/session.js"), "utf8");
test("a foreign page, a subframe and an installed copy stay untouched", () => {
  const script = new vm.Script(sessionSource);
  for (const [origin, pathname, frame, existing, expected] of [
    ["https://bilipc.bilibili.com.invalid", "/player.html", false, false, "waiting"],
    ["https://bilipc.bilibili.com", "/login.html", false, false, "waiting"],
    ["https://bilipc.bilibili.com", "/index.html", true, false, "waiting"],
    ["https://bilipc.bilibili.com", "/index.html", false, true, "conflict"]
  ]) {
    const window = existing ? { __BTR_DESKTOP__: {} } : {};
    const keys = Object.keys(window);
    const outcome = script.runInNewContext({ document: { documentElement: {} },
      location: { origin, pathname }, window, top: frame ? {} : window });
    assert.equal(outcome, expected);
    assert.deepEqual(Object.keys(window), keys);
  }
});

test("an empty cached player is idle, positive bytes distinguish playback, loss of contact ends the session", () => {
  const source = sessionSource.replace("/* BTR_MODULES */", [
    "window.__BTR_DESKTOP__ = api;", "window.__BTR_SETTINGS_PANEL__ = {};"
  ].join("\n"));
  const script = new vm.Script(source);
  const window = new EventTarget();
  const status = { route: "", playback: null, takeover: "native", stats: { acceleratedBytes: 0 } };
  let enabled = true, closed = false, expire;
  const api = {
    getSettings: () => ({ enabled }), setSettings: value => { enabled = value.enabled; },
    close: () => { closed = true; }, getStatus: () => status
  };
  const document = { documentElement: {}, hidden: false };
  const environment = { api, AbortController, window, top: window, document,
    location: { origin: "https://bilipc.bilibili.com", pathname: "/player.html" },
    setTimeout(fn, ms) { assert.equal(ms, 15000); expire = fn; return 1; },
    clearTimeout() { expire = null; } };
  assert.equal(script.runInNewContext(environment), "home");
  const live = window.__BTR_TEMPORARY__;
  status.route = "1:1"; status.playback = { paused: false };
  assert.equal(live.pulse(), "native");
  status.takeover = "compat";
  assert.equal(live.pulse(), "bytes:0");
  status.stats.acceleratedBytes = 12345;
  assert.equal(live.pulse(), "bytes:12345");
  assert.equal(live.pulse(false), "disabled");
  assert.equal(live.pulse(true), "bytes:12345");
  Object.assign(status.playback, { width: 7680, height: 4320 });
  status.stats.seeks = [{ ms: 640, buffered: false }, { ms: 78, buffered: true }];
  assert.equal(live.pulse(), "bytes:12345:7680:4320:n640:b78");
  document.hidden = status.playback.paused = true;
  assert.equal(live.pulse(), "home");
  expire();
  assert.equal(closed, true);
  assert.equal(window.__BTR_TEMPORARY__, undefined);
  assert.equal(window.__BTR_DESKTOP__, undefined);
});
