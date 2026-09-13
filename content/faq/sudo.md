---
title: wo 这个用户，怎么无法在命令行使用 sudo？
description: Debian 默认没有把普通用户账号加入 sudo 组，所以 wo 用户无法使用 sudo；本文介绍把普通用户加入 sudo 组的方法和相关脚本。
category: 软件包与系统维护
icon: fa-solid fa-box-open
order: 190
---

基于安全的考虑，Debian 默认没有把普通用户账号加入 sudo 组，所以不能够使用 sudo 命令。
后续经常需要使用 sudo 的普通用户账号，可以加入 sudo 组。

假设你需要把 wo 这个普通账号加入 sudo 组，请用 root 账号执行如下命令：

```bash
/sbin/adduser wo sudo
```

会输出如下提示：

```text
正在添加用户"wo"到"sudo"组...
正在将用户“wo”加入到“sudo”组中
完成。
```

可以把 wo 账号，替换为你后来创建的其它普通用户账号。

从 铜豌豆补丁包 atzlinux-update-patch 11.5.2.4 开始, 还可以使用如下 增加用户 sudo 组操作相关脚本：

请用 root 账号执行如下命令：

- `addsudowo`：直接将用户 wo 加入到 sudo 组
- `delsudowo`：直接将用户 wo 从 sudo 组移除
- `addsudo 用户名`：将用户加入到 sudo 组
- `delsudo 用户名`：将用户从 sudo 组移除

::: warning
sudo 命令执行，具有操作系统最高的 root 权限，请务必小心使用。
:::

注 1：添加操作完成后，请退出系统再重新登录，让新添加的 sudo 组生效。

注 2：已经加入 sudo 组的用户，在进行需要 root 权限的操作时，在系统弹出输入 root 权限的密码输入框，请输入该**账号自己的登录密码**即可，不能够输入 root 密码。
