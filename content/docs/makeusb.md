---
title: 制作安装 U 盘
description: 把铜豌豆 Linux 的 iso 文件写入 U 盘制作安装盘：推荐 Rufus、balenaEtcher、Ventoy 等图形化启动盘工具，也可用 dd 命令或 mintstick、Raspberry Pi Imager。
group: 入门
order: 20
icon: fa-solid fa-usb
---

## 制作安装 U 盘 #makeusb

可以使用 U 盘、SSD 盘（连 USB 转接线）、刻录 DVD 等方式制作 iso 文件安装盘进行安装。

::: danger 数据备份
请确保安装盘上的原有数据为空，已经备份并且不需要使用！制作安装盘，会重新分区和格式化，原有数据会被彻底破坏。
:::

::: tip 推荐：直接用现成的启动盘制作工具
不熟悉命令行的用户，推荐下载使用图形化启动盘制作工具 —— 选镜像、选 U 盘、点写入，三步完成，
不需要记命令，也不会选错盘符。

**[启动盘制作工具推荐与下载 →](https://getdesk.top/tools)**

那里汇总了 Rufus、balenaEtcher、Ventoy、Fedora Media Writer、UNetbootin 等常用工具，
并给出了各自适用的场景（Windows 首选 Rufus、一个 U 盘装多个系统选 Ventoy、跨平台小白选 balenaEtcher）。
:::

在任一 Linux 系统下，可以使用如下命令制作安装 U 盘：（假设 U 盘为 /dev/sdb，U 盘的设备名可以在 U 盘插入后，用 root 用户在命令行执行 dmesg 命令，看最后输出的几行中，就有 sd 字符串开头的 U 盘设备名）

在命令行下，先 cd 进入下载的 iso 文件所在目录，再用 root 账号执行：

```bash
dd if=atzlinux-12.14.1-amd64-DVD-1.iso of=/dev/sdb bs=8M status=progress;sync
```

注：
请把 if 后面的 iso 文件名，替换为下载的 iso 文件名。请把 of 后面的 U 盘设备名，替换为实际 U 盘名称。

在 Linux 下，还可以使用图形化的工具 [mintstick](https://github.com/linuxmint/mintstick/)、树莓派 Raspberry Pi Imager [rpi-imager](https://www.raspberrypi.com/software/) 制作。
这两个软件，都可以通过 铜豌豆 Linux 软件源 安装。
会安装在 程序 附件 子菜单下，名字分别为 USB 镜像写入工具、Imager。

其它操作系统可以用各类光盘镜像制作软件制作。
如：UltraISO 软碟通（[下载](http://cn.ultraiso.net/xiazai.html)、[制作 u 盘启动盘教程](https://jingyan.baidu.com/article/19020a0a7dabaa529d28428b.html)）、[Win32DiskImager](https://www.onlinedown.net/soft/110173.htm)、[ventoy](https://www.ventoy.net/cn/index.html)(1.0.21 以上版本）

*注意：*数据从电脑内存完全同步到 U 盘，需要一定时间。为保证 iso 文件完整写入 U 盘，**请不要着急拔出 U 盘**。
在看到 U 盘子制作完成的提示后，请使用操作系统的“卸载卷”、弹出 U 盘功能，保证 U 盘完全同步数据。
部分有读写指示灯的 U 盘，请确认指示灯熄灭。

*注：*

**虚拟机**无须制作安装 U 盘，可以将 iso 文件，直接**挂载为光驱**启动安装。
