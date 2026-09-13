---
title: iso 下载镜像网站搭建
description: 为《铜豌豆 Linux》搭建 iso 下载镜像的完整要求与步骤：机器带宽、磁盘、外网 IP、端口、web 服务、rsync 同步脚本与镜像信息提交方式。
group: 支持
order: 50
icon: fa-solid fa-server
---

《铜豌豆 Linux》iso 下载需要一定的磁盘空间比较大的下载带宽资源，欢迎有机器带宽资源的朋友为铜豌豆提供 iso 下载镜像。

## 机器与网络要求 #iso-node-req

| 项目 | 要求 |
| --- | --- |
| 机器带宽 | 10Mbps 上行下载带宽以上 |
| 机器磁盘空间 | 20GB 以上 |
| 机器外网 IP | 需要有外网 IP，固定外网 IP 和动态外网 IP 均可。动态外网 IP 需要有域名，并支持动态 DNS |
| 域名 DNS 解析 | 固定外网 IP 域名，TTL 时间设置为 1 小时（3600 秒）到一天（86400 秒）都行；动态解析的域名因为网络重连后外网 IP 一般会变化，需要将 TTL 尽量设小，最好设置为 10 分钟（600 秒）以下 |
| 机器端口 | 80、443 端口，或者任意可监听的 TCP 端口均可 |
| web 服务端 | 任一支持标准 http 协议的 web 服务端均可，最好能够支持断点续传 |
| https 支持 | 均可。没有 https、只有 http 的也可以 |

## 搭建步骤

1. **创建目录**：在网站根目录下创建 `atzlinux-cd` 目录，建议在 web 服务端打开该目录的索引浏览服务。

2. **同步 iso 文件**：铜豌豆 iso 镜像主网站有搭建 rsync 服务。在机器上先安装 rsync 命令行，再在 `atzlinux-cd` 目录下下载执行该脚本同步 iso：

   ```bash
   wget -t 3 -w 3 https://www.atzlinux.com/atzlinux-cd/rsync-atzlinux-cd-iso.sh
   ```

   该脚本只需要在新版本发布时执行一次即可。也可以使用 crontab 等定时任务设置为每天同步一次，但 rsync 服务不是 7×24 全天开启，定时任务需要能够容错。

3. **提交镜像网站信息**：在镜像网站搭建好后，请到铜豌豆项目码云 git www 仓库提交 PR 信息：

   <https://gitee.com/atzlinux/www/blob/master/atzlinux-cd/iso-site-cityisp.txt>

4. **加入镜像协调群**：微信联系 `atzlinux`，加入专门的 iso 下载群。

## 相关信息

- 目前已捐赠的 iso 下载机器节点信息，请见[镜像站点](/mirror#iso-node)。
- 软件源（apt）镜像的搭建要求，请见[镜像站点](/mirror#apt-mirror-node)。
- 捐赠云主机的用途与要求，请见[捐赠云主机](/juanzeng-cloud-vm)。
