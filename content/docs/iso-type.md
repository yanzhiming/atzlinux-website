---
title: ISO 版本类型说明
description: 铜豌豆 Linux 历史版本 ISO（10.3.2、10.3.1、Debian 10.2）的发布说明与下载地址，以及 xfce 精简版、纯文本版等特殊版本介绍。
group: 入门
order: 30
icon: fa-solid fa-compact-disc
---

## 历史版本 ISO 文件

以下是之前历史版本的 ISO 文件记录，建议新用户都使用首页最新版 ISO 文件进行安装。
该页面的下载链接，部分已经生效，如有需要下载的，请线下联系，谢谢！

### 10.3.2 版（2020-03-04 发布）

2020-03-04 日发布《铜豌豆 Linux》10.3.2 版。[发布说明](/news/2020/20200304)

安装文件大小约 2.4 G，下载地址如下：

- CDN 下载

  <https://cdn.atzlinux.com/atzlinux-cd/10.3.2/amd64/iso-dvd/atzlinux-10.3.2-amd64-DVD-1.iso>

- 百度网盘下载

  <https://pan.baidu.com/s/16qqu3EMr-4XrHjjKjkJbhg> 密码: 3r0h

  百度网盘会员下载速度比较快，非会员用户，建议使用上面的 CDN 方式下载。
  iso 文件目录路径为：
  atzlinux-cd/10.3.2/amd64/iso-dvd/atzlinux-10.3.2-amd64-DVD-1.iso

下载的安装文件名为：*atzlinux-10.3.2-amd64-DVD-1.iso*

下载完成后，可进行完整性验证，支持校验和、公钥签名验证。
验证所需[相关文件请访问这里](https://www.atzlinux.com/atzlinux-cd/10.3.2/amd64/iso-dvd/)获取。

#### 补丁包 #patch

请该版本用户，均[安装 10.3.2 补丁包](/news/2020/20200330)。

### 10.3.1 版（2020-02-26 发布）

2020-02-26 日发布《铜豌豆 Linux》 10.3.1 版，安装文件大小约 2.4 G，下载地址如下：

<https://www.atzlinux.com/debian-cd/10.3.1/amd64/iso-dvd/atzlinux-10.3.1-amd64-DVD-1.iso>

下载的安装文件名为：*atzlinux-10.3.1-amd64-DVD-1.iso*

下载完成后，可进行完整性验证，支持校验和、公钥签名验证。
验证所需[相关文件请访问这里](https://www.atzlinux.com/debian-cd/10.3.1/amd64/iso-dvd/)获取。

### Debian 10.2 版（2019-11-26 发布）

2019-11-26 日发布的基于 Debian 10.2 最新版安装文件大小约 2G，下载地址如下：

- CDN 下载

  <https://cdn.atzlinux.com/debian-cd/current/amd64/iso-dvd/debian-10.2.0-amd64-DVD-1.iso>

  该地址已经使用 CDN 技术，下载速度比之前有很大提升。（提供 CDN 下载，需要少量费用，欢迎[捐赠](/juanzeng)本项目。）

- 百度网盘下载

  链接: <https://pan.baidu.com/s/1uSljv1Vz0ZqkczF4sRCEjQ> 密码: dw3i

下载的安装文件名为：*debian-10.2.0-amd64-DVD-1.iso*
下载完成后，可进行完整性验证，支持校验和、公钥签名验证。
验证所需[相关文件请访问这里](https://www.atzlinux.com/debian-cd/10.2.0/amd64/iso-dvd/)获取。

## 特殊版本 ISO 文件

为满足一些特殊场景的需求，制作了下面几个版本的 iso 安装文件。
这些版本的 iso 文件，其内核、硬件驱动、底层库、安装过程、默认设置的用户名和密码，都跟普通版本一样。

### xfce 精简版本

只包含有最小的 xfce 桌面环境。
收录的中文软件包如下：

- QQ
- 微信
- 百度网盘
- 搜狗输入法
- 网易云音乐
- 有道词典
- 中文字体
- 星际译王

和完整版本相对，不包含 WPS，不支持蓝牙，没有邮件客户端……
已经支持网络、WiFi、声音。
该版本可以根据各自需要，自行添加软件。

2019-12-09 日发布的基于 Debian 10.2 最新版安装文件大小约 **1G**，默认安装 741 个软件包。下载地址如下：

- CDN 下载

  <https://cdn.atzlinux.com/debian-cd/10.2.1/amd64/iso-dvd/debian-10.2.1-amd64-xfce-DVD-1.iso>

  该地址已经使用 CDN 技术，下载速度比之前有很大提升。

下载的安装文件名为：*debian-10.2.1-amd64-xfce-DVD-1.iso*
下载完成后，可进行完整性验证，支持校验和、公钥签名验证。
验证所需[相关文件请访问这里](https://www.atzlinux.com/debian-cd/10.2.1/amd64/iso-dvd/)获取。

### 纯文本版本

无任何图像界面，无任何服务端。
有各类命令行工具，有各类开发编译环境，适合技术人员的工作站。
支持在终端显示和输入中文（zhcon --utf8,该命令启动支持中文的 utf8 编码终端）。
该版本的软件包全部来着 Debian 官方原生软件包。

2019-12-16 日发布的基于 Debian 10.2 最新版安装文件大小约 **590MB**。下载地址如下：

- 下载

  <https://www.atzlinux.com/debian-cd/10.2.1/amd64/iso-cd/debian-10.2.1-amd64-txt-CD-1.iso>

下载的安装文件名为：*debian-10.2.1-amd64-txt-CD-1.iso*
下载完成后，可进行完整性验证，支持校验和、公钥签名验证。
验证所需[相关文件请访问这里](https://www.atzlinux.com/debian-cd/10.2.1/amd64/iso-cd/)获取。
