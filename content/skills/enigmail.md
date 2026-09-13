---
title: 雷鸟邮件客户端 enigmail 匹配调整
description: 解决雷鸟 enigmail 插件无法输入密码报错的问题：在高级设置里附加 --pinentry-mode=ask 参数。
category: GPG 与加密
icon: fa-regular fa-envelope
order: 50
---

雷鸟邮件客户端常用的 GPG 加密插件 enigmail 会出现无法输入密码导致报错的现象。
请按如下方式解决：

在雷鸟里面依次进入 enigmail，选项，显示专家设置和菜单，高级，附加到 Gnupg 的参数 里面填入： “`--pinentry-mode=ask`”

**注：**雷鸟从版本 1:78.4.0-1~deb10u1 开始，本身已经默认支持使用 GPG，不需要额外安装 enigmail 插件。
在雷鸟版本升级时，enigmail 插件能够把旧版本的 GPG 数据，导入新版本的雷鸟。
