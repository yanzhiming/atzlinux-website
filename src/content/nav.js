/**
 * 站点导航 / 分区元数据：全部从内容文件派生，不在代码里写死。
 *
 * 维护方式（只改 markdown 即可）：
 *   - 顶部导航：在内容文件 frontmatter 里加
 *       navOrder: 80            # 数字，越小越靠前；不写则不出现在导航
 *       navLabel: 参与开发       # 导航文字，默认用 title
 *       icon: fa-solid fa-code  # 导航图标
 *   - 页脚「站内导航」：加 `footerOrder: 30`（同样越小越靠前）
 *   - 用 Vue 组件承载的页面（首页/下载/软件/新闻）没有 md 文件，
 *     它们的导航项写在本文件顶部的 BUILTIN_PAGES 里
 *   - 分区（使用技巧/常见问题）的标题、图标、说明放在该分区目录的 `_section.md`
 *   - 一键安装的版本 Tab 来自 frontmatter 里带 `section: yjaz` 的文件
 *
 * 这样新增一个页面 = 新增一个 .md（带 navOrder），导航、页脚、
 * 预渲染路由、sitemap 都会自动跟着更新。
 */

import { docs, loadContent, docGroups } from './index.js';
import { loadSections, SECTION_META } from './sections.js';
import ROUTE_CONFIG from '../../data/routes.json';

/** 由 Vue 组件渲染、没有对应 markdown 的固定页面（可在 data/routes.json 里维护） */
const BUILTIN_PAGES = ROUTE_CONFIG.pages;

/** 所有可作为导航项的内容（markdown 内容页 + 固定页面） */
function navCandidates() {
  loadContent();
  loadSections();
  const list = BUILTIN_PAGES.map((x) => ({ ...x }));

  for (const doc of docs.values()) {
    if (doc.data.navOrder === undefined || doc.data.navOrder === '') continue;
    list.push({
      to: doc.route,
      label: doc.data.navLabel || doc.data.title,
      icon: doc.data.icon || 'fa-solid fa-circle-info',
      navOrder: Number(doc.data.navOrder),
      footerOrder: doc.data.footerOrder === undefined ? undefined : Number(doc.data.footerOrder),
      footerLabel: doc.data.navLabel || doc.data.title,
    });
  }

  // 分区（使用技巧 / 常见问题）也参与导航
  for (const [key, meta] of Object.entries(SECTION_META)) {
    if (meta.navOrder === undefined) continue;
    list.push({
      to: `/${key}`,
      label: meta.navLabel || meta.title,
      icon: meta.icon || 'fa-solid fa-circle-info',
      navOrder: Number(meta.navOrder),
      footerOrder: meta.footerOrder === undefined ? undefined : Number(meta.footerOrder),
      footerLabel: meta.navLabel || meta.title,
    });
  }
  return list;
}

const byOrder = (a, b) => a.navOrder - b.navOrder;

/** 顶部导航（App.vue 使用） */
export function navLinks() {
  return navCandidates()
    .filter((x) => Number.isFinite(x.navOrder))
    .sort(byOrder)
    .map(({ to, label, icon }) => ({ to, label, icon }));
}

/** 页脚「站内导航」（App.vue 使用） */
export function footerLinks() {
  return navCandidates()
    .filter((x) => Number.isFinite(x.footerOrder))
    .sort((a, b) => a.footerOrder - b.footerOrder)
    .map(({ to, label, icon, footerLabel }) => ({ to, label: footerLabel || label, icon }));
}

/**
 * 一键安装的版本 Tab：来自 frontmatter 带 `section: yjaz` 的内容文件。
 * 新增一个版本 = 复制一个 md、改 section/版本号/order，Tab 自动出现。
 */
export function yjazVersions() {
  loadContent();
  return [...docs.values()]
    .filter((d) => d.data.section === 'yjaz')
    .sort((a, b) => (a.data.order ?? 999) - (b.data.order ?? 999))
    .map((d) => ({
      key: `v${d.data.yjazVersion || d.data.slug.replace(/^yjaz-v?/, '')}`,
      slug: d.data.slug,
      label: d.data.navLabel || `${d.data.yjazVersion} 版本`,
      badge: d.data.badge || '',
      hint: d.data.debianBase || '',
    }));
}

/** 一键安装页的页头文案：取版本文件的公共说明 */
export function yjazPageMeta() {
  loadContent();
  const first = [...docs.values()].find((d) => d.data.section === 'yjaz');
  return {
    title: first?.data.pageTitle || '一键安装脚本',
    icon: first?.data.pageIcon || 'fa-solid fa-wand-magic-sparkles',
    desc:
      first?.data.pageDesc ||
      '已经在用 Debian 或 Debian 系发行版？用铜豌豆一键安装脚本，一次性装好常用 QQ、微信、WPS、中文字体等常用中文软件，请按你的 Debian 版本选择对应脚本。',
  };
}

/** 内容页分组（/docs 索引使用） */
export function contentGroups() {
  return [...docGroups().entries()]
    .map(([name, list]) => [name, list.filter((d) => !d.data.noindex)])
    .filter(([, list]) => list.length > 0);
}

export { SECTION_META };
