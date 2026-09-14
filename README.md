# 铜豌豆 Linux 官网

《铜豌豆 Linux》（atzlinux）官方网站。原站是 Bootstrap 4 + SSI 服务器端包含的静态 HTML，
现已重构为 **Vite + Vue 3 + Bootstrap 5 + Markdown**，并在构建期生成静态 HTML（SSG）。

- 线上地址：<https://www.atzlinux.com>
- 重构作者：Siem <yan@zhiming.xyz>

**核心特点：站点内容与结构全部由 Markdown 驱动。** 新增一个页面 = 新建一个 `.md`
（写几个 frontmatter 字段），导航、页脚、文档索引、预渲染页面与 sitemap 会自动更新，
不需要改任何代码或配置文件。

## 技术栈

| 项 | 说明 |
| --- | --- |
| 框架 | Vue 3（Composition API + `<script setup>`） |
| 路由 | Vue Router 4（HTML5 History，全部同步引入，切页无等待） |
| 构建 | Vite 6 |
| 样式 | Bootstrap 5.3（CSS 变量主题）+ Font Awesome 6 |
| 内容 | Markdown（`markdown-it` + `markdown-it-anchor` + `markdown-it-container`），构建期解析 |
| 代码高亮 | `highlight.js`（按需注册语言） |
| 预渲染 | `vue/server-renderer` 逐路由输出静态 HTML（纯 Node，无需浏览器） |
| 数据 | `data/*.json`（软件包列表、iso 下载信息、固定页面路由） |

## 快速开始

```bash
npm install

npm run dev        # 开发服务器 http://localhost:5173
npm run build      # 生产构建 + SSG 预渲染，产物在 dist/
npm run preview    # 本地预览构建产物
npm run build:spa  # 只构建 SPA（不预渲染），调试用
```

> 若 5173 被占用，Vite 会自动改用 5174/5175，以终端输出的地址为准。

## 目录结构

```
.
├── content/                          ← 站点内容（日常维护只改这里）
│   ├── docs/<slug>.md                普通内容页，路由 /<slug>
│   ├── skills/<slug>.md              使用技巧单篇，路由 /skills/<slug>
│   │   └── _section.md               该分区的标题/图标/说明/导航顺序
│   ├── faq/<slug>.md                 常见问题单篇，路由 /faq/<slug>
│   │   └── _section.md               同上
│   └── news/<year>/<YYYYMMDD>.md     新闻，路由 /news/<year>/<YYYYMMDD>
├── data/                             ← 结构化数据
│   ├── routes.json                   固定页面（首页/下载/软件/新闻/一键安装）的导航配置
│   ├── downloads.json                iso 版本、镜像站点、历史版本
│   └── software.json                 软件包列表（按分类/架构索引）
├── .cnb.yml                          CNB 流水线：构建 + 部署到 EdgeOne Pages
├── edgeone.json                      EdgeOne 路由配置（目录映射 / 伪静态 / 缓存）
├── LICENSE                          网站源代码许可（MIT）
├── LICENSE-CONTENT                  网站内容许可（CC BY-NC-ND 4.0）
├── public/                           构建时原样复制到产物根目录
│   ├── logo.png                      站内 logo（导航栏 / 首页 / 页脚）
│   ├── favicon.png                   浏览器标签图标（由 favicon.ico 无损转换）
│   ├── images/<host>/<路径>          正文图片（全部本地化，无远程引用）
│   ├── atzlinux/download/            一键安装脚本、软件源公钥
│   ├── doc/                          开发文档与会议资料 PDF
│   ├── mirror/                       镜像站点信息页
│   └── jz-recorde.txt                捐赠详单记录
├── scripts/
│   ├── prerender.js                  构建期预渲染（静态 HTML + sitemap + robots）
│   └── pipeline-build.sh             CNB 流水线构建脚本（构建 + 清理 + 产物校验）
├── src/
│   ├── App.vue                       应用外壳：导航、移动端抽屉、页脚、回到顶部
│   ├── main.js                       浏览器入口
│   ├── entry-server.js               SSG 入口（构建期在 Node 中执行）
│   ├── site.js                       站点级常量（站名、SEO、外链、备案）
│   ├── styles/global.css             品牌主题与 Markdown 正文排版
│   ├── content/
│   │   ├── markdown.js               Markdown 渲染管线（锚点、提示块、高亮、frontmatter）
│   │   ├── index.js                  普通内容页 / 新闻装载
│   │   ├── sections.js               使用技巧 / 常见问题装载
│   │   ├── nav.js                    导航、页脚、版本 Tab：从内容文件派生
│   │   └── legacy.js                 老地址兼容表
│   ├── router/index.js               路由表（含老地址规范化守卫）
│   ├── utils/                        主题、SEO、滚动、剪贴板、分类配色、编辑器交互
│   ├── components/                   共享组件
│   └── views/                        页面组件（含 Editor.vue：/editor 编辑器页）
└── deploy/nginx.conf.sample          部署参考配置
```

