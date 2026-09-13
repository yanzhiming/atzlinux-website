---
title: 指纹登录
description: 在支持的笔记本上安装 libpam-fprintd 软件包，在 gnome 设置的用户里录入指纹即可使用指纹登录。
category: 系统设置
icon: fa-solid fa-fingerprint
order: 40
---

有部分笔记本上的指纹登录，可以在铜豌豆 Linux 上支持。
目前铜豌豆 Linux gnome 子版本,三合一版本可以支持指纹登录。

请先安装如下软件包：

```bash
apt install -y libpam-fprintd
```

然后在 gnome 设置，用户 里面录入用户指纹。

三合一版本，还需要把登录管理器切换到 gdm，运行

```bash
dpkg-reconfigure gdm3
```

设置使用 gdm3 做登录管理器，然后重启机器用 gdm 登录。
