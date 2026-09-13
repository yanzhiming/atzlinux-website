---
title: 在 雷鸟 Thunderbird 邮件客户端里面设置打开网址的默认浏览器
description: 在雷鸟的配置编辑器里把 http、https 协议处理警告设置为 True，点击邮件链接时即可选择默认浏览器。
category: 系统设置
icon: fa-regular fa-envelope
order: 90
---

首选项，常规，配置编辑器，确认警告，搜索查找到

```text
network.protocol-handler.warn-external.http
network.protocol-handler.warn-external.https
```

这两个值，将其设置为 True。

退出雷鸟，重新打开，点击邮件中的链接，会有提示，让你选择用哪个浏览器打开。
