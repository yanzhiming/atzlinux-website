/**
 * 内容装载：把 content/ 下的 Markdown 在构建期解析为结构化数据。
 *
 * 目录约定
 *   content/docs/<slug>.md              普通内容页（路由 /<slug>，另有 legacy 别名）
 *   content/news/<year>/<YYYYMMDD>.md   新闻页（路由 /news/<year>/<YYYYMMDD>）
 *
 * frontmatter 字段（docs）
 *   title       页面标题（必填）
 *   description 页面描述，用于 meta / 卡片摘要
 *   group       导航分组名，用于内容页侧栏归组
 *   order       分组内排序，越小越靠前
 *   toc         是否显示右侧页内目录，默认 true
 *   draft       为 true 时不生成路由
 *
 * frontmatter 字段（news）
 *   title       新闻标题（必填）
 *   date        发布日期 YYYY-MM-DD（必填，缺失时由文件名推导）
 *   summary     摘要，用于列表页
 *   author      作者（可选）
 *   tag         分类标签（可选）
 */
import { parseDoc } from './markdown.js';

const docFiles = import.meta.glob('/content/docs/*.md', { eager: true, query: '?raw', import: 'default' });
const newsFiles = import.meta.glob('/content/news/*/*.md', { eager: true, query: '?raw', import: 'default' });

/** slug -> 文档对象 */
export const docs = new Map();
/** 'YYYYMMDD' -> 新闻对象 */
export const news = new Map();
/** 年份（字符串）-> 该年新闻数组（按日期倒序） */
export const newsByYear = new Map();
/** 全部新闻，按日期倒序 */
export const newsList = [];

let ready = false;

/** 把 YYYYMMDD 或 YYYY-MM-DD 统一为 YYYY-MM-DD */
function normalizeDate(value, fallback = '') {
  const s = String(value || fallback || '').replace(/[^\d]/g, '');
  if (s.length !== 8) return '';
  return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
}

/** 解析一次全部内容；重复调用直接返回缓存 */
export function loadContent() {
  if (ready) return { docs, news, newsByYear, newsList };

  for (const [path, raw] of Object.entries(docFiles)) {
    const doc = parseDoc(raw, path);
    if (doc.data.draft) continue;
    if (!doc.data.title) {
      throw new Error(`[content] ${path} 缺少 frontmatter 字段 title`);
    }
    if (docs.has(doc.data.slug)) {
      throw new Error(`[content] 文档 slug 重复：${doc.data.slug}（${path}）`);
    }
    doc.route = `/${doc.data.slug}`;
    docs.set(doc.data.slug, doc);
  }

  for (const [path, raw] of Object.entries(newsFiles)) {
    const doc = parseDoc(raw, path);
    // 路径形如 /content/news/2024/20241006.md
    const parts = path.split('/');
    const fileYear = parts[parts.length - 2];
    const fileDate = parts[parts.length - 1].replace(/\.md$/, '');
    const date = normalizeDate(doc.data.date, fileDate) || normalizeDate('', fileDate);
    if (!doc.data.title) {
      throw new Error(`[content] ${path} 缺少 frontmatter 字段 title`);
    }
    if (!date) {
      throw new Error(`[content] ${path} 无法确定发布日期，请检查文件名或 date 字段`);
    }
    const key = date.replace(/-/g, '');
    if (news.has(key)) {
      throw new Error(`[content] 新闻日期重复：${key}（${path}）`);
    }
    const year = doc.data.year ? String(doc.data.year) : fileYear || date.slice(0, 4);
    const item = {
      ...doc,
      date,
      year,
      key,
      route: `/news/${year}/${key}`,
    };
    news.set(key, item);
    if (!newsByYear.has(year)) newsByYear.set(year, []);
    newsByYear.get(year).push(item);
    newsList.push(item);
  }

  newsList.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  for (const list of newsByYear.values()) {
    list.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  }

  ready = true;
  return { docs, news, newsByYear, newsList };
}

/** 按 slug 取文档，缺失返回 undefined */
export function getDoc(slug) {
  loadContent();
  return docs.get(slug);
}

/** 按 YYYYMMDD 取新闻，缺失返回 undefined */
export function getNews(key) {
  loadContent();
  return news.get(String(key).replace(/[^\d]/g, ''));
}

/** 每年的新闻数量统计（用于归档侧栏） */
export function newsYears() {
  loadContent();
  return [...newsByYear.keys()].sort((a, b) => Number(b) - Number(a));
}

/** 内容页分组（用于 /docs 索引与侧栏） */
export function docGroups() {
  loadContent();
  const groups = new Map();
  for (const doc of docs.values()) {
    const g = doc.data.group || '其它';
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(doc);
  }
  for (const list of groups.values()) {
    list.sort((a, b) => {
      const oa = a.data.order ?? 999;
      const ob = b.data.order ?? 999;
      if (oa !== ob) return oa - ob;
      return a.data.title.localeCompare(b.data.title, 'zh-Hans-CN');
    });
  }
  return groups;
}