---

# 内容管理

日常维护基本只需要动 `content/` 目录。下面按「想做什么」组织。

## 1. 新增一个普通页面

在 `content/docs/` 新建 `<名字>.md`，**文件名就是 URL**：`content/docs/join-us.md` → `/join-us`。

```markdown
---
title: 加入我们
description: 一句话描述，显示在 /docs 索引卡片上，也是搜索引擎的 description。
group: 项目            # 决定 /docs 索引里的分组
order: 50              # 同组内排序，越小越靠前
navOrder: 85           # 顶部导航顺序（越小越靠前）
navLabel: 加入我们      # 导航文字，不写则用 title
icon: fa-solid fa-users
footerOrder: 65        # 可选：页脚「站内导航」顺序
toc: true              # 可选：false 则不显示右侧页内目录
---

正文从二级标题开始（页面标题由 title 自动渲染，正文不要再写一遍大标题）。
```

### frontmatter 字段一览

| 字段 | 必填 | 作用 |
| --- | --- | --- |
| `title` | ✅ | 页面标题，用于 `<title>`、导航、索引卡片 |
| `description` | | meta description 与 `/docs` 索引卡片文字 |
| `group` | | `/docs` 索引里的分组名（如 `入门`/`项目`/`支持`） |
| `order` | | 同组内排序 |
| `navOrder` | | **顶部导航顺序；不写则不出现在导航** |
| `navLabel` | | 导航显示文字，默认用 `title` |
| `icon` | | Font Awesome 图标类名（导航与卡片用） |
| `footerOrder` | | 页脚「站内导航」顺序；不写则不出现在页脚 |
| `toc` | | `false` 关闭右侧页内目录 |
| `slug` | | 覆盖由文件名推导的路由（少用） |
| `noindex` | | `true` 时不单独成页（用于给其它页面提供数据的文件） |
| `updated` | | 最后更新日期，显示在页面信息里 |

**只想让页面可访问、不进导航**：不写 `navOrder` 即可。页面仍会预渲染、仍出现在 `/docs` 索引。

### 用编辑器写（推荐）

仓库自带一个纯前端的 Markdown 编辑器页面，写上面这些内容都用它：

```
npm run editor                     # = vite --open /editor/，开发时用
https://www.atzlinux.com/editor    # 部署后的地址
```

它是项目里的一个普通页面（视图 `src/views/Editor.vue`、交互 `src/utils/editor.js`、路由 `/editor`），
跟着站点一起构建与预渲染，没有单独的构建入口，也没有服务端。

#### 三步写完一篇

1. **新建文件** —— 开始页点「新建文件」，依次弹两步模态框：

   | 步骤 | 做什么 |
   | --- | --- |
   | **① 内容类型与存放位置** | 选类型（普通页面 / 新闻 / 使用技巧 / 常见问题 / 分区元数据），填文件名或日期。面板实时算出**存放目录**、**完整路径**、**访问地址**，都能一键复制；文件名不合规范（比如用了中文）当场标红。 |
   | **② 头部信息** | 按类型给出该填的 frontmatter 字段，每个字段下面一行说明；点「全部字段说明」看完整表格。 |

   走完点「开始写正文」。中途想改类型或路径，点编辑区顶部的「重新设置」回到第 ① 步。

