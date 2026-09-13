---
title: 小技巧汇集
description: 汇集两个小技巧：用 journalctl 查看某服务当天日志，用 certinfo 查看 CA 证书。
category: 系统与内核
icon: fa-solid fa-circle-info
order: 110
---

- 查看某服务当天的日志：`journalctl -S today -u bluetooth.service`
- 命令行查看 CA 证书信息：安装 certinfo 软件包，`certinfo atzlinux-uefi-ca.crt`
