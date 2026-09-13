---
title: 更换登录背景图
description: 用 root 编辑 lightdm-gtk-greeter 配置，修改 background 行即可更换登录背景图。
category: 系统设置
icon: fa-regular fa-image
order: 70
---

用 root 账号编辑 `/usr/share/lightdm/lightdm-gtk-greeter.conf.d/01_debian.conf` 文件，修改 `background=` 行到背景图路径，如：

```ini
background=/usr/share/backgrounds/xfce/changcheng.jpg
```