2. **写正文** —— 工具栏一键插入代码块、提示块、折叠区、横向条目、表格、锚点标题、图标图片等站点写法。
   右侧预览直接调用站点的渲染管线（`src/content/markdown.js`）与站点样式，看到的就是线上效果。

3. **输出** —— 正文下方的「输出…」弹出完整文件内容：复制全文 / 只复制正文 / 下载 `.md` /
   **另存为**（Chrome、Edge 可直接选仓库目录保存），以及「复制后续命令」（构建 + 同步 + 推送一条龙）。
   存到 `content/` 对应目录后跑一次 `npm run build` 即生效。

#### 改一篇现成的

- **左侧「站内内容」抽屉**：把 `content/` 按目录列成文件树，浮在编辑区上方、**不占编辑区空间**，
  收起后只在窗口左边缘留一个竖把手。点文件即载入（头部回填、正文进编辑区，改完「输出…」覆盖原文件）。
  - 目录行显示「中文名 + 目录名 + 篇数」，默认**全部展开**，可按标题或路径搜索；
  - 排序：目录按内容类型（普通页面 → 新闻 → 使用技巧 → 常见问题），新闻年份新→旧，
    文件按分类（技巧/问题看 `category`，普通页面看 `group`，新闻看日期）；
  - 默认宽 20rem，**拖右边缘可拉伸**（最小 200px），宽度记在 `localStorage`
    （键 `atz-editor-side-width`）；开合与目录展开状态不记忆，每次打开都是展开 + 全展开。
- **「打开」按钮**（预览标题右侧）另有三条来源：

  | 方式 | 说明 |
  | --- | --- |
  | **粘贴内容** | 整段 Markdown 直接贴进来，适合从网页、聊天记录、别的编辑器复制 |
  | **从链接读取** | 读 Markdown 原文地址；需对方允许跨域（`raw.githubusercontent.com`、`cdn.jsdelivr.net` 这类可以），被 CORS 挡住时会提示改用粘贴 |
  | **本地文件** | 从本机选一个 `.md` |

  三者都会解析 frontmatter 回填表单、按 `group` / `category` / `date` 自动判定内容类型；
  本地文件与链接会把文件名（或 URL 末段）当 slug，粘贴方式没有文件名，会提醒你补。

> **载入再输出不会丢字段。** `_section.md`、一键安装那两个带 `architectures` / `pageIcon`
> 等自定义字段的数据文件都原样保留 —— 已对全部 130 篇做过「载入 → 输出」往返校验：
> **丢字段 0 篇、正文差异 0 篇**。

#### 写作约定

- 正文从**二级标题**开始；页面标题由 `title` 自动渲染，不要再写一遍大标题。
- 命令行一律写成**代码块**（工具栏的「代码块」按钮），不要用 `<kbd>`；代码块会自动带语言标签和复制按钮。
- 文件名只用**英文小写字母、数字、连字符**，它同时就是 URL 末段。
- 图片一律自托管：用「图片助手」算出 `public/images/<host>/<路径>` 与正文引用路径。
- 站点支持的写法（提示块、折叠区、横向条目、锚点、图标图片）在右侧「站点支持的写法」里可一键复制。

#### 实现与部署

