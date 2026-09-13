---
title: 如何添加 Debian 官方软件源？
description: Debian 官方软件源的配置文件是 /etc/apt/sources.list，本文以铜豌豆默认使用的国内镜像为例，给出添加 Debian 11 软件源的命令。
category: 软件包与系统维护
icon: fa-solid fa-box-open
order: 150
---

Debian 官方软件源的配置文件放在 /etc/apt/sources.list 文件中。

以添加铜豌豆默认使用的 Debian 官方国内镜像软件源为例，推荐用 root 在命令行执行：

- 添加 Debian 11 软件源（版本代号：bullseye）

  ```bash
  apt-add-repository 'deb https://mirrors.tencent.com/debian bullseye main contrib non-free'
  apt-add-repository 'deb https://mirrors.tencent.com/debian bullseye-updates main contrib non-free'
  apt-add-repository 'deb https://mirrors.tencent.com/debian-security bullseye-security  main non-free contrib'
  apt-add-repository 'deb https://mirrors.tencent.com/debian bullseye-backports main contrib non-free'
  ```

然后运行 `apt update` 更新软件源。
