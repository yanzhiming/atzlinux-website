---
title: 如何创建自己的账号，删除默认的 wo 账号？
description: 系统安装时会自动创建名为 wo 的账号并设置默认密码，本文分三种情况介绍如何另外创建账号并删除默认的 wo 账号。
category: 系统使用
icon: fa-solid fa-sliders
order: 90
---

铜豌豆操作系统安装过程中，会自动创建一个名字为“wo”的账号，并设置默认密码。如果不想使用该账号，可以另外创建账号，删除 wo 账号。

各子版本添加删除账号的方法如下：

### 纯文本版、xfce 精简版

这两个子版本，只支持命令行方式。

请使用 root 账号登录系统，命令行执行：

增加账号：`adduser username`

删除 wo 账号及 /home/wo 目录：`userdel -r wo`

会出现如下提示，是正常现象：

```text
userdel: wo 邮件池 (/var/mail/wo) 未找到
```

### xfce 完整版、三合一版

除使用命令行方式外，还可以使用如下方式：

**普通 wo 用户**登录 xfce 后，在 所有应用程序 菜单，系统 子菜单下，有个“用户和组”图标。

![](/images/cdn.atzlinux.com/pics/packages/s/system-tools-backends/user-setting.png)

在操作过程中，会有提示框输入 root 密码。

![](/images/cdn.atzlinux.com/pics/packages/s/system-tools-backends/add-user.png)

注：此程序不能够在 root 登录系统后使用，会出现没有响应的情况。

### KDE版

除使用命令行方式外，还可以使用如下方式：

点击左下角，在弹出的菜单中依次选择：程序--》设置--》系统设置--》账号详细信息--》用户管理程序

![](/images/cdn.atzlinux.com/pics/packages/u/user-manager/user.png)

请在新的普通用户创建后，用新用户登录，再执行**删除 wo 用户**的操作。