- **不进主导航** —— 导航由 `content/` 派生（配 `navOrder` 才进），编辑器是固定路由，不会出现在导航里；
- **不进 sitemap** —— `scripts/prerender.js` 的 `SITEMAP_EXCLUDE` 把它排除（仍会预渲染 `dist/editor/index.html`）；
- **`robots.txt` 里 `Disallow: /editor`**，页面的 `meta robots` 也是 `noindex, nofollow`；
- `edgeone.json` 里有 `/editor` → `/editor/index.html` 的目录映射（流水线的产物校验会检查这一条）；
- **整页固定高度**：`高度 = 100vh - 导航栏`，页面本身不滚动，左列与右列各自内部滚动，
  所以 App.vue 里 `/editor` **不显示站点页脚**；窄屏（<1200px）恢复自然高度 + 整页滚动；
- 路由注册在 `src/router/index.js`，**必须排在 `/:slug` 之前**，否则会被当成 slug 为 `editor` 的内容页。

它只是个前端工具，写不了服务器上的文件，公开没有安全风险；不想对外提供，
把这条路由从 `createRoutes()` 里去掉即可（`npm run editor` 本地照样能用）。

### 加完就生效

新增文件后重新 `npm run build`（或 dev 模式下热更新），以下内容**全部自动更新**：

- 顶部导航与页脚（按 `navOrder` / `footerOrder`）
- `/docs` 文档索引
- 该页面的预渲染静态 HTML
- `sitemap.xml`

## 2. 新增一条新闻

在 `content/news/<年份>/<YYYYMMDD>.md` 新建文件，**文件名必须是 8 位日期**：

```markdown
---
title: 《铜豌豆 Linux》12.16.1 版本发布
date: 2026-10-01
summary: 列表页摘要，一句话说明这次更新，可选
tag: 版本发布          # 可选，列表页显示为标签
author: 肖盛文         # 可选
---

正文…
```

新闻列表、年份归档、首页「最新动态」都会自动更新。左侧年份归档是按年份自动生成的，
点年份会切到 `/news/<年份>`。

## 3. 新增使用技巧 / 常见问题

这两类是「列表页 + 单篇」结构：用户从 `/skills`、`/faq` 的卡片列表点进单篇。

在 `content/skills/` 或 `content/faq/` 新建 `<slug>.md`，**文件名就是 URL 末段**
（`content/faq/no-wifi.md` → `/faq/no-wifi`）：

```markdown
---
title: 装完连不上网怎么办？
description: 一句话说明，显示在列表卡片上
category: 系统使用      # 列表页按它分组
icon: fa-solid fa-wifi
order: 100             # 列表内排序
---

答案正文…
```

- `category` 决定分组。**新分类名会自动生成新的分组**，不需要改代码。
- `icon` 建议复用同类条目的图标，保持列表视觉一致。
- 列表页**没有搜索和筛选**（只有软件页保留），所以 `description` 要写得让人一眼能挑出来。

### 分区的标题与说明

`/skills`、`/faq` 列表页顶部的标题、图标、说明来自各自目录下的 `_section.md`：

```markdown
---
title: 使用技巧
description: 《铜豌豆 Linux》桌面使用技巧：从 grub 启动项、自动登录…（列表页描述）
icon: fa-solid fa-lightbulb
navOrder: 60
navLabel: 使用技巧
footerOrder: 30        # 可选
---
```

> 下划线开头的文件（`_section.md`）不会被当作内容条目，是约定的元数据文件。

## 4. 给子节加锚点

老站是「一篇长文 + 页内锚点」，现在拆成了单篇。**正文里的子标题可以带显式锚点**：

```markdown
### 安装 nodm 软件包方式 #nodm
```

会生成 `id="nodm"`，并使老地址 `/skills#nodm` 自动打开所属单篇并定位到该小节。
渲染后 `#nodm` 标记会从显示文字中移除。

## 5. 发布新版本（更新下载信息）

编辑 `data/downloads.json`：

