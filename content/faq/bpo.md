---
title: 在安装软件包时，出现依赖性错误，该如何处理？
description: 安装软件包出现依赖性错误时，Debian 11、铜豌豆 v11 与 Debian 12、铜豌豆 v12 可分别指定 bullseye-backports、bookworm-backports 安装。
category: 软件包与系统维护
icon: fa-solid fa-box-open
order: 170
---

Debian 11、铜豌豆 v11 系统：

```bash
apt -y install -t bullseye-backports 软件包名
```

Debian 12、铜豌豆 v12 系统：

```bash
apt -y install -t bookworm-backports 软件包名
```
