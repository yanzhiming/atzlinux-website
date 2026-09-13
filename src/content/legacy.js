/**
 * 老站地址兼容表
 *
 * 老站是「页面名.htm」形式：/devel.htm、/allpackages.htm、/News/2024/20241006.htm。
 * 外链与搜索引擎已收录这些地址，重构后必须继续可访问，否则会大面积 404。
 *
 * 兼容策略（从强到弱）：
 *  1. LEGACY_ALIASES：老地址在路由上用 alias 指向同一组件，是最完整的兼容，
 *     预渲染时也会为这些地址单独产出静态文件（见 scripts/prerender.js）。
 *  2. 路由守卫统一规范化：`/xxx.htm` 去掉后缀、`/News/...` 改为小写，
 *     见 src/router/index.js 的 beforeEach。这覆盖了绝大多数老地址。
 *  3. 老锚点落到单篇：内容拆分为单篇后，`/skills#grubcfg` 会跳到 `/skills/grubcfg`，
 *     `/faq#sudo` 跳到 `/faq/sudo`（仅在该 slug 存在时）。
 *  4. 老站的 SSI 片段（header.htm、footer.htm、meta.htm、cd-header.htm 等）
 *     本来就不是可访问的独立页面，不做映射。
 */

/**
 * 老站首页的页内锚点 -> 新地址。
 *
 * 老首页把「进入铜豌豆 Linux 的世界」整段安装教程放在首页，重构后拆成独立页面
 * （/iso-install、/first-run），因此 `https://www.atzlinux.com/#partman` 这类
 * 「首页 + hash」的老链接需要改跳，否则只会落在新首页顶部。
 *
 * 只处理 path 为 `/` 的 hash，不影响内容页自身的页内锚点。
 */
export const HOME_ANCHOR_ROUTES = {
  'install-prepare': '/iso-install#install-prepare',
  biosefi: '/iso-install#biosefi',
  secureboot: '/iso-install#secureboot',
  disksize: '/iso-install#disksize',
  partman: '/iso-install#partman',
  swap: '/iso-install#swap',
  'install-net': '/iso-install#install-net',
  login: '/first-run#login',
  user: '/first-run#user',
  makeusb: '/makeusb#makeusb',
};

/** 老地址 -> 规范路径 */
export const LEGACY_ALIASES = {
  /* ---------- 首页的历史版本 ---------- */
  '/index.htm': '/',
  '/index-v10.htm': '/',
  '/index-v11.htm': '/',

  /* ---------- 下载 ---------- */
  '/download-iso.htm': '/download',
  '/download.htm': '/download',
  '/iso-type.htm': '/iso-type',
  '/makeusb.htm': '/makeusb',

  /* ---------- 软件列表的各架构/版本变体，统一收口到 /software ---------- */
  '/allpackages.htm': '/software',
  '/software.htm': '/software',
  '/allpackages-ecosystem.htm': '/software',
  '/allpackages-arch-index.htm': '/software',
  '/allpackages-add-store.htm': '/software',
  '/allpackages-add-store-v12.htm': '/software',
  '/allpackages-add-apt-source-v11.htm': '/software',
  '/allpackages-add-apt-source-v12.htm': '/software',
  '/allpackages-install-packages.htm': '/software',
  '/allpackages-x86_64.htm': '/software',
  '/allpackages-x86_64-v11.htm': '/software',
  '/allpackages-x86_64-v12.htm': '/software',
  '/allpackages-aarch64.htm': '/software',
  '/allpackages-v10.htm': '/software',
  '/allpackages-news-v10.htm': '/software',
  '/allpackages-news-v11.htm': '/software',
  '/allpackages-news-v11-history.htm': '/software',
  '/allpackages-news-v12.htm': '/software',

  /* ---------- 一键安装 ---------- */
  // 11 与 12 版本合并为一个 Tab 页，各自的老地址落到对应 Tab
  '/yjaz.htm': '/yjaz',
  '/yjaz-v11.htm': '/yjaz#v11',
  '/yjaz-v12.htm': '/yjaz#v12',
  '/yjaz-arch-index.htm': '/yjaz',
  '/yjaz-v10.htm': '/yjaz',

  /* ---------- 新闻 ---------- */
  '/News/index.htm': '/news',
  '/News/index-old.htm': '/news',
  '/news.htm': '/news',

  /* ---------- 使用技巧 / 常见问题 ---------- */
  // 老站把技巧与问答放在三篇长文里，新站拆成「列表页 + 单篇」，
  // 这些老地址统一落到列表页；带锚点的老链接由路由守卫再跳到对应单篇。
  '/skills.htm': '/skills',
  '/skills-tech.htm': '/skills',
  // 老站内容里出现过去掉 .htm 的写法（/skills-tech#jigdo），一并兜底
  '/skills-tech': '/skills',
  '/skills-apng.htm': '/skills',
  '/faq.htm': '/faq',

  /* ---------- 参与开发 / 文档 ---------- */
  '/devel.htm': '/devel',
  '/devel-doc.htm': '/devel',
  '/docs.htm': '/docs',

  /* ---------- 捐赠 ---------- */
  '/juanzeng-note.htm': '/juanzeng',
};

/**
 * 内容页 slug 的额外别名（老站用不同文件名承载同一栏目时使用）。
 * 例：内容文件命名为 devel.md，但老地址 /devel-doc.htm 仍要能落到它上面。
 */
export const LEGACY_DOC_SLUGS = {
  'devel-doc': 'devel',
};

/** 按规范路径取别名列表 */
export function aliasesFor(route) {
  return Object.entries(LEGACY_ALIASES)
    .filter(([, target]) => target === route)
    .map(([legacy]) => legacy);
}

/** 去掉老站 .htm / .html 后缀 */
export function stripHtm(slug) {
  return String(slug || '').replace(/\.html?$/i, '');
}

/**
 * 把老地址规范化为当前站点的实际路由路径。
 *
 * 与 src/router/index.js 的 beforeEach 守卫保持同一套规则（那里负责浏览器端跳转，
 * 这里负责构建期预渲染时直接渲染正确内容，避免生成一个只有重定向的空壳页）：
 *   /index.htm        -> /
 *   /devel.htm        -> /devel
 *   /skills-apng.htm  -> /skills-apng（不存在时由路由兜底到 404，属预期）
 *   /News/2024/x.htm  -> /news/2024/x
 */
export function normalizeLegacyPath(path) {
  let p = stripHtm(path) || '/';
  if (p === '/index' || p === '') p = '/';
  if (p.startsWith('/News/')) p = '/news/' + p.slice('/News/'.length);
  return p.replace(/\/+$/, '') || '/';
}

/**
 * 老地址 -> 应渲染的规范路由路径。
 * 显式别名表里登记过的优先用它，其余按通用规则推导。
 */
export function legacyTargetRoute(legacy) {
  const explicit = LEGACY_ALIASES[legacy];
  if (explicit) return explicit;
  return normalizeLegacyPath(legacy);
}
