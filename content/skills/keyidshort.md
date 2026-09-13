---
title: 以 8 个字符的方式，显示主钥及子钥的 key ID
description: 使用 gpg --keyid-format 0xshort 以 8 个字符短格式显示主钥及子钥的 key ID。
category: GPG 与加密
icon: fa-solid fa-key
order: 60
---

`gpg --keyid-format 0xshort -k`

也可以把下面这行加入 gpg 配置文件 `~/.gnupg/gpg.conf`：`keyid-format 0xshort`，让 gpg 命令默认以短格式 8 字符方式显示 key ID。
