---
title: 如何安装博通（Broadcom）无线网卡驱动？
description: 博通无线网卡驱动 broadcom-sta-dkms 已集成在 iso 文件中，本文分机器能否联网两种情况，介绍离线与在线安装该驱动的方法。
category: 安装与版本
icon: fa-solid fa-compact-disc
order: 60
---

### 对于机器上没有其它网卡，无法联网的情况

博通无线网卡驱动软件包 broadcom-sta-dkms 目前已经集成到铜豌豆 iso 文件里面。

路径为：./pool/non-free/b/broadcom-sta/

将安装 U 盘插入 USB 口，让 U 盘自动挂载，在命令行进入挂载目录，用 root 账号安装博通无线网卡驱动 broadcom-sta-dkms 软件包。

注：铜豌豆 12.12.1 版本及之前的版本，iso 文件里面该软件包比较旧，和内核版本不兼容。
请使用下面的联网方式安装，或者用其它安装好铜豌豆 Linux 系统的机器，从铜豌豆软件源下载最新版本的该软件包后，拷贝到其它 U 盘，再插入 U 盘安装。

```bash
apt download broadcom-sta-dkms
```

会在当前目录下载一个 broadcom-sta-dkms_6.30.223.271-29_amd64.deb 软件包。

### 对机器上还有其它网卡，可以连接网络的机器

铜豌豆软件源有博通无线网卡驱动软件包 broadcom-sta-dkms 最新版本，在[添加铜豌豆软件源](/software#add-apt-source-v12)后，可以直接用 root 账号运行命令安装：

```bash
apt install linux-headers-rt-amd64
apt install broadcom-sta-dkms
```

安装完成后，需要重启机器生效。

相关参考资料：<https://wiki.debian.org/wl>