```jsonc
{
  "current": {
    "version": "12.16.1",
    "releaseDate": "2026-10-01",
    "newsPath": "/news/2026/20261001",   // 指向对应的新闻
    "debianBase": "Debian 12 bookworm"
  },
  "architectures": [
    {
      "id": "amd64",
      "current": true,
      "version": "12.16.1",
      "releaseDate": "2026-10-01",
      "size": "约 4.2 G",
      "newsPath": "/news/2026/20261001",
      "checksum": "https://www.atzlinux.com/atzlinux-cd/12.16.1/amd64/iso-dvd/",
      "mirrors": [
        { "name": "湖南长沙电信家用网络", "note": "50Mbps 带宽", "url": "https://hncsdxwq.atzlinux.com:1880/atzlinux-cd/12.16.1/amd64/iso-dvd/atzlinux-12.16.1-amd64-DVD-1.iso" }
      ],
      "history": [ /* 旧版本会被归档到这里 */ ]
    }
  ],
  "tips": [ /* 下载页的注意事项 */ ]
}
```

**发布新版本的步骤**：把旧的 `version`/`releaseDate`/`mirrors` 整组挪进 `history`，
再把新的填进当前字段。下载页的架构切换、镜像弹窗、历史版本表都读这个文件。

## 6. 更新软件列表

编辑 `data/software.json`：

```jsonc
{
  "sections": ["铜豌豆系统", "通信", "办公"],   // 分类顺序
  "packages": [
    {
      "name": "微信",                    // 显示名
      "pkg": "wechat-atzlinux",          // 包名
      "section": "通信",                 // 分类
      "summary": "一句话说明",
      "instsize": "安装后大小",
      "dlsize": "下载大小",
      "archs": ["amd64", "arm64"]        // 支持的架构
    }
  ]
}
```

软件页支持搜索、分类筛选、架构筛选与分页，全部基于这个文件。

## 7. 新增「一键安装」的版本 Tab

版本 Tab 由 `content/docs/yjaz-v*.md` 派生。新增一个版本（例如 v13）：

1. 复制 `content/docs/yjaz-v12.md` 为 `yjaz-v13.md`
2. 改 frontmatter：

```markdown
---
title: 一键安装脚本（13 版本）
noindex: true            # 保持：由 /yjaz 的 Tab 承载，不单独成页
description: …
order: 5                 # 越小越靠前（决定 Tab 顺序）
section: yjaz            # 固定值，标记它属于一键安装页
yjazVersion: "13"        # Tab 的版本号
debianBase: Debian 13.x（Trixie）
badge: 推荐               # 可选：Tab 上的角标
architectures: ["amd64（x86_64，Intel / AMD 64 位）"]
scriptName: install-all-single-script-v13.sh
appStore: 铜豌豆应用商店 (第 13 版本)
uninstallUrl: https://gitee.com/atzlinux/debian-cn/blob/trixie/uninstall-all-apt-v13.sh
---
```

新 Tab 自动出现。页面标题与图标取带 `pageTitle` / `pageIcon` 的那个文件。

## 8. 图片

正文图片一律用**本地绝对路径** `/images/...`，文件放在 `public/images/<host>/<路径>/`。
站点图标约定：`public/favicon.png` 作浏览器标签图标（在 `index.html` 里用 `rel="icon"` 声明），
`public/logo.png` 只作站内 logo，两者不要混用。
站内已无任何远程图片引用（构建产物也验证过）。

**唯一的第三方脚本**：参与开发页的「开发动态」用了码云的仓库挂件
（`https://gitee.com/atzlinux/debian-cn/widget_preview`）。正文里不直接写 `<script>`
—— `v-html` 走 innerHTML，插入的脚本不会执行 —— 而是写成占位元素，由
`MarkdownBody.vue` 在滚到附近时用 `createElement` 挂载：

```html
<div class="gitee-widget" data-gitee-widget="https://gitee.com/atzlinux/debian-cn/widget_preview"></div>
```

挂件自带一套写死配色、float 布局、固定行高的 `.osc_*` 样式。`global.css` 里统一用
`.gitee-widget .osc_git_box` 前缀把优先级提到 (0,3,0)（挂件的 `<style>` 在 DOM 里更靠后，
同优先级会盖掉站点样式），然后把标题栏改成 flex 一行、列表条目做成 Bootstrap list-group
风格（浅色底 + 描边 + 圆角，逐条分开），并适配深色模式；窄屏下把 float 改成上下两行。

