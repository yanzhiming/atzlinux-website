---
title: 软件包是如何来的？如何保证不被篡改？
description: 铜豌豆自制软件包的源代码主要放在码云和 Debian salsa 仓库，其余软件包从各自官网、源代码仓库下载，apt 自带校验和可用于确认是否被篡改。
category: 项目与版权
icon: fa-regular fa-copyright
order: 210
---

铜豌豆自己制作的包，大部分源代码放在码云：[各软件包仓库](https://gitee.com/organizations/atzlinux/projects)；
少部分放在 Debian salsa git 仓库：<https://salsa.debian.org/atzlinux-guest>

其余软件包有 Homepage: 信息，都是从其各自官网、源代码仓库上的下载链接下载。

apt 机制自带了各个软件包的校验和。如：[https://apt.atzlinux.com/atzlinux/dists/bookworm/main/binary-amd64/Packages](https://cdn.atzlinux.com/atzlinux/dists/bookworm/main/binary-amd64/Packages)
，可以用于对比，确认是否篡改。
