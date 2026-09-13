---
title: 铜豌豆的公钥
description: 介绍铜豌豆 Linux 12 和 11 版本 GPG 公钥的下载地址、GPG id 及导入方法。
category: GPG 与加密
icon: fa-solid fa-key
order: 10
---

《铜豌豆 Linux》使用业界通用的 GPG 公私钥签名技术来保证用户和铜豌豆服务器之间，数据传输端到端的安全通信。
铜豌豆公钥在 iso 操作系统安装和一键安装脚本安装的时候，已经自动导入 apt 公钥库。
一般情况下，不需要使用如下手工方式获取。

公钥获取方式：

### 铜豌豆 12 版本

**从铜豌豆服务器上下载**

公钥文件下载地址：<https://www.atzlinux.com/atzlinux/download/public-v12.key>

- 查看 key 的详细信息：

  ```bash
  gpg --show-key public-v12.key
  ```

- 导入到 apt 公钥库：将该文件下载后，用 root 账号运行 `apt-key add public-v12.key`
- 导入到个人账号下的 gpg 公钥库：`gpg --import public-v12.key`

**从业界通用的 gpg 公钥服务器上通过公钥 GPG id 搜索下载**

铜豌豆 12 版本公钥 GPG id 为: `0xD9A5707E`，其电子邮件为：`atzlinux apt release key (v12) <xsw@atzlinux.com>`

- 导入到 apt 公钥库：`apt-key adv --keyserver keyserver.ubuntu.com --receive-keys 0xD9A5707E`
- 导入到个人账号下的 gpg 公钥库：用下述命令搜索、导入该公钥到个人账号下的 gpg 公钥库：

  ```bash
  gpg --keyserver keyserver.ubuntu.com --search-keys 0xD9A5707E
  ```

### 铜豌豆 11 版本

**从铜豌豆服务器上下载**

公钥文件下载地址：<https://www.atzlinux.com/atzlinux/download/public-v11.key>

- 导入到 apt 公钥库：将该文件下载后，用 root 账号运行 `apt-key add public-v11.key`
- 导入到个人账号下的 gpg 公钥库：`gpg --import public-v11.key`

查看 key 的详细信息：

```bash
gpg --show-key public-v11.key
```

**从业界通用的 gpg 公钥服务器上通过公钥 GPG id 搜索下载**

铜豌豆目前使用的公钥 GPG id 为: `0x4EE54C28`，其电子邮件为：`atzlinux apt release key (v11) <xsw@atzlinux.com>`

- 导入到 apt 公钥库：`apt-key adv --keyserver keyserver.ubuntu.com --receive-keys 0x4EE54C28`
- 导入到个人账号下的 gpg 公钥库：用下述命令搜索、导入该公钥到个人账号下的 gpg 公钥库：

  ```bash
  gpg --keyserver keyserver.ubuntu.com --search-keys 0x4EE54C28
  ```

后续就可以用该公钥来手工验证铜豌豆 iso 文件签名、apt 软件源签名、jigdo 文件等签名。

注：`apt-key list` 命令可以查看当前 apt 公钥库里面所有公钥列表。
