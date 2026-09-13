---
title: 如何安装 vmware？
description: vmware 虚拟机在 Linux 上安装时需要进行编译，请先用 root 安装 build-essential 等编译相关软件包，再执行 vmware 的安装程序。
category: 系统使用
icon: fa-solid fa-sliders
order: 140
---

vmware 虚拟机在 Linux 上安装时，需要进行编译，铜豌豆系统在安装 vmware 前，请先用 root 在命令执行下面的命令安装编译相关软件包：

```bash
apt-get -y install build-essential
```

安装完成后，再执行 vmware 的安装程序。

参见：Debian wiki 文档 <https://wiki.debian.org/VMware>
