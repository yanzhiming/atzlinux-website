---
title: 在运行 apt update 时，出现 GPG 错误：没有公钥的报错，如何处理？
description: 部分应用软件添加的 apt 源可能缺少公钥，运行 apt update 时会报“没有公钥”的错误，本文介绍用 root 添加缺少公钥的方法。
category: 软件包与系统维护
icon: fa-solid fa-box-open
order: 160
---

一些应用软件，在安装的时候，会添加该软件用于软件包升级的 apt 源。由于应用软件本身问题等原因，有可能导致其 apt 源所需公钥没有在操作系统正常添加的情况。

在运行 apt update 命令时，会出现如下类似报错：

```text
W: GPG 错误：http://dl.google.com/linux/earth/deb stable InRelease: 由于没有公钥，无法验证下列签名： NO_PUBKEY 78BD65473CB3BD13
E: 仓库 “http://dl.google.com/linux/earth/deb stable InRelease” 没有数字签名。
N: 无法安全地用该源进行更新，所以默认禁用该源。
```

解决方法，请用 root 运行如下命令添加缺少的公钥：

```bash
apt-key adv --keyserver keyserver.ubuntu.com --receive-keys 78BD65473CB3BD13
```

请将该命令最后的字符串，替换为 apt update 报错信息里面 NO_PUBKEY 后的字符串。
该字符串也就是公钥的 key id。
