---
title: 一键安装脚本（11 版本）
noindex: true    # 由 /yjaz 页面的 Tab 承载，不单独成页
description: 在 Debian 11（Bullseye）及 Debian 系发行版上，用铜豌豆一键安装脚本一次性装好 QQ、微信、WPS、中文字体等常用中文软件。
group: 入门
order: 20
yjazVersion: "11"
debianBase: Debian 11.x（Bullseye）
architectures: ["amd64（x86_64，Intel / AMD 64 位）", "arm64（aarch64，ARMv8 64 位）"]
scriptName: install-all-single-script-v11.sh
appStore: 铜豌豆应用商店 (第 11 版本)
uninstallUrl: https://gitee.com/atzlinux/debian-cn/blob/deb11/uninstall-all-apt-v11.sh
section: yjaz
---

已经在用 [Debian](https://www.debian.org) 或 Debian 系发行版？用下面这条脚本，一次性装好常用中文软件，不用逐个去找安装包。

::: list
- QQ
- 微信
- 百度网盘
- 搜狗输入法
- 网易云音乐
- 有道词典网页版
- WPS
- 中文字体
- 铜豌豆应用商店 (第 11 版本)
:::

::: note 仍在用 11 版本
Debian 11（Bullseye）已进入 LTS 维护阶段，新装机建议改用 [12 版本](#v12)。
:::

## 安装步骤 #most

1. **升级现有系统**

   先按现有系统的方式把所有软件包升级到最新并重启机器，避免版本冲突。

2. **下载脚本**

   ```bash
   wget -t 3 -w 3 https://www.atzlinux.com/atzlinux/download/install-all-single-script-v11.sh
   ```

   也可以[直接点击下载脚本](https://www.atzlinux.com/atzlinux/download/install-all-single-script-v11.sh)。

3. **切换到 root 执行**

   ```bash
   sudo -i
   source install-all-single-script-v11.sh
   ```

   如果提示权限不足，改用下面这条：

   ```bash
   chmod +x install-all-single-script-v11.sh;./install-all-single-script-v11.sh
   ```

4. **重新登录**

   安装完成后退出图形界面重新登录，让所有安装生效。

::: warning 安装前请留意
- 安装过程需要联网下载 **700 多 M** 数据，建议使用有线网络，耗时取决于网速。
- 已装过其中某个软件时会自动升级到最新版，不会重复安装；中途断网可以重新执行脚本恢复安装，对系统无影响。
:::

## 安装完成后

<details class="md-details">
<summary>查看软件截屏</summary>

各软件装好后在同一屏幕显示的效果：

![一键安装 11 版本软件截屏](/images/cdn.atzlinux.com/atzlinux/img/yjaz-v11-jieping.png)

</details>

日常会用到这几件事：

- **更新所有软件包**：先 `apt update`，再 `apt upgrade`
- **卸载**：单个软件可以单独卸载；需要全部卸载时，[下载卸载脚本](https://gitee.com/atzlinux/debian-cn/blob/deb11/uninstall-all-apt-v11.sh) 执行即可
- **装更多软件**：打开「铜豌豆应用商店」从铜豌豆软件源挑选，或浏览[铜豌豆软件源中文软件完整列表](/software)

::: note 适用范围
本脚本在 Debian 11.x（Bullseye）系列测试通过；其它 Debian 系发行版可能有差异，遇到问题欢迎[联系反馈](/contact)。
:::

## 其它一键安装脚本

除上面的常用中文软件外，还额外提供星际译王和 Steam 两个脚本，按需使用即可。

<details class="md-details">
<summary>星际译王组合套件（词典，约占 3.1G 磁盘空间）</summary>

一次性装好星际译王，以及铜豌豆自制的词典数据包与真人发音包，查词时可自动朗读。

```bash
wget -t 3 -w 3 https://www.atzlinux.com/atzlinux/download/install-stardict-all-v11.sh
source install-stardict-all-v11.sh
```

安装约需下载 300M 数据、另外耗时约 10 分钟；装好后在「所有应用程序 -- 办公」菜单中启动。

包含的软件包：

| 软件包 | 说明 |
| --- | --- |
| `stardict-dic-data-atzlinux` | 常用中英文词典数据 |
| `stardict-wyabdcrealpeopletts-atzlinux` | WyabdcRealPeopleTTS 声音文件 |
| `stardict-otdrealpeopletts-atzlinux` | OtdRealPeopleTTS，约 16000 个英文单词与短语发音 |

::: warning 磁盘空间
该套件在 `/usr/share` 下约占用 **3.1G**，安装前请确认磁盘空间足够。
:::

</details>

<details class="md-details">
<summary>Steam 游戏平台</summary>

```bash
wget -t 3 -w 3 https://www.atzlinux.com/atzlinux/download/install-steam-v11.sh
source install-steam-v11.sh
```

装好后在「所有应用程序 -- 游戏」菜单中启动。首次启动较慢，需要下载运行库，并会提示输入当前用户密码。

::: note 小提示
- 界面语言：在 `View -- Setting -- Interface` 选择 Simplified Chinese，程序会自动重启。
- 需要 Steam 账号，没有的话先到 <https://store.steampowered.com/join/> 注册（需邮箱接收验证码）。
:::

</details>
