# BTR Desktop · 便携版 / Portable edition

[简体中文说明](../README.md) · [English guide](../README.en.md) · [MIT](LICENSE)

## 简体中文

此目录可独立构建。保留 `src`、`shared`、`test`、`build.ps1` 和 `LICENSE`。需要 64 位 Windows、.NET Framework 4.8 和 PowerShell 7 或更高版本。测试另需 Node.js 24。请在此目录运行以下两条命令中的一条。

```powershell
./build.ps1
./build.ps1 -Test
```

第一条直接生成 `BTR.exe`。第二条先运行测试，通过后生成同一程序。无需安装依赖包，重新构建前请关闭 BTR。

1. 使用未安装其他 BTR 版本的官方哔哩哔哩 Windows 客户端。先启动 `BTR.exe`，再点原来的客户端快捷方式。
2. 客户端可能正常退出并重新打开一次。等到「已接上 B 站首頁」后播放视频。「影片加速已生效」和增加的下载量表示视频正在通过 BTR 下载。
3. 点击首页搜索框右侧或播放器图钉左侧的闪电电视打开设置。暂停视频后可进入「高级设置」→「實測」自行比较。设置只保留到本次使用结束。
4. 按 **−** 缩到系统托盘，按 **×** 退出 BTR。临时调试连接仅在本机使用，其他本机程序也可能访问。请在可信的电脑上使用，并完全退出客户端以关闭连接。

## English

This folder builds independently. Keep `src`, `shared`, `test`, `build.ps1` and `LICENSE` together. Use 64-bit Windows with .NET Framework 4.8 and PowerShell 7 or later. Node.js 24 is only needed for the tests.

From this directory, run `./build.ps1` to produce `BTR.exe`, or `./build.ps1 -Test` to run the checks before building. No package installation is required. Close BTR before rebuilding.

1. Start with the official Bilibili Windows client and no other BTR installation. Run `BTR.exe` first, then use your usual Bilibili shortcut.
2. The client may exit normally and relaunch once. Wait for “已接上 B 站首頁” (home connected), then play a video. “影片加速已生效” and a rising byte count confirm that BTR is downloading media.
3. Open the lightning TV beside Search or to the left of the player pin. Pause playback and choose **高级设置 → 實測** to compare sources. Settings last for this session.
4. **−** minimizes BTR to the tray. **×** exits BTR. Other local programs may reach the temporary debugging connection. Use a trusted machine and quit Bilibili completely to close that connection.
