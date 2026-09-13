---
title: 使用 jigdo 下载制作铜豌豆 iso 镜像文件
description: 使用 jigdo 工具，配合原有 iso 镜像和网络镜像网站，快速下载制作铜豌豆 iso 镜像文件的完整步骤。
category: 系统与内核
icon: fa-solid fa-download
order: 200
---

jigdo 是一个下载制作 iso 镜像文件的工具。
该工具可以使用原有镜像文件、网络镜像网站快速下载制作 iso 镜像文件。

Debian 官方 jigdo 介绍：<https://www.debian.org/CD/jigdo-cd/>

下面以制作铜豌豆 11.5.1 iso 镜像文件为例说明：
(请用新的铜豌豆 iso 版本号替代示例中的文件和路径名称)

1. 安装 jigdo 软件

   root 账号下，在命令行执行：`apt -y install jigdo-file`

2. 挂载原有 iso 文件

   如有有已经下载的 Debian 11 最新版本 iso 镜像文件或者铜豌豆 iso 上一版本的镜像文件，请先挂载：

   ```bash
   mount -o loop /home/iso/debian-11.5.0-amd64-DVD-1.iso /media/cdrom/
   ```

   后续步骤可以使用普通账号执行。

3. 下载 jigdo 相关文件

   相关文件目录为：<https://www.atzlinux.com/atzlinux-cd/11.5.1/amd64/jigdo-dvd/>

   请执行如下命令下载：

   ```bash
   wget -t 3 -w 3 https://www.atzlinux.com/atzlinux-cd/11.5.1/amd64/jigdo-dvd/atzlinux-11.5.1-amd64-DVD-1.jigdo
   wget -t 3 -w 3 https://www.atzlinux.com/atzlinux-cd/11.5.1/amd64/jigdo-dvd/atzlinux-11.5.1-amd64-DVD-1.template
   ```

4. 执行制作命令：`jigdo-lite atzlinux-11.5.1-amd64-DVD-1.jigdo`
5. 下载网址信息

   jigdo 制作过程，会提示输入文件来源信息，需要用到来源如下：

   - 原有 iso 文件挂载的本地目录

     如：/media/cdrom/，请优先输入。

   - Debian 网络镜像源

     http://mirrors.cloud.tencent.com/debian/
     http://mirrors.cloud.tencent.com/debian-security/

   - 铜豌豆 CDN 软件源

     https://cdn.atzlinux.com/atzlinux/

   - Debian 快照镜像源

     http://snapshot.debian.org/archive/debian/20210620T085058Z/

     *注：* <http://snapshot.debian.org> 是 Debian 快照镜像源，请到该网站上选择铜豌豆 iso 发布前一天的地址填入。
     在大部分情况下，不需要使用该镜像源的软件包，就可以完成整个 iso 文件的制作。
