---
title: 软件源配置与安装软件
description: 铜豌豆软件源的添加与使用：Debian 11、12 版本安装铜豌豆软件源、安装铜豌豆应用商店，以及用 apt 或图形界面安装软件包。
group: 软件
order: 20
icon: fa-solid fa-box-open
---

## 支持的版本与 CPU 架构

铜豌豆 11 版本（旧版本）：
CPU 架构 >>>
[amd64 x86_64](/software) / [arm64 aarch64](/software)

铜豌豆 12 版本（当前版本）：
CPU 架构 >>>
[amd64 x86_64](/software)

## 第一步：添加铜豌豆软件源

在第一次使用 铜豌豆 Linux 软件源前，需要先进行添加铜豌豆软件源操作。
[操作系统 ISO 安装](/)和[一键脚本安装](/yjaz)的用户，软件源已经添加，无需再执行此步骤。

### 铜豌豆 11 版本 #add-apt-source-v11

有如下几种方法都可以添加铜豌豆软件源(11 版本)：

#### root 命令行添加（推荐方式，11 版本）#cmd

请用 root 账号在命令行执行如下命令：

```bash
apt -y install wget
wget -t 3 -w 3 -c -O atzlinux-v11-archive-keyring_lastest_all.deb https://www.atzlinux.com/atzlinux/pool/main/a/atzlinux-archive-keyring/atzlinux-v11-archive-keyring_lastest_all.deb
apt -y install ./atzlinux-v11-archive-keyring_lastest_all.deb
apt update
```

#### 下载安装添加 #deb

部分系统，支持直接双击 deb 软件包安装，这类系统可以直接下载软件包并安装。

铜豌豆软件源安装包的下载地址为：

<https://www.atzlinux.com/atzlinux/pool/main/a/atzlinux-archive-keyring/atzlinux-v11-archive-keyring_lastest_all.deb>

### 铜豌豆 12 版本 #add-apt-source-v12

有如下几种方法都可以添加铜豌豆软件源( 12 版本)：

#### root 命令行添加（推荐方式，12 版本）#cmd-v12

请用 root 账号在命令行执行如下命令：

```bash
apt -y install wget
wget -t 3 -w 3 -c -O atzlinux-v12-archive-keyring_lastest_all.deb https://www.atzlinux.com/atzlinux/pool/main/a/atzlinux-archive-keyring/atzlinux-v12-archive-keyring_lastest_all.deb
apt -y install ./atzlinux-v12-archive-keyring_lastest_all.deb
apt update
```

#### 下载安装添加 #debv12

部分系统，支持直接双击 deb 软件包安装，或者在右键菜单中安装，这类系统可以直接下载软件包并安装。

铜豌豆软件源安装包的下载地址为：

<https://www.atzlinux.com/atzlinux/pool/main/a/atzlinux-archive-keyring/atzlinux-v12-archive-keyring_lastest_all.deb>

接下来在命令行终端用 root 账号执行：

```bash
apt update
```

更新铜豌豆软件源索引。

添加软件源的步骤，只需要在第一次安装软件包之前进行一次，后续无需再执行。

在完成上面的软件源添加操作后，就可以在操作系统上的任一软件包管理程序里面安装铜豌豆软件源的软件，apt 命令行或图像界面的软件包管理程序都可以。

## 第二步：安装铜豌豆应用商店

铜豌豆软件源里面的软件包，还可以用专门的 铜豌豆应用商店 来安装。

### 铜豌豆 11 版本 #add-store

可以先用 root 在命令行安装 铜豌豆应用商店 第 11 版本：

```bash
apt install atzlinux-store-a11
```

### 铜豌豆 12 版本 #add-store-v12

可以先用 root 在命令行安装 铜豌豆应用商店 第 12 版本：

```bash
apt install atzlinux-store-v12
```

## 第三步：安装软件包

铜豌豆软件源使用 Debian 标准方式搭建，所有软件包，均可使用支持 Debian 的软件包管理程序或命令来安装和删除。

- **图形界面**

  除可以在“铜豌豆应用商店”安装软件包外，任一图像界面的软件包管理器，如：新立得 synaptic、KDE 桌面环境下的 Apper 等，均支持铜豌豆软件包安装。可以在搜索栏通过“软件包名称”来搜索软件包。

- **命令行**

  在终端命令行用 root 账号执行如下命令即可安装软件包：

  ```bash
  apt-get -y install 软件包名称
  ```

  该命令会自动安装好该软件包依赖的各个软件包。
