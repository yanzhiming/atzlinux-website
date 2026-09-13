---
title: 安装普通内核
description: 铜豌豆默认安装 rt 内核，本文介绍安装普通内核 linux-image-amd64 的方法。
category: 系统与内核
icon: fa-solid fa-gauge-high
order: 150
---

从 10.3.2 版本开始，为提升操作系统的响应速度，默认安装了 linux-image-rt-amd64 内核。
普通内核的安装命令如下：

- 铜豌豆 11 12 版本系列：`apt install linux-image-amd64`

安装完成后，重启机器,在 grub 启动菜单里面选择 **高级选项 Advanced options**，再选择进入普通内核。
如果希望每次启动机器，默认进入普通内核，请修改 `/boot/grub/grub.cfg` 文件。
或者使用图形界面的软件修改，参见使用技巧：[设置开机默认启动操作系统 #grubcfg](/skills/grubcfg)