新增图片：

```bash
# 1) 下载到对应路径（以 host 建目录，便于追溯来源）
curl -o public/images/www.example.com/pics/shot.png https://www.example.com/pics/shot.png

# 2) Markdown 里引用
![说明](/images/www.example.com/pics/shot.png)
```

大图建议先压缩（长边 ≤1600px、JPEG 质量 ~82），单张控制在 300KB 以内。

### 图片表格的统一样式

正文里的图片可以直接放在 HTML 表格里，站内预置了几个类名让尺寸统一、不因原图比例差异显得凌乱：

| 类名 | 用途 |
| --- | --- |
| `class="jz-pay"` + `img.jz-qr` | 并排的二维码（联系方式页用） |
| `class="jz-receipts"` + `img.jz-receipt` | 等高的凭证截图 |
| `class="jz-spec"` | 硬件配置表（左列灰底） |
| `class="jz-glory"` | 长名单表格（日期列定宽） |
| `class="jz-contact-outer"` | 三列联系方式（图片行 + 说明行） |

## 9. 正文支持的写法

Markdown 由 `src/content/markdown.js` 渲染，除标准语法外还支持：

**提示块**：

```markdown
::: tip 小提示
提示内容
:::
```

可用类型：`tip`（提示）、`note`（说明）、`warning`（注意）、`danger`（警告）。

**横向条目清单**（适合软件包这类短条目，避免竖向占满一屏）：

```markdown
::: list
- QQ
- 微信
- WPS
:::
```

**折叠区**（收纳可选内容，保持页面精简）：

```html
<details class="md-details">
<summary>展开查看详细步骤</summary>

这里的内容默认收起。

</details>
```

**代码块**：用围栏写法，右上角会自动悬浮出语言标签和复制按钮（标签取围栏后面的语言名）：

```bash
apt update
apt -y upgrade
```

工具条挂在滚动容器外层，所以手机上左右滑动代码时标签和复制按钮**不会跟着位移**。
老站迁移过来的裸 `<pre>…</pre>` 也会由前端自动补上复制按钮，只是没有语言标签。

**命令行**：一律写成代码块（围栏 ```bash 或 `<pre><code>`），站点会自动加上语言标签和复制按钮。老站内容里用 `<kbd>命令</kbd>` 包命令的写法已经全部改掉，新内容请不要再使用 `<kbd>`。

**正文图标**：原图很大、只想当图标用时（例如 640×640 的 Debian LTS 徽标），加 `class="md-icon"`，它会按字号缩放（2.5em）并与文字基线对齐，同时去掉图片默认的边框和上下留白：

```html
<img class="md-icon" src="/images/www.debian.org/Pics/Debian-LTS-2.png" alt="Debian LTS">
```

**页内锚点**：写在标题尾部 —— `## 添加软件源 #addapt` 生成 `id="addapt"`。

**内联 HTML** 会被原样保留（老站迁移过来的 `<table>`、`<img>` 等片段可以直接用）。

> 注意：HTML 块（如 `<table>`）**内部不会再解析 Markdown**。所以表格单元格里要用
> `<strong>`、`<a>` 而不是 `**粗体**`、`[文字](链接)`。

## 10. 修改站名、SEO、备案、外部链接

改 `src/site.js`：站名、站点 URL、默认 description/keywords、外部链接（码云、软件源、
Debian 官网）、页脚「相关链接」、备案号、版权协议。

`index.html` 的 `<title>` / `<meta>` 是首屏兜底值（预渲染会逐页覆盖），改动站点级文案时
两处保持一致即可。

## 11. 各配置的位置一览

