---
title: 免 U 盘安装铜豌豆系统
description: 没有 U 盘时从硬盘直接安装铜豌豆系统的步骤：备份数据、准备 iso 与安装内核、修改 grub 菜单并进行安装。
category: 系统与内核
icon: fa-solid fa-hard-drive
order: 210
---

如果电脑已经有安装其它版本的 Linux，手上又没有 U 盘，也可以从硬盘直接安装铜豌豆系统。

1. 备份电脑数据

   硬盘安装 Linux 系统，属于风险非常高的操作，请切记**备份数据！**

2. 检查磁盘空间

   建议给铜豌豆系统根分区预留 25G 以上磁盘空间。
   机器上原来用于存放数据的分区，可以在新安装的铜豌豆系统和原有 Linux 系统之间共享。

3. 下载最新版铜豌豆 iso 安装文件到任一 Linux 分区下

   该 Linux 分区最好是使用 Linux 默认的 ext4 文件系统。
   请直接把 iso 安装文件放到该分区顶级目录下，不要放入子目录。

4. 下载安装内核和安装初始文件到 /boot 目录下

   用 root 操作：

   - 铜豌豆 11.x 版本

     ```bash
     cd /boot
     wget https://mirrors.cloud.tencent.com/debian/dists/bullseye/main/installer-amd64/current/images/hd-media/vmlinuz
     wget https://mirrors.cloud.tencent.com/debian/dists/bullseye/main/installer-amd64/current/images/hd-media/initrd.gz
     ```

   - 铜豌豆 12.x 版本

     ```bash
     cd /boot
     wget https://mirrors.cloud.tencent.com/debian/dists/bookworm/main/installer-amd64/current/images/hd-media/vmlinuz
     wget https://mirrors.cloud.tencent.com/debian/dists/bookworm/main/installer-amd64/current/images/hd-media/initrd.gz
     ```

5. 修改 grub 配置文件，增加铜豌豆安装条目菜单

   grub 配置文件路径一般为：/boot/grub/grub.cfg
   将该文件第一个启动条目菜单整体复制，并粘贴到下面形成一个新铜豌豆安装条目，然后修改里面的 linux 行和 initrd 行。
   示例如下：

   ```text
   linux	/vmlinuz debian-installer/locale=zh_CN console-keymaps-at/keymap=us keyboard-configuration/xkb-keymap=us keyboard-configuration/layout=us vga=788 quiet preseed/file=/cdrom/simple-cdd/default.preseed
   echo	'载入初始化内存盘...'
   initrd	/initrd.gz
   ```

6. 重启机器，在 grub 启动界面选择铜豌豆安装条目

   后续步骤跟铜豌豆正常安装一样。

7. 在分区步骤，请不要对放置有 iso 文件的分区进行挂载操作

   > ⚠️ **警告：** 如果不慎进行了这个操作，会导致安装失败。需要用 U 盘制作 iso 文件进行重装。
