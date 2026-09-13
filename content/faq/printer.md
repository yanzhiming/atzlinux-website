---
title: 如何设置打印机？
description: 安装 system-config-printer 与 printer-driver-all 软件包后，在“设置 --》 打印设置”里配置打印机，支持配置网络打印机。
category: 系统使用
icon: fa-solid fa-sliders
order: 130
---

请执行如下命令，安装打印机相关软件包：

```bash
apt -y install system-config-printer printer-driver-all
```

然后在“设置 --》 打印设置”里面配置打印机，支持配置网络打印机。

HP 打印机还可以安装如下软件包：`apt -y install hplip-gui`

用户贡献的成功配置好打印机的打印测试页：

![](/images/cdn.atzlinux.com/pics/packages/p/printing-metas/print-test.jpg)
