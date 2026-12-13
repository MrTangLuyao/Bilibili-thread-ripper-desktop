# Browser and desktop editions

[简体中文](difference.md) · [English guide](README.en.md)

## Portable and installed desktop editions

Both editions use Bilibili's own player. The installed edition keeps its entry point, maintenance tools and settings between launches. The portable edition starts on request, connects locally for the current client session and shares settings between open windows. Its title-bar button replaces the floating control in home and player windows.

The [portable folder](portable/) includes the sources, icon, build script, tests and license. You can build it separately. Its source selection, seeking, interface and cleanup changes stay in `portable/shared/` and `portable/src/`. The installed release continues to track the browser's shared files. Review the portable differences separately when syncing, and propose general download improvements in the browser repository first.

The following comparison and sync procedures cover the browser and **installed** editions.

## Editions compared

This comparison, recorded on November 16, 2026, covers browser version `2026.11.15.1` (commit `ef014b2`) and installed desktop version `2026.11.15.1-d1`.

| | Browser edition | Installed desktop edition |
|---|---|---|
| Repository | [Bilibili-thread-ripper](https://github.com/MrTangLuyao/Bilibili-thread-ripper) | [Bilibili-thread-ripper-desktop](https://github.com/MrTangLuyao/Bilibili-thread-ripper-desktop) |
| Where it runs | Bilibili pages through Tampermonkey or a similar userscript manager. Chrome and Edge extension releases ended in `2026.9.27.1`. | The official Bilibili Windows client, which uses Electron. |

Both editions share the code that splits downloads, chooses CDN servers, and retries requests. They also share compatibility mode in `native-range-transport.js`. The browser edition offers full takeover, which supplies its own playback engine, or compatibility mode, which handles downloads while Bilibili plays the video. The installed desktop edition uses compatibility mode with the client's player. It also includes its own installation, update, removal, and monitoring tools.

Since `2026.11.10.1-d1`, desktop `src/page-hook.js` has attached the shared compatibility mode to the client player in place of `src/transport.js`. The client handles downloads for videos compatibility mode cannot attach to.

## Shared files

The eight JavaScript files in desktop `shared/` are copied byte for byte from browser `src/`. Make shared changes in the browser repository first.

| File | Purpose |
|---|---|
| `range-core.js` | Parses and splits byte ranges, normalizes settings, and recognizes Bilibili media servers. Shared settings include automatic thread count, live acceleration, the browser floating button and its position, the browser panel theme (`2026.10.7.2`), and acceleration for series (`2026.10.8.1`). The installed edition ignores the browser-only options. Live acceleration has been off by default since `2026.10.8.1`. |
| `cdn-resolver.js` | Lists, measures, rotates, and disables CDN servers, filters rejected URLs, and handles custom servers. `2026.10.17.1` added `upos-sz-mirrorcoso1` (#44) and kept P2P and edge-cache relay URLs (`mcdn`, `mountaintoys`) on relay servers (#47). A track with only relay URLs uses those URLs directly. These rules also apply to URLs from the desktop client. |
| `idm-downloader.js` | Assigns download chunks and thread slots, resumes partial downloads, retries, and starts backup requests. Playback deadlines can trigger backup requests since `0.9.4.2` when the caller supplies a deadline. The client supplies none. Automatic mode starts playback with 16 threads and steps back down after reaching 15 seconds of buffer (`2026.9.29.1`). Desktop startup, seeking, and video changes can trigger the boost. The maximum increased from 32 to 64 in `2026.10.7.1`. |
| `native-range-transport.js` | Uses multiple threads for media requests while the original player handles playback. URLs must match audio or video tracks registered for the current video. A failed segment is returned as a failure so the player can retry it. |
| `runtime-notices.js` | Records playback events from the `<video>` element for diagnostics. On-screen notices and the Debug switch were removed in `2026.11.10.1`. |
| `diagnostic-report.js` | Formats diagnostics as English text. Added in `2026.11.10.1`. |
| `settings-panel.js` | Provides the settings panel and floating button. Desktop attaches it through `src/panel-bridge.js`. |
| `stats-panel.js` | Shows BTR statistics in a player overlay styled like the built-in statistics panel. Open it from the player context menu or the settings panel's runtime status. Both editions share the player container and context menu, and each supplies data through its `page-hook.js`. Added in `2026.11.15.1`. |

Browser `dev/shared-core-test.js`, `dev/optimization-test.js`, and `dev/auto-concurrency-test.js` correspond to desktop `test/shared.test.cjs`, `test/optimization.test.cjs`, and `test/auto-concurrency.test.cjs`. The shared-core test differs only in its second-line comment. Since `0.9.4.0-d1`, the final desktop automatic-thread test has used more reliable timing that has yet to be copied to the browser edition.

To compare the shared files, place both repositories in the same parent folder and run this from the desktop repository in Bash.

```bash
for f in shared/*.js; do [ "$(git hash-object $f)" = "$(git -C ../Bilibili-thread-ripper rev-parse HEAD:src/$(basename $f))" ] && echo "same $f" || echo "DIFFERENT $f"; done
```

## Browser-only components and features

| Files | Purpose |
|---|---|
| `native-mse-player.js`, `sidx.js` | Full takeover creates a `MediaSource`, reads segment indexes, and manages buffering, seeking, quality, and codecs with the Bilibili interface still visible. Desktop uses the client's playback engine. |
| `page-hook.js` | Identifies the current video and part, fetches playinfo, starts and ends takeover, handles playlist changes, follows quality and codec settings, and renews expiring URLs. The desktop hook covers the parts needed for compatibility mode. |
| `bilibili-site.js` | Blocks the international site, which has no equivalent in the client. |
| `bridge.js`, `user_scripts/adapter/storage-shim.js` | Share settings between page modules and userscript-manager storage across Bilibili subdomains. Empty userscript-manager storage has started from defaults since `2026.10.7.2`. Desktop stores settings in client `localStorage` through `src/settings.js` and attaches the panel through `src/panel-bridge.js`. |
| `user_scripts/`, `scripts/build.mjs`, `scripts/release.mjs` | Provide the userscript, its adapter, and the browser build and release tools. |
| `live-core.js`, `live-hook.js` | Accelerate live streams at `live.bilibili.com` by blocking live P2P, racing CDN servers for segments, and prefetching playlist segments. Desktop handles on-demand playback. |

The browser edition also provides codec selection that follows Bilibili's policy, an audio acceleration switch, and an automatic quality ceiling (`2026.11.15.1`). Audio acceleration is always enabled in the client. Browser takeover includes fixes for single-video repeat, autoplay, and repeated seeking. In `0.9.4.0` it gained seeking within the current playback session, prevention of seek snapback, control over Bilibili's download scheduler and residual errors during takeover, and support for Dolby and Hi-Res audio tracks. In `0.9.4.3` it began waiting for Bilibili's buffers to be ready and following the player's Hi-Res or Dolby Atmos selection.

Other browser features include handling full buffers (`QuotaExceededError`), renewing expiring media URLs, support for `/list/`, Watch Later, and Favorites, and opening BTR settings on any `bilibili.com` page (`0.9.4.0`). Series acceleration has its own switch and uses compatibility mode on series pages (`2026.10.8.1`). In full takeover, playback can pause when its buffer runs low and resume when video and audio are both ready (`2026.10.19.1`, #48). Live acceleration was added in `0.9.4.0`. Desktop relies on the client player for its playback behavior.

## Installed desktop components

| Files | Purpose |
|---|---|
| `src/page-hook.js` | Attaches to `biliPlayer` and `nano.createPlayer`, reads media URLs, detects video changes, and attaches compatibility mode. Reads stall and buffer signals from the client's `<video>` element and supplies runtime status, diagnostics, and BTR statistics. |
| `src/settings.js` | Saves settings in `localStorage`, synchronizes windows, migrates older settings, and fixes takeover to compatibility mode. |
| `src/panel-bridge.js`, `src/player-settings.js`, `src/settings-view.js` | Connect the shared panel and floating button to desktop settings. The disabled takeover control explains that desktop supports compatibility mode only. The panel hides browser-only buffer, acceleration-scope, and web-edition controls and adds updates. The player's additional playback settings offer CDN and thread count, including Auto. The BTR section of the client settings offers the floating window toggle, BTR settings, updates, and uninstall. |
| `src/updates.js`, `src/update-main.cjs` | Read `latest.json` for updates, install after confirmation, and uninstall. |
| `src/bootstrap.cjs` | Adds a standard preload script to the client entry point while preserving official update caches and integrity checks. |
| `launcher/` (`BTR_Desktop.exe`, `BTR_Guard.exe`) | Provides separate maintenance windows for installation, updates, and removal. The guard offers to reconnect BTR after an official installer replaces the client files. The `-silence` option hides update, removal, and reconnect windows for development and testing (`0.9.4.0-d1`). Standard and administrator accounts can run the programs from `2026.10.7.2-d1` onward. |
| `install.ps1`, `force-update.ps1` | Provide one-command installation and forced reinstall. |
| `latest.json`, `packages/` | Hold the manifest and installer packages. Any version string different from the installed string triggers an update prompt, including a rollback. Replacing a ZIP under the same version produces no prompt. Publish the matching ZIP and checksum with the manifest. Automatic prompts are optional and installation requires confirmation. Publishing `latest.json` makes the update available to users. |

## Connecting compatibility mode to each player

Both editions use the same `native-range-transport.js`. Each `src/page-hook.js` connects it to its own player.

| | Browser edition | Installed desktop edition |
|---|---|---|
| Identify the video | Reads the page URL and data for the video and part, then requests playinfo. | Reads the player's `getManifest()`. Media URLs arrive through `Player_PlayUrl_Done`. |
| `window.player` | Provided by the Bilibili website. | Points to the client's `biliPlayer`. |
| Player still starting | Waits about three seconds. A regular video can then switch to full takeover. | Waits for the player while the client handles downloads. |
| Unsupported player interface | Returns control to the Bilibili player. | Leaves downloads to the client and retries attachment at the next video. |
| Automatic thread signals | Stall and buffer signals are available in full takeover. | Stall and buffer signals come from the client's `<video>` element. |
| Failed segment | Returns the failure to the player for retry. | Returns the failure to the player for retry. |

Desktop's former `src/transport.js` raced only the initial requests and rotated the preferred server for small 64–128 KiB requests to spread consecutive audio requests across servers. Since that file was removed in `2026.11.10.1-d1`, shared compatibility mode races the first segment of each audio and video track and the first segment after a seek. Remaining requests use ordinary segmented downloading.

## Settings

Shared `range-core.js` normalizes settings. The default CDN region is mainland China. Automatic mode normally starts from eight threads, boosts to 16 at playback start, and steps back down after buffering enough data. It can rise in steps to 64 when playback stalls or buffering falls behind and backs off when extra threads bring no improvement or the server throttles requests. Manual mode uses the selected thread count, with eight as the default. Both editions accept up to 32 custom CDN entries for Bilibili media servers. Shared `idm-downloader.js` uses signals from the browser playback engine or the desktop client's `<video>` element to adjust threads.

| | Browser edition | Installed desktop edition |
|---|---|---|
| Storage | Userscript-manager storage shared by Bilibili subdomains. Falls back to the page's `localStorage` if userscript storage is unavailable. | Client page `localStorage` under `BTR_Desktop.settings.v1`. |
| Edition-specific settings | Full takeover or compatibility mode, series acceleration (on by default since `2026.10.8.1`), and experimental live acceleration (off by default since that version). | Automatic BTR update checks. A disabled live acceleration switch directs users to the web edition. |
| Opening settings | On any `bilibili.com` page, use the floating button, the userscript manager's BTR Settings command, or the player's gear menu. | Open the first item in the client's system settings. The player's additional playback settings also offer CDN and thread controls. |

## Versioning and releases

| | Browser edition | Installed desktop edition |
|---|---|---|
| Format | `2026.9.29.1` uses `year.month.day.N`, where `N` is the release number that day in Melbourne time. Through `0.9.4.3` the format was `major.minor.patch.build`. | `2026.9.29.1-d1` appends the desktop adapter revision. Each new browser base version starts at `d1`. |
| Version files | Source uses `__BTR_VERSION__`. `scripts/release.mjs` derives the version from Git tags and writes it into the generated userscript. | `desktop.json`, `package.json`, `README.md`, `docs/update-interface.md`, and `src/settings.js`. In `desktop.json`, `version` must equal `baseVersion` plus `-d` plus `adapterRevision`. |
| Release notes | `CHANGELOG.md` collects changes under `[Unreleased]` until release. | [Verification notes](docs/verification.en.md) record ported and omitted changes, reasons, tests, and local installation checks. |
| Build and package | `node scripts/build.mjs` produces a development build in `dist/`. `node scripts/release.mjs` calculates the version, updates the changelog, generates `user_scripts/bilibili-thread-ripper.user.js`, runs tests, commits, and tags. The maintainer pushes the release. | `npm run release` generates `dist/`, the two executables, `packages/BTR_Desktop-<version>.zip`, and `latest.json`. |
| Receiving updates | Userscript managers use `@version` and `@updateURL`. The generated userscript changes in release commits. | The client checks `latest.json` on `main`, automatically or on request. Users can also rerun the install command. See the [update guide](docs/update-interface.en.md). |

## Tests

| Coverage | Browser edition (`dev/`) | Installed desktop edition (`test/`) |
|---|---|---|
| Shared download engine | `shared-core-test.js` (12), `optimization-test.js` (28), and `auto-concurrency-test.js` (15). | The corresponding `shared.test.cjs`, `optimization.test.cjs`, and `auto-concurrency.test.cjs`. |
| Player integration | `regression-smoke-test.js` covers 17 test pages including buffer quotas, URL renewal, seeking in the current session, and live modules. Further tests cover track selection and the userscript. | `browser.cjs` runs 20 tests against packaged `dist/desktop.js` in a real browser. Coverage includes client player attachment, series URLs, disabled servers, custom servers, automatic thread signals, copying diagnostics, and BTR statistics. |
| Real Bilibili media | `native-mse-end-test.js` requires `BTR_TEST_BVID` and `BTR_TEST_CID`. | Maintainer testing in the actual client. |
| Simulated network benchmark | `download-benchmark.js` follows the browser player's segment request patterns. | This benchmark applies to the browser edition. The client has different request patterns. |
| Installation, updating, removal, and guard | Covered by the desktop edition. | `installer`, `update-main`, `force-update`, `guard`, `progress`, and `package` tests. Maintenance runs with `-silence` by default. Set `BTR_TEST_WINDOWS=1` to show windows. |

## Syncing shared files

1. Copy the updated browser files into `shared/` unchanged. Run the comparison command above to verify all eight files and sync `test/shared.test.cjs`, `test/optimization.test.cjs`, and `test/auto-concurrency.test.cjs`.
2. Compare the browser hook's `createNativePlayer` arguments, `onState`, and `report()` fields with desktop `src/page-hook.js`. Shared `diagnostic-report.js` shows `n/a` when `report()` omits a field.
3. Update the version and `docs/verification.md`. Run `npm run release`, `npm test`, and `node test/browser.cjs`.
4. Install locally and test in the actual client before committing and pushing.
