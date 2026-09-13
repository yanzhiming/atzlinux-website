---
title: 将铜豌豆系统安装到 U 盘，移动硬盘
description: 从 10.9.2 版本 iso 开始，支持把铜豌豆系统安装到 U 盘或移动硬盘，含 grub 异常处理。
category: 系统与内核
icon: fa-solid fa-hard-drive
order: 220
---

从 10.9.2 版本 iso 开始，支持此项功能。

::: danger
警告：此功能尚处于测试阶段，极易出现机器无法启动等异常，新手慎重使用！
:::

- 电脑有两个 USB 接口

  一个插铜豌豆安装盘，一个插目标 U 盘。

- 电脑只有一个 USB 接口

  首先需要该电脑安装好一个 Linux 系统。

  插入 U 盘后，先按 上述[免 U 盘安装铜豌豆系统](/skills/hd-install)的步骤进行

在磁盘分区的步骤，请使用安装到整个磁盘的方式。
如插入的 U 盘设备名称是 sdb，就选择在整个 sdb 硬盘上安装。
后续步骤跟铜豌豆正常安装一样。

注：

- 在使用 EFI 启动的电脑上安装，安装完成后，机器原有硬盘上的系统引导条目，grub 菜单等不受影响；
- 但在 BIOS 方式启动的电脑上，在安装完成后，电脑原有的 grub 引导会被改写，移动 U 盘拔掉后，原有电脑启动时，会报 grub 分区错误，无法启动。

**BIOS grub 异常处理步骤：**

- 插入原有 U 盘，重启机器进入原有系统：用 root 运行 dpkg-reconfigure grub-pc 命令，在 sda 上重新安装 grub。
- 插入原有 U 盘，重启机器进入 U 盘系统：用 root 运行 dpkg-reconfigure grub-pc 命令，在 sdb 上重新安装 grub。