| 想改什么 | 改哪里 |
| --- | --- |
| 顶部导航的增删与顺序 | 内容文件的 `navOrder` / `navLabel` / `icon` |
| 页脚「站内导航」 | 内容文件的 `footerOrder` |
| 首页 / 下载 / 软件 / 新闻 / 一键安装 | `data/routes.json` |
| 使用技巧 / 常见问题的标题与说明 | `content/skills/_section.md`、`content/faq/_section.md` |
| 一键安装的版本 Tab | `content/docs/yjaz-v*.md` |
| 下载版本与镜像 | `data/downloads.json` |
| 软件包列表 | `data/software.json` |
| 站名 / SEO / 备案 / 外链 | `src/site.js` |
| 品牌配色、Markdown 排版 | `src/styles/global.css` |

---

## 老地址兼容

老站页面是 `xxx.htm`，已被外部链接和搜索引擎大量收录，重构后必须继续可访问。兼容分三层：

1. **路由 `alias`**：`/devel.htm`、`/allpackages.htm`、`/download-iso.htm` 等映射到新页面
   （见 `src/content/legacy.js` 的 `LEGACY_ALIASES`）。
2. **`.htm` 后缀兜底**：路由守卫统一去掉后缀，`/skills-tech.htm`、
   `/News/2024/20241006.htm` 这类地址也能正常打开。
3. **老锚点落到单篇**：`/skills#nodm` 会跳到 `/skills/autologin#nodm`（该锚点所属的单篇）。
4. **老首页页内锚点改跳独立页面**：老首页把整段安装教程放在首页，重构后拆成
   `/iso-install`、`/first-run`，因此 `/#partman`、`/#login` 这类「首页 + hash」由
   路由守卫按 `HOME_ANCHOR_ROUTES`（同样在 `src/content/legacy.js`）改跳过去。

预渲染会为这些老地址**单独产出静态文件**（如 `dist/devel.htm`），保证不经过 JS 也能直接命中内容；
其 `canonical` 指向新的规范路径，避免搜索引擎重复收录。

## 构建与部署

`npm run build` 依次执行：

1. `vite build` —— 客户端产物输出到 `dist/`
2. `vite build --ssr src/entry-server.js --outDir dist-ssr` —— SSR 产物
3. `node scripts/prerender.js` —— 逐路由渲染静态 HTML，并生成 `sitemap.xml`、`robots.txt`、`404.html`

`dist/` 是纯静态目录，可托管于任意静态服务器 / CDN。

### 部署要点

- **必须把目录请求映射到 `index.html`**：预渲染为每个路由生成 `<path>/index.html`，
  静态服务器需支持该映射（nginx 的 `try_files $uri $uri/ $uri/index.html`）。
- **404 页**：使用 `dist/404.html`。
- 可选：按 `deploy/nginx.conf.sample` 对老地址做 301，把权重集中到新 URL。

### EdgeOne 路由配置（`edgeone.json`）

站点是全量预渲染的 SSG 产物，路由靠 `edgeone.json` 声明：

| 配置 | 作用 |
| --- | --- |
| `rewrites` 里 21 条精确规则 | **目录请求映射 / 伪静态**：`/download` → `/download/index.html`，URL 不带 `.html` 后缀也返回静态 HTML |
| `rewrites` 里 5 条目录直通 | `/assets/`、`/images/`、`/atzlinux/`、`/doc/`、`/mirror/` 原样返回，不被任何规则改写 |
| `rewrites` 里 `/*/ ` → `/:splat/index.html` | 带尾斜杠的深层路径（如 `/skills/gpg/`）同样落到目录首页 |
| `headers` | `/assets/` 长缓存（文件名带哈希，一年 immutable）；`/images/` 一天 |
| `caches` | 边缘缓存时长：`/assets/` 一年、`/images/` 一周 |

**两点与参考项目不同，都是有意为之：**

1. **没有 `/*` → `/index.html` 的 SPA 兜底。** 本站是 SSG，产物里有 `404.html`，
   EdgeOne 会自动把它用作未命中路径的 404 页；若加 SPA 兜底，所有不存在的地址都会
   返回首页（200），产生软 404，反而害了 SEO。参考项目是纯 SPA + 客户端路由，才需要兜底。
