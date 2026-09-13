---
title: 在 vi 里面高亮显示行尾的空格和 tab 键
description: 在 .vimrc 中加上 highlight 和 match 配置，让 vi 高亮显示行尾的空格和 tab。
category: 系统与内核
icon: fa-solid fa-code
order: 120
---

在 vi 配置文件里面，一般是用户目录下的 `.vimrc`，加上如下内容：

```vim
highlight RedundantSpaces ctermbg=red guibg=red
match RedundantSpaces /\s\+$/
```
