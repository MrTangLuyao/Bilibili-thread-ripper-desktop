<div align="center">

<img src="https://raw.githubusercontent.com/MrTangLuyao/Bilibili-thread-ripper/main/icons/icon-128.png" width="112" alt="线程撕裂者图标">

# BTR Desktop

**简体中文** · [English](README.en.md) · [便携版快速上手](#便携版快速上手)

**Bilibili 线程撕裂者的桌面版，适用于官方哔哩哔哩 Windows 客户端**

安装版当前版本 **2026.11.15.1-d1**，已在官方客户端 **1.20.0** 实测

[![平台](https://img.shields.io/badge/%E5%B9%B3%E5%8F%B0-Windows-0078d4?style=flat-square)](#-安装) [![网页版](https://img.shields.io/badge/%E7%BD%91%E9%A1%B5%E7%89%88-%E6%B2%B9%E7%8C%B4%E8%84%9A%E6%9C%AC-fb7299?style=flat-square)](https://github.com/MrTangLuyao/Bilibili-thread-ripper) [![Stars](https://img.shields.io/github/stars/MrTangLuyao/Bilibili-thread-ripper-desktop?style=flat-square&color=f5b301)](https://github.com/MrTangLuyao/Bilibili-thread-ripper-desktop/stargazers) [![许可证](https://img.shields.io/github/license/MrTangLuyao/Bilibili-thread-ripper-desktop?label=%E8%AE%B8%E5%8F%AF%E8%AF%81&style=flat-square&color=3b82f6)](LICENSE)

[**安装**](#-安装) · [强制更新](#强制更新) · [设置](#设置) · [还原](#还原) · [和网页版的区别](difference.md) · [网页版](https://github.com/MrTangLuyao/Bilibili-thread-ripper)

<img src="docs/images/system-settings.png" alt="BTR 桌面版设置面板" width="52%"> <img src="docs/images/player-settings.png" alt="播放器中的 BTR CDN 和并发线程设置" width="45%">

</div>

> [!NOTE]
> 桌面版使用网页版的“兼容模式”，也只支持这一种：只接管视频下载，播放仍由客户端自己负责，所以效果可能不如网页版，但相比原生依旧提升明显。更多差异请参考 [difference.md](difference.md)。

> [!IMPORTANT]
> 再次重申：BTR 桌面版的稳定性、速度不如网页版。如果想获得 BTR 的最佳效果，请移步[原版 BTR](https://github.com/MrTangLuyao/Bilibili-thread-ripper)。

## 选择使用方式

| | 便携版 BTR.exe | 安装版 BTR Desktop |
| --- | --- | --- |
| 适合 | 只在这一次打开客户端时加速 | 希望以后每次启动都自动接入 |
| 开始 | 从本分支源码构建，先开 BTR，再点官方快捷方式 | 运行下方安装脚本 |
| 对客户端的影响 | 使用临时的本机连接，保留官方程序文件和快捷方式 | 备份并修改客户端资源，安装维护和监视程序 |
| 设置入口 | 首页搜索框右侧、播放器图钉左侧的闪电电视 | 右下角悬浮球或客户端设置 |
| 恢复 | 退出 BTR 和客户端 | 使用安装版的卸载命令 |

两种方式请择一使用。若已安装旧版 BTR，请先按[还原步骤](#还原)恢复原版客户端。上方截图、版本号、下方一键安装和更新命令都属于**安装版**。本分支提供便携版源码，现有发布包里没有便携版。

## 便携版快速上手

### 生成程序

需要 64 位 Windows、.NET Framework 4.8、PowerShell 7 或更高版本和官方哔哩哔哩 Windows 客户端。可下载本分支的完整源码并解压，也可只取 [portable](portable/) 目录，按其中的说明单独构建。在解压后的仓库根目录打开 PowerShell 7，运行以下命令，无需安装其他软件包。

```powershell
./portable/build.ps1
```

构建完成后，双击 `portable\BTR.exe`。日常使用只需要这一个文件。要先运行测试，请装好 Node.js 24，关闭 BTR 后运行 `./portable/build.ps1 -Test`。

### 播放与退出

1. 先启动 BTR，看到「等候 B 站開啟」后，可以按 **−** 缩到系统托盘。
2. 点击原来的哔哩哔哩快捷方式，保持首页可见。需要建立临时连接时，BTR 会请求客户端正常退出并重新打开一次。请等到「已接上 B 站首頁」再点视频。
3. 打开视频，确认 BTR 显示「影片加速已生效」且下载量增加。首页已连接只表示可以开始播放。客户端继续负责画面、声音、字幕和弹幕。
4. 点击右上角的闪电电视打开设置。双击 BTR.exe 也可以找回主窗口。右击托盘图标可暂停、恢复或退出。按 BTR 窗口的 **×** 会退出 BTR。
5. 完全退出客户端后，BTR 回到待机。只把客户端缩到托盘，当前连接仍然保留。设置仅在本次使用期间有效。

> [!IMPORTANT]
> 便携版使用客户端的本机调试连接。其他本机进程也可能访问此连接，请在可信的电脑上使用。退出 BTR 会停止加速，**完全退出客户端**才会关闭该连接。BTR 不改写官方文件，客户端自己的缓存、播放历史、退出选项和自动更新仍会照常工作。

### 选站与测速

- 默认使用 12 个已实测的候选来源，大陆组 4 个，海外组 8 个，自动分配连接。内置共 22 个可选来源，手动列表上限为 32 个。候选数量和实际供片数量可能不同。
- 在视频窗口暂停已加速的视频，点闪电电视 →「高级设置」→「實測」→「開始比較」。同一段视频会比较精选四站、标准十二站、放宽十二站和全选二十二站。每组四次，耗时越短越好。每次完整测试最多约 32 MiB，重复请求和重试另计。恢复播放、跳转或关闭面板会停止测试。待机时不测速。
- 点「採用」才会更改设置。默认名单下可在「高级设置」→「网络」→「自定义」切换「放寬至 12 站」。放宽只影响视频选站，连接名额不足时沿用标准设置。点击「恢复默认设置」并确认会重置所有选项。
- [实测结果](docs/verification.md)显示，放宽能缩短部分较慢的下载，但六处 8K 跳转没有稳定加快。因此默认保留标准设置。不同地区和时段的结果会变化。

### 没有接上时

- 客户端已在运行或通过视频链接启动时，BTR 会保留当前窗口。准备好中断播放后，再按「重新開啟並加速」。
- 如果关闭客户端时总是缩到托盘，请先恢复关闭时询问，保持右上角和退出对话框可见。BTR 会选「退出应用」，不会勾选「不再提示」。失败后会停止自动重开，避免循环。
- 如果官方更新后无法连接，先退出两者，使用原快捷方式确认官方播放正常。报告问题时写明版本、启动顺序和窗口提示，截图请遮住账号信息。

[两种桌面版的区别](difference.md) · [便携版的更新与退出](docs/update-interface.md) · [测试方法与数据](docs/verification.md)

---

## 安装版能做什么

- **原生客户端不变**：播放器、字幕、弹幕和快捷键都保留，BTR 只接管视频下载
- **一行命令安装**：在 PowerShell 里运行一行命令，自动找到客户端
- **客户端里自动更新**：发现新版本会提示，确认后安装并重新打开客户端
- **不怕官方覆盖安装**：官方安装包覆盖了 BTR 时，后台监视程序会问你要不要重新接入
- **出问题自动退回**：坏节点自动停用；某一段加速失败就交回客户端自己重新下载，不会卡住视频
- **随时一键还原**：设置里点卸载就能恢复官方客户端，不动账号和数据

## 📦 安装

桌面版只支持 Windows。不会有 macOS 版：维护和安装都太困难。Mac 用户请使用 [网页版](https://github.com/MrTangLuyao/Bilibili-thread-ripper)。

1. 先安装好官方哔哩哔哩 Windows 客户端。
2. 右键左下角的 Windows 徽标，选择 **终端**（Windows 11）或 **PowerShell**（更早的 Windows，或者没有终端的版本）。普通权限和管理员身份运行都可以。
3. 运行下面这行命令：

   ```powershell
   irm https://raw.githubusercontent.com/MrTangLuyao/Bilibili-thread-ripper-desktop/main/install.ps1 | iex
   ```

这会执行这个仓库中的安装脚本，脚本内容可以直接查看 [install.ps1](install.ps1)。

> [!TIP]
> 哔哩哔哩没装在默认位置（`C:\Program Files\bilibili`）也没关系：脚本找不到时会让你输入安装文件夹，把 `哔哩哔哩.exe` 拖进窗口再按回车就行。

## 强制更新

如遇到更新异常，使用这个脚本更新。打开 PowerShell，复制这一行运行：

```powershell
irm https://raw.githubusercontent.com/MrTangLuyao/Bilibili-thread-ripper-desktop/main/force-update.ps1 | iex
```

> [!IMPORTANT]
> 部分旧版本会遇到更新问题，请务必使用这个脚本来强制更新。

## 设置

有三个入口，设置互相同步：

| 入口 | 可以调整 |
| --- | --- |
| 窗口右下角的 **BTR 悬浮球**（页首左图） | 和网页版一样的设置面板：CDN、线程数、复制诊断信息、悬浮球开关、更新和卸载 |
| 客户端 **设置 → 线程撕裂者** | BTR 悬浮窗开关、打开 BTR 设置、更新和卸载。关掉悬浮窗后从这里打开 |
| 播放器 **齿轮 → 更多播放设置**（页首右图） | CDN 和线程数 |

在播放窗口里右键选 **BTR 统计信息**，或者点设置面板里的 **运行状态**，会打开 BTR 自己的统计面板：下载速度、缓冲、线程和各节点的速度。

| 设置 | 默认 | 说明 |
| --- | --- | --- |
| CDN 模式 | 大陆 CDN | 也可以选海外或自定义 |
| 线程数 | 8 | 一般推荐 8 到 32，不够流畅再往上加 |

从旧版升级到 0.9.1.2 时，这两项会统一改成新的默认值一次，之后按你的设置保存。

遇到问题时，在设置面板的 **高级设置 → 功能 → 调试** 里点 **复制诊断信息**，把复制下来的内容贴到 issue 里。

**自定义 CDN**：除了大陆、海外，还可以选“自定义”：在悬浮球的设置面板（高级设置）里勾选已知的服务器，也可以手动添加服务器地址（只接受 B 站自己的视频服务器，最多 32 个）。选了自定义后，BTR 只从你选的服务器下载；一个都没选时按大陆 CDN 下载。播放器菜单里可以切到自定义，服务器列表在设置面板里增减。切换 CDN 或增减服务器不用重新打开视频，从下一段下载开始生效。你选的服务器都下载失败时，和平时一样交回客户端自己下载，不会卡住视频。

**坏节点自动停用**：同一个视频里，某个 CDN 节点两次一点数据都没给，BTR 就停用这个节点，这个视频接下来不再用它，换视频后恢复。所有节点都被停用时，仍会继续尝试，避免整个视频放不了。如果是 B 站给的某个下载地址一直被服务器拒绝，只停用这个地址，不连累节点；只拿到 akamaized.net 地址的账号也能用多个节点下载。

## 更新

自动和手动检查都读取本仓库的 [latest.json](latest.json)。只要完整版本号和仓库不同，就会提示更新。确认后安装，成功后重新打开客户端，不创建 BTR 快捷方式。也可以直接再执行上面的安装命令。

更新不要求保留旧配置格式，但不会清空你的 Bilibili 账号和官方客户端数据。

### 官方客户端更新以后

官方客户端平时的自动更新只替换 `%APPDATA%\bilibili` 里的缓存，不会动 BTR，BTR 也不再检查客户端版本号。

如果重新下载官方安装包覆盖安装，BTR 会被覆盖。这时后台的 BTR 监视程序会弹窗问你要不要重新接入，确认后关闭客户端、写入 BTR（需要一次管理员授权）再重新打开；也可以直接再运行上面的安装命令。

监视程序在当前用户的开机启动项里叫“BTR Desktop”，不常驻窗口，不需要时可以在任务管理器的“启动应用”里关掉。如果新客户端的程序结构 BTR 认不出来，就保持官方客户端不变，不强行注入；播放时加速连续失败，也会自动改回客户端自己的下载。

## 还原

在客户端“设置 → 线程撕裂者”或设置面板“更新”一栏里点 **卸载 BTR**，再确认即可。独立卸载窗口会先检查备份，随后关闭客户端、恢复官方资源并重新打开，不删除账号、缓存和个人设置。卸载不需要连接 GitHub，对应的 BTR 桌面快捷方式和开机启动的监视程序也会移除。遇到失败可以点击“查看卸载日志”，日志保存在 `%LOCALAPPDATA%\BTR_Desktop\logs`。

**进不了设置时**：完全退出客户端后，在安装文件夹运行 `BTR_Desktop.exe remove`。安装文件夹位置记录在 `%LOCALAPPDATA%\BTR_Desktop\current.json`，还原后这条记录和监视程序的启动项会一起清掉。原始备份和本地安装包会保留，不删除仓库代码。

## 开发和发版

便携版请用 `./portable/build.ps1 -Test`，不需要生成安装包或改动 `latest.json`。下列步骤只适用于安装版。

下载器仍复用浏览器版代码，桌面差异放在 `src`。

修改 `desktop.json` 和 `package.json` 的版本信息，然后运行 `npm run release`。把源码、`dist`、`packages` 和 `latest.json` 一起 commit、push 就行，不需要手工上传 GitHub Release。

[和网页版的区别](difference.md) · [更新文件说明](docs/update-interface.md) · [验证记录](docs/verification.md)

## 参与贡献

欢迎提 issue 和 PR。下载内核和网页版共用，改进下载内核的代码请提到 [网页版仓库](https://github.com/MrTangLuyao/Bilibili-thread-ripper)，桌面版会原样同步过来。

<a href="https://github.com/MrTangLuyao/Bilibili-thread-ripper-desktop/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=MrTangLuyao/Bilibili-thread-ripper-desktop" alt="贡献者">
</a>

## 开源协议

项目采用 [MIT 开源协议](LICENSE)。你可以使用、复制、修改和分发，也可以用于商业项目，但必须保留原始版权声明和许可证文本。

本人最近比较忙，并且经常回国，所以收到反馈修复可能需要一段时间。同时我想为本项目找一个维护者，如果你感兴趣，可以跟我联系：louieluyaotang@gmail.com
