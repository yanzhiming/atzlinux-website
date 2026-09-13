/**
 * 分类内容（使用技巧 / 常见问题）装载
 *
 * 这两类内容原来是两三个超长页面（skills 262 行、skills-tech 624 行、faq 469 行），
 * 用户进来看到的是一整篇长文，既难浏览也不好定位。现在拆成「列表页 + 单篇详情页」：
 *
 *   content/skills/<slug>.md  ->  /skills/<slug>    列表页 /skills
 *   content/faq/<slug>.md     ->  /faq/<slug>       列表页 /faq
 *
 * 源文件目录与 URL 前缀一致，便于对照维护。
 *
 * frontmatter 字段：
 *   title       问题/技巧标题（必填，列表页与详情页都用它）
 *   description 一句话说明，显示在列表卡片上（必填，也是 meta description）
 *   category    分类名，列表页用它分组与筛选
 *   icon        Font Awesome 类名，卡片左侧图标
 *   order       列表内排序，越小越靠前
 *   updated     最后更新日期（可选）
 *
 * 兼容：正文里的老锚点（`## 标题 #anchor`）仍由 markdown 管线处理，
 * 详情页因此也能响应 #anchor 形式的页内定位。
 */
import { parseDoc } from './markdown.js';

const skillFiles = import.meta.glob('/content/skills/*.md', { eager: true, query: '?raw', import: 'default' });
const faqFiles = import.meta.glob('/content/faq/*.md', { eager: true, query: '?raw', import: 'default' });

/**
 * 分区元数据：从 `content/<分区>/_section.md` 的 frontmatter 读取，
 * 不再写死在代码里。新增分区 = 新建目录 + 一个 _section.md + 若干条目文件。
 *
 * frontmatter 字段：title / description / icon / navOrder / navLabel / footerOrder
 */
const sectionMetaFiles = import.meta.glob('/content/*/_section.md', {
  eager: true,
  query: '?raw',
  import: 'default',
});

function buildSectionMeta() {
  const out = {};
  for (const [path, raw] of Object.entries(sectionMetaFiles)) {
    const key = path.split('/').slice(-2)[0];
    const { data } = parseDoc(raw, path);
    out[key] = {
      key,
      base: `/${key}`,
      label: data.navLabel || data.title || key,
      title: data.title || key,
      icon: data.icon || 'fa-solid fa-circle-info',
      desc: data.description || '',
      navOrder: data.navOrder === undefined || data.navOrder === '' ? undefined : Number(data.navOrder),
      navLabel: data.navLabel,
      footerOrder:
        data.footerOrder === undefined || data.footerOrder === '' ? undefined : Number(data.footerOrder),
    };
  }
  return out;
}

/** 分区元数据（skills / faq / ...），由 _section.md 派生 */
export const SECTION_META = buildSectionMeta();

/** 兼容旧引用：SECTIONS 即 SECTION_META */
export const SECTIONS = SECTION_META;

/** skills: slug -> item */
export const skills = new Map();
/** faq: slug -> item */
export const faq = new Map();

let ready = false;

function build(files, section) {
  const map = new Map();
  for (const [path, raw] of Object.entries(files)) {
    // 以下划线开头的文件是分区元数据（_section.md）等非条目文件，跳过
    const base = path.split('/').pop();
    if (base.startsWith('_')) continue;
    const item = parseDoc(raw, path);
    const slug = item.data.slug;
    if (!item.data.title) {
      throw new Error(`[content] ${path} 缺少 frontmatter 字段 title`);
    }
    if (!item.data.description) {
      throw new Error(`[content] ${path} 缺少 frontmatter 字段 description（列表页卡片需要）`);
    }
    if (map.has(slug)) {
      throw new Error(`[content] ${section.label} slug 重复：${slug}（${path}）`);
    }
    item.route = `${section.base}/${slug}`;
    item.section = section.key;
    map.set(slug, item);
  }
  return map;
}

export function loadSections() {
  if (ready) return { skills, faq };
  // 注意：不能用 Object.assign(map, otherMap) —— Object.assign 只复制自有可枚举属性，
  // Map 的条目不在自有属性上，那样写是静默空操作，会导致两个 Map 恒为空。
  for (const [k, v] of build(skillFiles, SECTION_META.skills)) skills.set(k, v);
  for (const [k, v] of build(faqFiles, SECTION_META.faq)) faq.set(k, v);
  ready = true;
  return { skills, faq };
}

/** 取某个分区的全部条目（按 order 排序） */
export function sectionList(sectionKey) {
  loadSections();
  const map = sectionKey === 'faq' ? faq : skills;
  return [...map.values()].sort((a, b) => {
    const oa = a.data.order ?? 9999;
    const ob = b.data.order ?? 9999;
    if (oa !== ob) return oa - ob;
    return String(a.data.title).localeCompare(String(b.data.title), 'zh-Hans-CN');
  });
}

/** 按分类归组，用于列表页分组与筛选下拉 */
export function sectionCategories(sectionKey) {
  const groups = new Map();
  for (const item of sectionList(sectionKey)) {
    const c = item.data.category || '其它';
    if (!groups.has(c)) groups.set(c, []);
    groups.get(c).push(item);
  }
  return groups;
}

/** 取单篇 */
export function getSectionItem(sectionKey, slug) {
  loadSections();
  const map = sectionKey === 'faq' ? faq : skills;
  return map.get(slug);
}

/** 首页「最新动态」之类需要跨分区取内容时可用的总数 */
export function sectionCount(sectionKey) {
  return sectionList(sectionKey).length;
}

/**
 * 锚点名 -> { section, slug }，覆盖两类锚点：
 *   1. 条目自身的 slug（`/skills#grubcfg` -> `/skills/grubcfg`）
 *   2. 条目内部的子节显式锚点（`/skills#nodm` -> `/skills/autologin#nodm`）
 *
 * 老站的技巧页是「一篇长文 + 页内锚点」，拆成单篇后这些锚点必须继续可用，
 * 否则 `/skills.htm#nodm`、`/faq.htm#sudo` 这类被外部引用的地址会落到列表页顶部。
 * 子节锚点从正文标题尾部的 `#anchor` 写法里提取（与渲染管线同一套约定）。
 */
let anchorIndexCache = null;

export function anchorIndex(sectionKey) {
  if (!anchorIndexCache) anchorIndexCache = new Map();
  if (anchorIndexCache.has(sectionKey)) return anchorIndexCache.get(sectionKey);

  const index = new Map();
  for (const item of sectionList(sectionKey)) {
    // 条目自身：/skills#grubcfg
    if (!index.has(item.data.slug)) {
      index.set(item.data.slug, { section: sectionKey, slug: item.data.slug, frag: '' });
    }
    // 子节显式锚点
    for (const line of String(item.body).split(/\r?\n/)) {
      const m = /^#{1,6}[ \t]+(.+?)[ \t]*$/.exec(line);
      if (!m) continue;
      const a = /\s+#([A-Za-z0-9_-]+)\s*$/.exec(m[1]);
      if (!a) continue;
      const name = a[1];
      if (!index.has(name)) {
        index.set(name, { section: sectionKey, slug: item.data.slug, frag: name });
      }
    }
  }
  anchorIndexCache.set(sectionKey, index);
  return index;
}
