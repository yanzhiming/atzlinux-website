---
title: 安装 6.x 系列 rt 内核
description: 在铜豌豆 11 版本中安装 6.x 系列 rt 内核的步骤，包括搜索软件包名、安装内核、重启并查看内核版本。
category: 系统与内核
icon: fa-solid fa-gauge-high
order: 140
---

Debian 11 版本已经将 6.x 内核移植过来，在铜豌豆 11 版本中，可以直接安装。

root 在命令行执行：

1. `apt update;apt upgrade`
2. 确认当前最新的 6.x 内核软件包名称

   因 6.x 系列内核在不断升级中，可以使用

   ```bash
   apt search linux-image-6 | more
   ```

   搜索当前最新版本号，软件包名使用含有 rt-amd64 的即可。

3. 安装内核

   以 linux-image-6.1.0-0.deb11.11-rt-amd64 为例：

   ```bash
   apt install linux-image-6.1.0-0.deb11.11-rt-amd64
   ```

4. 重启机器

   安装完成后，会自动设置 grub 默认使用新内核启动系统，重启机器生效。

5. 查看内核版本

   ```bash
   uname -a
   ```

   命令输出类似：

   ```text
   Linux atzlinux-ff 6.1.0-0.deb11.11-rt-amd64 #1 SMP PREEMPT_RT Debian 6.1.38-4~bpo11+1 (2023-08-08) x86_64 GNU/Linux
   ```