2. **没有 `"caches": [{"source": "/*", "cacheTtl": 0}]`。** EdgeOne 在每次部署后会自动
   失效边缘缓存，因此静态站在边缘缓存 HTML 是安全的，不必逐个请求回源。

> 补充：EdgeOne Pages 本身就会把 `/xxx` 解析到 `/xxx/index.html`
> （实测：线上 `getdesk.top/windows` 返回的是预渲染页、canonical 指向自身，而该仓库并没有
> `edgeone.json`）。上面的精确规则是把这个行为显式写出来，便于日后调整；
> 深层路由（`/skills/<slug>`、`/news/<年>/<日期>` 等 100 多条）依赖平台自动解析，
> 不逐条列举 —— rewrites 上限是 100 条，也列不下。

配置文件按「部署根目录」读取，而流水线上传的是 `dist/`，所以
`scripts/pipeline-build.sh` 会在构建后把 `edgeone.json` 复制进 `dist/`。

### CNB 流水线部署到 EdgeOne Pages

推送到 `main` 即自动触发 `.cnb.yml` 流水线，两个阶段：

1. **build**（`scripts/pipeline-build.sh`）：`npm ci` → `npm run build`
   （客户端构建 → SSR 构建 → 预渲染 233 个页面，生成 `sitemap.xml` / `robots.txt` / `404.html`）
   → 复制 `edgeone.json` 进 `dist/` → 删除 `dist-ssr` 中间产物 →
   校验产物（必需文件齐全、页面数 ≥ 200、sitemap 条目 ≥ 100、8 个关键页面含自身 canonical
   与预渲染页壳、`edgeone.json` 的目录映射覆盖全部一级路由），任一不合格即中止。
2. **deploy-eopages**：`tencentcom/deploy-eopages` 镜像把 `dist/` 推送到
   EdgeOne Pages 项目 `atzlinux-website`。

与参考项目 getdesk/web 的差异：本站的 `data/*.json` 和正文都在本仓库里随提交更新，
没有外部数据源需要定期同步，因此**不设定时重建**，只保留 push 触发。

前置条件（部署前需在 CNB / 腾讯云侧配置一次）：

1. [EdgeOne 控制台](https://console.cloud.tencent.com/edgeone)创建 Pages 项目（Upload 类型），
   名称 **`atzlinux-website`**，绑定自定义域名；名称若不同，需同步改 `.cnb.yml` 里的 `-n` 参数。
2. 部署凭据复用 CNB 密钥仓库 `yanzhiming/getdesk/EO` 的 `getdesk-web.yml`
   （**密钥仓库**类型，令牌与 API 都读不到，只有流水线 `imports` 能引用）：

   ```yaml
   EO_SECRET: <EdgeOne API 令牌>
   VITE_API_BASE: ''   # 本站纯静态，用不到，忽略即可
   ```

   该文件在 deploy 阶段被 `imports` 引入，只用其中的 `EO_SECRET`；
   build 阶段不引入（最小权限）。

## 许可

本站分层授权，具体见各文件：

| 范围 | 许可 | 说明 |
| --- | --- | --- |
| 网站源代码<br>`src/`、`scripts/`、构建配置 | [MIT](./LICENSE) | 可自由使用、修改、再发布，保留版权声明即可 |
| 网站内容<br>`content/`、`public/images/` | [CC BY-NC-ND 4.0](./LICENSE-CONTENT) | 允许署名非商业转载，不允许演绎修改 |
| 《铜豌豆 Linux》安装脚本<br>`public/atzlinux/download/` | GPL-3.0 | 属于铜豌豆 Linux 项目本身，非本站代码 |

站点页脚展示的「网站版权协议 CC BY-NC-ND 4.0」即指第二行的网站内容部分。

第三方软件名称、图标与商标归各自权利人所有，本站仅作介绍与下载导航。

## 作者

- **Siem** — <yan@zhiming.xyz>
