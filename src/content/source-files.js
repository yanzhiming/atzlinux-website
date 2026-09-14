/**
 * 列出 content/ 下的 Markdown 源文件（含原文），供 /editor 的「本站内容」选择再编辑。
 *
 * 这些文件本来就被 src/content/index.js 与 sections.js 以 `?raw` 方式装进包里，
 * 这里用同样的 glob 再取一次，Vite 会复用同一份模块，不会把原文多打包一份。
 */

const files = import.meta.glob('/content/**/*.md', { eager: true, query: '?raw', import: 'default' });

/** 从原文里取一个 frontmatter 字段（只用来列标题，不做完整解析） */
function frontmatterField(raw, name) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(raw);
  if (!m) return '';
  const line = m[1].split(/\r?\n/).find((l) => l.startsWith(name + ':'));
  if (!line) return '';
  return line
    .slice(name.length + 1)
    .trim()
    .replace(/^["']|["']$/g, '');
}

/** 列表排序：按内容类型分组，新闻新→旧，其余按文件名 */
const KIND_ORDER = {
  docs: 0,
  news: 1,
  skills: 2,
  faq: 3,
  skills_section: 4,
  faq_section: 5,
};

/** 目录 → 中文名（编辑器文件树里显示「中文名 + 目录名」） */
export const DIR_LABELS = {
  'content/docs': '普通页面',
  'content/news': '新闻',
  'content/skills': '使用技巧',
  'content/faq': '常见问题',
};

/** 目录显示名：已知目录用映射，新闻年份目录显示成「2026 年」，其余用原名 */
export function dirLabel(path, name) {
  if (DIR_LABELS[path]) return DIR_LABELS[path];
  if (/^\d{4}$/.test(name)) return `${name} 年`;
  return name;
}

/** 目录在树里的排序键（与内容类型顺序一致：页面 → 新闻 → 技巧 → 问题） */
export const DIR_ORDER = { docs: 0, news: 1, skills: 2, faq: 3 };

/**
 * @returns {Array<{ file: string, raw: string, kind: string, slug: string, route: string, title: string }>}
 *   file 形如 content/docs/makeusb.md；kind 对应编辑器里的内容类型键
 */
export function listSourceFiles() {
  const out = [];
  for (const [key, raw] of Object.entries(files)) {
    const file = key.replace(/^\//, '');
    const parts = file.split('/');
    const dir = parts[1];
    const base = parts[parts.length - 1].replace(/\.md$/, '');
    const isSection = base === '_section';

    let kind = dir;
    let slug = base;
    let route = `/${base}`;

    if (dir === 'news') {
      kind = 'news';
      route = `/news/${parts[2]}/${base}`;
    } else if (isSection) {
      kind = `${dir}_section`;
      slug = '';
      route = `/${dir}`;
    } else if (dir !== 'docs') {
      route = `/${dir}/${base}`;
    }

    out.push({
      file,
      raw,
      kind,
      slug,
      route,
      title: frontmatterField(raw, 'title') || base,
      // 这几个字段用于「按分类排序」
      category: frontmatterField(raw, 'category'),
      group: frontmatterField(raw, 'group'),
      order: Number(frontmatterField(raw, 'order')) || 0,
      date: frontmatterField(raw, 'date') || (dir === 'news' ? base : ''),
    });
  }

  return out.sort((a, b) => {
    const k = (KIND_ORDER[a.kind] ?? 9) - (KIND_ORDER[b.kind] ?? 9);
    if (k !== 0) return k;
    // 新闻按文件倒序（新的在前），其余按文件名正序
    return a.kind === 'news' ? b.file.localeCompare(a.file) : a.file.localeCompare(b.file);
  });
}
