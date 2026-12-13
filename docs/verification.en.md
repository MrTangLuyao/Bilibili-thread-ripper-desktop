# Verification records
[简体中文](verification.md) · [English guide](../README.en.md)

## 2026-12-13 Portable edition

These measurements describe one Windows computer and network. The older records below document the installed edition and its separate release process.

### Build and interface

- Ran `./build.ps1 -Test` from the standalone `portable` folder using PowerShell 7 and Node.js 24. All 66 tests passed. The three existing installed-edition download suites also passed 55 tests. The suites overlap and their counts should not be added.
- Restart protection and the BTR window layout passed at 100%, 125%, 150%, 175%, 200%, 250% and 300%. Live client interaction used 100% scaling.
- Started BTR and used the original client shortcut. One initial cold start timed out. After extending the wait, repeated launches exited normally, relaunched once, connected to the home window and returned to standby on full exit. Hashes of the client executable, resource archive and shortcut matched before and after testing.
- Opened settings from the title bar beside Search and to the left of the player pin. Confirmed the floating control was gone. Exercised Compare, Apply, Select all built-in sources and Restore defaults. Compared all 15 embedded resources of the rebuild with the tested executable.

### Selecting 12 sources

Candidates included the original set and public entries from [CCB](https://raw.githubusercontent.com/Kanda-Akihito-Kun/ccb/main/data/cdn.json) and [Biliverse](https://github.com/Biliverse/Redirect/releases). Group names follow the panel. Names omit `.bilivideo.com`. Each source was asked for a 512 KiB sample twice on each of two 8K videos, landscape and space. Checks covered range, total file length and exact byte equality with previously played content. Each attempt had a 2.2 s limit. A failed first attempt skipped the second for that video.

Of 33 candidates, 18 passed all four checks. The 12 below had a median at or below 200 ms. The next fastest passing source had a median of 363 ms. Nine additions bring the original 13 choices to 22. IDs identify screening order. Times are in milliseconds.

| ID | Name | Group | Source | Landscape | Space | Median |
| ---: | --- | --- | --- | ---: | ---: | ---: |
| 18 | upos-sz-mirror08ct | Mainland | New | 143 / 59 | 61 / 64 | 62.5 |
| 32 | cn-hk-eq-01-14 | Hong Kong | New | 118 / 60 | 83 / 87 | 85 |
| 15 | upos-sz-mirrorhwb | Mainland | New | 746 / 58 | 101 / 57 | 79.5 |
| 12 | cn-hk-eq-01-03 | Hong Kong | Existing | 127 / 69 | 89 / 86 | 87.5 |
| 3 | upos-sz-mirror08c | Mainland | Existing | 113 / 58 | 387 / 119 | 116 |
| 30 | cn-hk-eq-01-12 | Hong Kong | New | 119 / 69 | 104 / 100 | 102 |
| 14 | upos-sz-mirroralib | Mainland | New | 577 / 114 | 205 / 82 | 159.5 |
| 11 | cn-hk-eq-01-01 | Hong Kong | Existing | 164 / 58 | 246 / 110 | 137 |
| 29 | cn-hk-eq-01-10 | Hong Kong | New | 206 / 54 | 326 / 165 | 185.5 |
| 28 | cn-hk-eq-01-09 | Hong Kong | New | 201 / 136 | 96 / 109 | 122.5 |
| 31 | cn-hk-eq-01-13 | Hong Kong | New | 210 / 172 | 108 / 91 | 140 |
| 27 | upos-sz-mirror08h | Overseas | New | 1611 / 59 | 68 / 63 | 65.5 |

### Controlled downloads

Pause playback and choose **高级设置 → 實測 → 開始比較**. Four positions per video, four groups and four trials per group yielded 128 downloads. Each group occupied each order slot once per position. All trials had 16 connection slots. Within a round the same bytes were downloaded and compared across groups in two stages, initial selection and subsequent download. Each cell is the median of four times in milliseconds. Compare within a row because payloads differ across positions.

| Run | Position | MiB per trial | Shortlist 4 | Standard 12 | Wide 12 | All 22 |
| ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 1 | Landscape 1 | 1.81 | 356 | 355 | 371 | 327 |
| 2 | Landscape 2 | 1.43 | 338 | 370 | 345 | 351 |
| 3 | Space 1 | 2.00 | 511 | 485 | 467 | 533 |
| 4 | Space 2 | 2.00 | 359 | 555 | 398 | 386 |
| 5 | Space 3 | 1.86 | 360 | 351 | 299 | 237 |
| 6 | Space 4 | 2.00 | 517 | 348 | 299 | 315 |
| 7 | Landscape 3 | 2.00 | 470 | 412 | 447 | 478 |
| 8 | Landscape 4 | 2.00 | 456 | 432 | 426 | 504 |

Both twelve-source groups use the same list. Standard races up to eight sources at first and generally selects six for subsequent ranges. Wide lets all twelve participate. All 22 expands the pool while keeping the standard selection limits. The custom list limit stays at 32. Service-side limits are unchanged.

| 32 trials per group | Median | Mean | 90th percentile | Worst | Approx. data received |
| --- | ---: | ---: | ---: | ---: | ---: |
| Shortlist 4 | 366 ms | 507 ms | 841 ms | 1535 ms | 61.29 MiB |
| Standard 12 | 362.5 ms | 493 ms | 828 ms | 1358 ms | 61.82 MiB |
| Wide 12 | 365 ms | 402 ms | 558 ms | 868 ms | 63.68 MiB |
| All 22 | 375 ms | 421 ms | 575 ms | 1039 ms | 62.76 MiB |

Wide won six of eight paired positions and cut the mean by about 18%, although its pooled median was 2.5 ms slower. Received data includes duplicate transfers and rose about 3%. All 22 was fastest at only two positions.

### Seeking to a new frame

For the same 7680 × 4320 landscape video, both settings were tested at the same six unbuffered positions. The first set ran Standard then Wide. The second reversed the order. The client was fully restarted when switching. Times in seconds run from the player starting a seek to delivery of a frame near its target.

| Setting | First three positions | Second three positions | Mean across six |
| --- | --- | --- | ---: |
| Standard 12 | 1.42, 0.76, 1.64 | 1.47, 0.75, 0.69 | 1.12 s |
| Wide 12 | 1.45, 0.88, 1.74 | 1.17, 1.02, 0.73 | 1.17 s |

Standard was quicker at five of six positions. The displayed values give a mean difference of about 43 ms. Faster transfers do not guarantee faster decoding or presentation. Near-instant 8K seeking remains unproven. Standard stays enabled by default. Results can vary by machine and route.

A separate earlier three-position experiment reduced the mean unbuffered seek from 1.33 s to 0.91 s and measured a 0.76 s replay mean. It tested scheduling and memory reuse. Those gains cannot be attributed to the new sources. The replay cache is confined to the current player, with at most 24 entries and 96 MiB total.

## 2026.11.15.1-d1 Browser release sync and BTR Statistics

2026-11-16. Eight shared files matched browser release 2026.11.15.1 (`ef014b2`) byte for byte. The new BTR Statistics panel shows takeover mode, resolution, bitrate, dropped frames, acceleration and failure counts, speed and buffer charts, threads, and per-node speeds. It opens from the player's context menu or Runtime Status. The player package for client 1.20.0 was inspected to confirm the menu and container structure. Compatibility mode also handles changed media URLs that still match the underlying file. The desktop diagnostic report shows audio acceleration and automatic quality limits as n/a. Audio remains accelerated and automatic quality limits require full takeover.

- Node tests passed 75 of 76, with the guard-prompt click test skipped by default unless `BTR_TEST_WINDOWS=1`. Browser tests passed 20 of 20, including the statistics menu entry, compatibility data, close button, and Runtime Status without a player.
- The LF release build and tests ran from a separate checkout. The local one-click install produced matching `dist/desktop.js` and `dist/payload.json`. The installed client launcher was 1.19.0 and the client actually running from the update cache was 1.20.0. The maintainer reported no issues in client 1.20.0. The rebuilt release package used the same code with this record updated.

## 2026.11.10.1-d1 Compatibility mode only

2026-11-11. Seven shared files matched browser release 2026.11.10.1 (`129dac7`) byte for byte. The old desktop downloader was replaced by the browser release's compatibility transport. Unsupported videos and failed ranges return to the client for native handling. The desktop setting is fixed to compatibility mode. CDN and thread settings carry over, while the former on-screen error toggle is removed. Diagnostics identify the desktop edition. Episode data is normalized for compatibility mode, and the client handles DRM and preview-only episodes.

- Node tests passed 75 of 76, with the guard-prompt click test skipped by default. Browser tests passed 19 of 19, covering byte-accurate fetch and XHR ranges, unrelated URLs, cancellation, excluded nodes, custom servers, native retries, player readiness, disabling BTR, episodes and DRM, and copying diagnostics.
- The LF release build and tests ran from a separate checkout. The locally installed payload matched the build on client 1.19.0, where the maintainer reported no issues. The release rebuild differed from the local package in line endings only.

## 2026.10.30.1-d2 Restored BTR in client settings

2026-11-01. Client system settings regained controls for the floating button, opening the BTR panel, automatic updates, checking for updates, and uninstalling. Update and uninstall still require a real click. The floating button opens the panel home, while the player's Custom entry opens Advanced Settings on the Network tab.

- Browser regression passed. Node tests recorded 81 passes and one skip.
- In the real client, the panel could open from system settings after hiding the floating button. The button could be restored, update checks ran, and the uninstall confirmation opened and was canceled.

## 2026.10.30.1-d1 Shared floating button and settings panel

2026-10-31. The desktop edition adopted the floating button and panel from browser release 2026.10.30.1, making the panel the sixth shared file. Client system settings lost the BTR section in this revision. First-run guidance and reset to defaults were added. Update and uninstall continued to require real clicks. The desktop guide state was stored in BTR settings.

- Browser regression passed. Node tests recorded 81 passes and one skip. The maintainer also tested this revision in the real client.

## 2026.10.19.1-d1 Browser release sync and relay addresses

2026-10-19. Five shared files matched browser release 2026.10.19.1 (`8ea1e78`) byte for byte. The mainland server list gained mirrorcoso1, increasing known entries from 12 to 13. P2P and edge relay addresses stayed on their original relays instead of being moved to regular nodes that returned 403. Browser-only episode controls, player takeover changes, and live acceleration remained outside the desktop changes.

- Shared tests grew from 10 to 12, adding coverage for relay addresses and relay-only audio tracks. Node tests recorded 81 passes and one default skip. All 17 browser tests passed.
- In five parallel suite runs, one timing-sensitive node test failed twice on whether a partially responding node was tried. The desktop shared test file passed 10 consecutive standalone runs, and its browser counterpart passed five. The original record kept the issue open for a coordinated test change.
- A separate LF checkout produced the release. The local one-click upgrade from 2026.10.7.2-d1 on client 1.19.0 verified the payload hash and the new startup entry and guard. The old guard exited and the client was left closed. The maintainer later reported no issues in the real client.

## 2026.10.7.2-d1 Browser release sync and 64 automatic threads

2026-10-08. Five shared files matched browser release 2026.10.7.2 (`30d820a`) byte for byte. Automatic thread levels changed from 8, 12, 16, 24, and 32 to include 48 and 64. Manual mode still allowed up to 128. The maintenance app and guard could now run elevated. A standard launch continued to request elevation when writing client files. Browser-only theme, script manager, and full takeover changes stayed in the browser release.

- Node tests passed 79 of 80, with the guard-prompt click test skipped by default. All 17 browser tests passed.
- The release was built and tested from an LF checkout. The local one-click upgrade from 2026.9.29.1-d1 on client 1.19.0 verified the payload hash and the new startup entry and guard. The old guard exited and the client was left closed. The maintainer later reported no issues in client 1.19.0.

## 2026.9.29.1-d1 Date-based versions and faster playback startup

2026-09-29. Five shared files matched browser release 2026.9.29.1 (`ebd811c`) byte for byte. In automatic mode, starting, reloading, or seeking begins with at least 16 threads within the server rate limit. After 15 seconds of forward buffer, the count drops one level every 2.5 seconds toward its previous level. If playback struggles early, normal increases resume. If it still struggles after 30 seconds, the controller keeps its current level. Fixed thread counts remain available. The date-based version format worked with the existing update comparison.

- Five automatic-concurrency tests were added and two expectations updated. Coverage included startup, buffer recovery, slow playback, the 30-second limit, seeking, and rate limits. The optimization suite grew from 13 to 28 tests when it caught up with the browser suite.
- The local one-click install upgraded 0.9.4.2-d1. Real playback acceptance remained pending. Live acceleration and the browser-specific HEVC and full takeover fixes stayed outside this desktop release.

## 0.9.4.2-d1 Browser release sync and download scheduling

2026-09-23. Five shared files matched browser release 0.9.4.2 (`847848a`) byte for byte. The new scheduling and backup-request rules applied to requests with a playback deadline. The desktop client kept its existing queue and backup timing. Across 10 browser benchmark scenarios, results for the path without deadlines stayed within ±5% of 0.9.4.0. Floating button settings and first-run changes applied to the browser edition, and live acceleration remained unavailable on desktop.

- Node tests passed 59 of 60, with the guard-prompt click test skipped by default and no windows displayed. All 17 browser tests passed.
- A local one-click upgrade installed this revision over 0.9.4.0-d1 on client 1.18.0. Real playback acceptance remained pending.

## 0.9.4.0-d1 Automatic thread counts and quiet maintenance tests

2026-09-22. Five shared files matched browser release 0.9.4.0 (`ee87091`) byte for byte. Automatic threads were enabled by default at 8, 12, 16, 24, or 32. Playback stalls and a buffer under six seconds that stopped growing could raise the count. Download signals included first-byte delays and HTTP 412 or 429 responses. Fixed counts were retained for manual mode. Live acceleration was shown as unavailable. Full takeover, browser seek fixes, and audio-track takeover stayed in the browser edition.

- Node tests passed 59 of 60 by default, including 10 shared core, 13 optimization, 10 new automatic-thread, and six transport tests. The guard-prompt click test was skipped. Window monitoring confirmed that the default suite opened no windows. The new silent maintenance option preserved logs and exit codes, while `BTR_TEST_WINDOWS=1` enabled the visible test path.
- All 17 browser tests passed. Simulated playback stalled after the first frame and raised the downloader limit from 8 to 12. Tests also checked startup waiting, manual mode, both settings entry points, and the unavailable live toggle.
- A process-path lookup failure had appeared about once every three to eight runs. The installer and maintenance app now skip exited processes and retry active lookups after 0.3 seconds. Installation and update tests passed 10 consecutive full-suite runs after the fix. Two pre-existing timing tests failed once each in those runs, then passed all 30 standalone runs on each of the old and new code versions.
- A local one-click upgrade from 0.9.3.0-d1 on client 1.18.0 verified the payload hash and new startup entry and guard. The previous guard exited. Real playback acceptance remained pending.

## 0.9.3.0-d1 Downloader optimization

2026-09-21. Five shared files matched browser release 0.9.3.0 byte for byte. Interrupted chunks resumed at the first missing byte. Measured speed determined chunk sizes from 64 KiB to 1 MiB and helped select nodes. Nodes slower than one twelfth of the fastest were set aside until measurements expired after 90 seconds. The desktop adapter rotated preferred nodes for 64–128 KiB requests. A simulation of 24 requests at 96 KiB, three concurrent requests, and four equal-speed nodes took about 3.25 seconds before the change, 7.40 seconds with the shared changes alone, and 2.6 seconds with rotation.

- All 50 Node tests and 16 browser tests passed. Transport tests covered node rotation and recovery, size boundaries and byte accuracy, cancellation, XHR timeouts, and signed URL changes. A browser test downloaded three 2 MiB XHR segments from a node that repeatedly stalled at 70%. It verified correct bytes, progress that never moved backward, and resumption without native retry.
- A local one-click upgrade from 0.9.2.3-d1 on client 1.18.0 verified the payload hash and guard handover, and reopened the client. Real playback acceptance remained pending. Buffer quota handling and preemptive URL refresh in the browser player were outside the desktop changes.

## 0.9.2.3-d1 Custom CDN

2026-09-20. Five shared files matched browser release 0.9.2.3 byte for byte. The desktop settings accepted up to 32 known or manually entered Bilibili video servers. The next segment honored a settings change. An empty custom list used the mainland CDN. When all selected servers failed, the client retried natively, and six consecutive failures paused acceleration in the window. Canceled and invalid requests freed their download slots promptly. The client still handled playback features such as codec choice, looping, and autoplay.

- All 31 Node tests and 15 browser tests passed. Two new browser tests checked validation, the server limit, persistence and cross-window sync, and confirmed that three segments used only the two selected servers. The next segment after switching back returned to mainland CDN.
- A local one-click upgrade from 0.9.1.5-d1 on client 1.18.0 verified the payload hash and guard handover, and reopened the client. The custom CDN controls and real playback remained to be verified in the real client.

## 0.9.1.5-d1 CDN handling and retries

2026-09-19. Five shared files matched browser release 0.9.1.5 byte for byte. Media with only an akamaized.net address could use multiple nodes. Address switches dropped the original port. HTTP 4xx responses could exclude just the address or its pairing with a node. Small segments could retry twice within 25 seconds before returning to the client. Immediate rejection by all nodes added about 1.5 seconds for the two retry delays of 0.5 and one second. Browser preconnection, seek recovery, diagnostics, and autoplay changes stayed in the browser edition.

- All 30 Node tests and 13 browser tests passed, covering native retry, pausing acceleration after six consecutive failures, and excluding a zero-byte node.
- A local one-click upgrade from 0.9.1.4-d1 on client 1.18.0 verified the payload hash and guard handover, and reopened the client. Real playback acceptance remained pending.

## 0.9.1.4-d1 Browser release sync

2026-09-18. Five shared files matched browser release 0.9.1.4 byte for byte. The desktop changes updated the version and documented a suggested range of 8–32 threads, with 8 still the default. The browser fixes for end-of-video buffering, quality switching, statistics, and page settings concerned browser playback.

- All 25 Node tests and the browser regression suite passed. The actual client archive hash remained `0f4323c8…d1f3` throughout automated testing.
- A local one-click upgrade from 0.9.1.2-d2 on client 1.18.0 rebuilt the patched archive from its original backup, verified the startup entry and guard handover, and reopened the client. Real playback acceptance remained pending.

## 0.9.1.2-d2 Client discovery outside the default location

2026-09-17. A report traced a one-click installation failure to a missing uninstall registry `InstallLocation`. Discovery now checks uninstall icon and command paths, a record for the same installation, and interactive input where available.

- Simulated installations used folder names with Chinese characters and spaces. Tests covered quoted paths, invalid input, rejecting unrelated uninstall entries, honoring explicit paths, using the previous installation record, and canceling before acquiring the maintenance lock. Progress and noninteractive runs returned the error without prompting. A real PowerShell window displayed the Chinese prompt correctly.
- Existing install, update, uninstall, guard, and d4 updater compatibility tests passed. The actual client archive hash remained `f6fa403f…e928`. The original record predates installing this revision on the real client. A one-click install to a real non-default location remained unverified.

## 0.9.1.2-d1 Defaults, error notices, and CDN exclusion

2026-09-16. The download core matched browser release 0.9.1.2. Defaults were mainland CDN, eight threads, and error notices off. Two zero-byte failures excluded a node for the current video across audio and video, including different signed URLs. Canceled duplicate requests and transfers that received data did not count. Changing videos reset the exclusions.

- In browser regression, an empty HTTP 503 twice excluded a node. The next three 1 MiB downloads completed without native retry or further requests to that node. The settings migration wrote revision 2, preserved unrelated preferences, and retained later changes. All 21 other maintenance tests passed and the actual client archive stayed unchanged.
- The earlier d5 was observed locally. Its update from d4 stopped logging at closing, but d5 installed and the client reopened. Uninstall then logged all phases through `complete` and `Worker exit 0` and reopened the client. Reinstall restored the startup entry and the guard used about 40 MB.
- This revision had yet to be installed or tried with real playback. Exclusion of a real zero-byte node remained unverified.

## 0.9.1.1-d5 Client compatibility, guard, and maintenance window

2026-09-16. BTR left the verified official update cache untouched after an earlier experiment produced startup error 012. The d4 progress window issue was reproduced with a simulated client using equivalent Windows job flags. The progress process exited when the client closed, while the installer continued and reopened the client. The d5 window survived that sequence. The shared downloader stayed the same and the desktop stopped accelerating after six consecutive failures in a window.

- All 21 Node tests and the browser regression passed. Simulated versions 99.0.0 and 2.0.0 worked with recognizable layouts. Tests covered unsupported layouts, nested entry points, d4 patch repair, preserving the official startup on BTR errors, and exact restoration after a simulated upgrade to 1.19.0. The older d4 install script installed the local d5 package.
- Update and uninstall reached `complete` and `Worker exit 0` and reopened the simulated client. Guard tests covered startup registration ownership, disabled startup, waiting for maintenance, consent and dismissal, unsupported layouts, and exit after removal of the current install record. A valid guard hash was required for the client to start it. The real startup entry and client archive were checked before and after the tests.
- Read-only checks used Electron 22.3.27 to validate the patched 1.18.0 entry in memory. Status still reported d4 in the real client. At the time of this record, d5 installation and an in-client update from d4, a real official update or reinstall triggering the guard, and real playback remained unverified. The later 0.9.1.2-d1 record documents subsequent local d5 maintenance.

## 0.9.1.1-d4 Uninstall progress and recovery

2026-09-16. The red uninstall button in the installed d3 client showed a native confirmation, and cancel restored the button. A simulated d3 uninstall successfully restored the original archive. The confirmed issues were missing progress logs and a busy state that could persist after a successful exit. d4 added a native progress window that required both a completion marker and a successful exit code.

- Packaged d4 files updated, uninstalled, and restarted a simulated client. Checks covered exact byte restoration, preserving backup and test user data, removing the active record, detecting official restart, and verifying phase order. Regression tests covered cancellation, integrity checks, retry, maintenance conflicts, and recovering button state. Browser regression passed for settings, sync, download bytes, cancellation, and fallback.
- The actual archive stayed unchanged during tests. The maintainer's client remained on d3, and remote update and real user uninstall verification were pending.

## 0.9.1.1-d3 Automatic checks and update progress

2026-09-16. In the d1 client, the update button remained disabled with no installer running. A minimal Windows PowerShell test showed the detached process could exit with code 0 without running its command. The d2 download passed SHA-256 verification separately. d3 changed process launch and opened an independent progress window.

- A simulated update verified download, validation, extraction, install, restart, log order, and exit code. Simulated-clock and browser tests covered the default automatic check, one prompt across windows, a 30-minute delay after cancellation, pausing and resuming checks, offline retry, and manual checks. Playback and settings regression passed.
- The local candidate installed successfully and the live settings showed d3 with usable update and uninstall controls. Status returned `current=true`, and the official backup SHA-256 remained unchanged. The real startup check offered the then-published d2, and the prompt was canceled.
- Isolated Windows PowerShell 5.1 tests covered the same-version `force-update.ps1`, including repeated calls, fresh downloads, argument forwarding, and errors. Packaging and restoration checks passed. The online force update, remote d3 upgrade, and real client reinstallation through that script remained unverified.

## 0.9.1.1-d2 Uninstall controls and installation behavior

2026-09-16. Browser and unit tests checked the red uninstall button beside the update button, disabled duplicate actions, real-click and official-window restrictions, confirmation defaulting to cancel, integrity checks, and retry. A simulated client completed installation, repeated installation, offline uninstall, restart, and restoration hash verification under Windows PowerShell 5.1.

- A corrupt original backup stopped uninstall before the client closed and preserved current files, backups, and user data. Install stopped creating shortcuts. Upgrade and uninstall cleanup removed only matching shortcuts and records, including shortcuts recreated by the old d1 updater.
- The button was exercised in isolation. Real-client uninstall and online release verification remained pending.

## 0.9.1.1-d1 Release and update interface

2026-09-16. This revision added desktop version numbering, a GitHub update manifest, and one-click installation. Isolated Windows PowerShell 5.1 tests verified first install, repeat install without layered patches, and byte-for-byte restoration. A mismatched SHA-256 stopped install before closing the client or writing its resources. Tests rejected ZIP paths outside the target, unsupported client versions, and download addresses outside the repository. The shared installer download function fetched the GitHub LICENSE over HTTPS and exercised the size limit.

- Update tests covered exact version equality, different revision or main versions, downgrades, official client windows, real clicks, native confirmation, cancel, script integrity, and duplicate actions. Browser regression checked settings, persistence, window synchronization, update UI, and retry. A 1 MiB multi-threaded download returned the expected bytes, and XHR lifecycle, route-change cancellation, and fetch handling passed.
- The installation used a simulated client and update checks used a controlled manifest. Installation from the published GitHub release remained unverified.

## 0.9.1.1 Base desktop adaptation

2026-09-15. Revision 1 of the desktop adaptation was tested in the real official client 1.18.0. Install, restore, and reinstall preserved the original archive's SHA-256 on restoration. The official update cache retained its original hash and integrity verification. Only a startup prefix was added to the original entry script, with BTR resources added separately. Five shared files matched their browser counterparts. Settings synced between the main client and player, persisted across restart, and worked after changing a video part.

- In `BV1R1e4zKEh1`, a 4K seek from about 17 minutes back to 5 minutes resumed after about seven seconds. Playback reached 3840×2160 and ready state 4. Over roughly the next minute it ran from 370.06 to 430.38 seconds without further timeouts or fallback.
- After rapid changes in a 4K playlist, `BV1BbULBbEZM` with CID 34162544531 played about 20 seconds at 3840×2160 and ready state 4. BTR requests continued without a media error. Rapid part changes in `BV1ps4y1d73V` retained the video ID and changed the CID, with the final part playing at ready state 4 and BTR requests completing without a media error.
- Future client versions, live streaming, and offline downloads were outside this verification. Playback results apply to the videos and network conditions tested.
