# BTR Desktop

[简体中文](README.md) · **English** · [Build the portable edition](portable/README.md) · [Verification records](docs/verification.en.md)

BTR helps the official Bilibili Windows client download media. The client still handles playback, subtitles, bullet comments and shortcuts. The [browser edition](https://github.com/MrTangLuyao/Bilibili-thread-ripper) also offers a full playback engine. The desktop editions use compatibility mode and can perform differently.

## Choose an edition

| | Portable | Installed |
| --- | --- | --- |
| Start | Run `BTR.exe`, then use the official shortcut | Run the installer once |
| Client files | Temporary local connection, no changes to the installed files or shortcuts | Backs up and changes client resources and adds a maintenance utility and watcher |
| Settings | Lightning TV in the title bar, current session only | Floating button or client settings, saved between runs |
| Stop | Exit BTR and quit Bilibili completely | Use the installed edition's uninstaller |

Choose one edition at a time. If BTR is already installed, [restore the original client](#restore-the-installed-client) before using the portable edition. This branch includes the portable **source code**. The existing installer and release packages deliver the installed edition.

## Build the portable edition

Use 64-bit Windows, .NET Framework 4.8, PowerShell 7 or later and the official Bilibili Windows client. Download the source from a branch containing [portable/](portable/) and extract it. Open PowerShell 7 in the repository root and run the following command.

```powershell
./portable/build.ps1
```

Double-click `portable\BTR.exe`. The executable contains the resources it needs. You can also copy the [portable folder](portable/README.md) alone and run `./build.ps1` inside it. To run tests first, install Node.js 24, close BTR and run `./portable/build.ps1 -Test` from the repository root. No package installation is needed.

### Start and stop playback acceleration

1. Start BTR. When the window says **等候 B 站開啟** (waiting for Bilibili), you can minimize it to the system tray.
2. Open Bilibili with your usual shortcut. Keep its home window visible. If a local connection is needed, BTR asks the client to exit normally and relaunches it once. Wait for **已接上 B 站首頁** (home connected).
3. Play a video. **影片加速已生效** (acceleration active) and a rising download count confirm that media is flowing through BTR.
4. Open settings using the lightning TV to the right of Search or to the left of the player pin. **−** minimizes BTR to the tray. Double-clicking the executable restores its window. Right-click the tray icon to pause, resume or quit. **×** exits BTR.
5. Quitting Bilibili completely returns BTR to standby. Minimizing Bilibili to its tray keeps the session open.

> [!IMPORTANT]
> The portable edition uses the client's local debugging connection. Other programs on the same machine may be able to access it. Use a trusted computer. Exiting BTR stops acceleration. **Quit the client completely** to close the connection. Bilibili can still update its cache, playback history, exit preferences and software as usual.

### Compare video sources

The default pool has four mainland entries and eight in the overseas group, mostly Hong Kong. BTR selects the connection count automatically. There are 22 built-in options and a 32-entry custom list limit. A candidate may never actually supply a chunk.

Pause an accelerated video and open the lightning TV → **高级设置** (Advanced) → **實測** (Test) → **開始比較** (Compare). Each group runs four times against matching content. Lower times are better. A full comparison uses up to about 32 MiB of useful data plus duplicate and retried transfers. Resuming, seeking or closing the panel cancels the test. BTR does not benchmark in standby.

Click **採用** (Apply) to use a result. To try a wider race with the default pool, use **高级设置 → 网络 → 自定义 → 放寬至 12 站**. The wider race only affects video and falls back to standard selection when connection slots are limited. **恢复默认设置** (Restore defaults) resets all options after confirmation. The [measurements](docs/verification.en.md) show faster completion for some slow downloads but no consistent reduction in time to the first frame after seeking. Standard selection remains the default.

### If the portable edition cannot connect

- BTR leaves an existing session or a launch with extra arguments such as a video link alone. **重新開啟並加速** requests a restart when you are ready to interrupt playback.
- If closing the client always minimizes it to the tray, restore the setting that asks what to do on close. Keep the close button and confirmation dialog visible. BTR selects **退出应用** (Quit) and leaves **不再提示** (Do not ask again) unchecked. It stops retrying if a restart fails.
- If a client update breaks the connection, exit both applications and check regular playback using the official shortcut. Include the edition, client version, launch order and message in a report. Redact personal details first.

## Installed edition

The existing **2026.11.15.1-d1** release was tested with Bilibili **1.20.0**. The following instructions apply to that release. The screenshots show the installed edition.

<img src="docs/images/system-settings.png" alt="Installed BTR settings panel" width="52%"> <img src="docs/images/player-settings.png" alt="Player source and concurrency controls" width="45%">

### Install or repair

Install the official Windows client first. Review [install.ps1](install.ps1) and run it from the installed edition's source folder in PowerShell, or use the [one-command installer](README.md#-安装) to get the published package. If detection fails, enter the client installation folder or drag `哔哩哔哩.exe` into the prompt. For a broken update, use [force-update.ps1](force-update.ps1) as described in the [repair instructions](README.md#强制更新).

### Settings and updates

- The lower-right floating button opens network, thread, diagnostic, update and removal controls. The client’s **设置 → 线程撕裂者** page can restore the button. The player’s gear → **更多播放设置** exposes the network and thread controls. Settings sync across these views.
- Defaults are mainland sources and eight threads. The custom list accepts up to 32 Bilibili video hosts. An empty list uses mainland sources. Changes apply to the next segment. A host that returns no data twice can be suspended for that video. A refused address can be isolated without excluding the entire host. The client retries failed downloads.
- Open **BTR 统计信息** from the player’s context menu or **运行状态** in the panel to see transfer rates, buffer status, threads and sources. **高级设置 → 功能 → 调试 → 复制诊断信息** copies a report. Review it before sharing.
- Update checks read [latest.json](latest.json). A different full version, including a rollback, can prompt an update. The client reopens after confirmation and a successful install. A routine client cache update normally leaves BTR in place. If a full reinstall replaces BTR, the per-user **BTR Desktop** startup watcher can offer to restore it. You can disable the watcher in Task Manager.

### Restore the installed client

Select **卸载 BTR** in the client settings or update panel and confirm. The uninstaller checks the backup, closes the client, restores resources and reopens it. Account data, cache and user preferences are preserved. Removal works offline.

If settings are inaccessible, quit the client completely and run `.\BTR_Desktop.exe remove` in the installation directory recorded in `%LOCALAPPDATA%\BTR_Desktop\current.json`. Logs are under `%LOCALAPPDATA%\BTR_Desktop\logs`. Removal clears the registration and startup watcher, retaining backups and local packages.

## Development and contributions

Portable builds are independent of the installed release pipeline. For an installed release, update `desktop.json` and `package.json`, run `npm run release`, and include the source, `dist`, `packages` and `latest.json` together. See the [edition comparison](difference.en.md), [update contract](docs/update-interface.en.md) and [verification history](docs/verification.en.md).

Issues and pull requests are welcome. Submit shared download-engine improvements to the [browser repository](https://github.com/MrTangLuyao/Bilibili-thread-ripper) first so the installed desktop edition can sync them. The maintainer is looking for help and replies may take time. See the [maintainer's contact note](README.md#开源协议).

Distributed under the [MIT license](LICENSE). Keep the copyright and license notice with copies.
