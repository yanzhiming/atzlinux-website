---
title: 向 Linux 硬件网站上报机器硬件信息
description: 用 root 运行 hw-probe -all -upload 上报机器硬件信息，可查看硬件驱动且不泄露隐私。
category: 系统与内核
icon: fa-solid fa-microchip
order: 190
---

机器需要连上网络，用 root 账号在终端运行

```bash
hw-probe -all -upload
```

命令执行完成后，会在终端返回一个类似如下地址：

<https://linux-hardware.org/?probe=89ef61c3ee>

点击链接即可访问查看机器硬件驱动信息。

提示：该命令不会导致个人信息泄露，在上报时，已经去掉了机器各类 SN 号，MAC 地址等和硬件绑定的唯一标志。
