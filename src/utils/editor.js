/**
 * 站点 Markdown 编辑器：内容类型定义 + frontmatter 读写 + 组合式函数。
 *
 * 页面视图在 src/views/Editor.vue，那边只管渲染；所有状态与行为都由这里的
 * useEditor() 提供 —— 用 ref / computed 驱动，不再按 id 去操作 DOM。
 *
 * 预览调用站点自己的渲染管线（src/content/markdown.js），所以右侧看到的效果
 * 与线上一致：提示块、折叠区、锚点、代码块工具条都是真的。
 */
import { ref, reactive, computed, watch } from 'vue';
import { renderMarkdown } from '../content/markdown.js';
import { copyText } from './clipboard.js';
import { listSourceFiles, dirLabel, DIR_ORDER } from '../content/source-files.js';

/* ============================================================
 * 一、数据：图标、取值集合、字段定义、内容类型
 * ============================================================ */

export const FA_ICONS = [
  'fa-solid fa-file-lines',
  'fa-solid fa-circle-info',
  'fa-solid fa-book',
  'fa-solid fa-box-open',
  'fa-solid fa-code',
  'fa-solid fa-compact-disc',
  'fa-solid fa-download',
  'fa-solid fa-hard-drive',
  'fa-solid fa-usb',
  'fa-solid fa-desktop',
  'fa-solid fa-laptop',
  'fa-solid fa-microchip',
  'fa-solid fa-plug',
  'fa-solid fa-server',
  'fa-solid fa-shield-halved',
  'fa-solid fa-key',
  'fa-solid fa-wifi',
  'fa-solid fa-print',
  'fa-solid fa-image',
  'fa-solid fa-font',
  'fa-solid fa-music',
  'fa-solid fa-video',
  'fa-solid fa-comment',
  'fa-solid fa-gift',
  'fa-solid fa-users',
  'fa-solid fa-lightbulb',
  'fa-regular fa-newspaper',
  'fa-regular fa-circle-question',
  'fa-regular fa-address-book',
];

export const DOC_GROUPS = ['入门', '软件', '项目', '支持'];
export const SKILL_CATEGORIES = ['系统设置', '系统与内核', 'GPG 与加密', '图片处理'];
export const FAQ_CATEGORIES = ['安装与版本', '系统使用', '软件包与系统维护', '项目与版权'];

/** 字段定义：hint 会显示在输入框下面 */
export const FIELD = {
  title: { label: '标题', type: 'text', required: true, hint: '页面标题。用于浏览器标签、导航、列表卡片。' },
  description: {
    label: '描述',
    type: 'textarea',
    hint: 'meta description，同时显示在 /docs 索引卡片上。写一句话让人一眼能挑出这篇。',
  },
  group: { label: '分组', type: 'select', options: DOC_GROUPS, hint: '决定它出现在 /docs 索引的哪个分组里。' },
  order: { label: '组内排序', type: 'number', hint: '数字越小越靠前；同组内排序用。' },
  icon: { label: '图标', type: 'icon', hint: 'Font Awesome 类名，导航、卡片、列表都用它。' },
  category: { label: '分类', type: 'combo', hint: '列表页按它分组。填一个新分类名会自动生成新分组，不用改代码。' },
  date: { label: '发布日期', type: 'text', hint: '新闻用，格式 YYYY-MM-DD；文件名里的 8 位日期要跟它一致。' },
  summary: { label: '摘要', type: 'textarea', hint: '新闻列表页的摘要，一句话说明这次更新。' },
  tag: { label: '标签', type: 'text', hint: '可选。新闻列表页会显示成标签，例如「版本发布」。' },
  author: { label: '作者', type: 'text', hint: '可选。' },
  navOrder: {
    label: '导航顺序',
    type: 'number',
    hint: '顶部导航顺序；不写就不出现在导航里（页面照样能访问、照样进 /docs 索引）。',
  },
  navLabel: { label: '导航文字', type: 'text', hint: '不写则用标题。' },
  footerOrder: { label: '页脚顺序', type: 'number', hint: '页脚「站内导航」顺序；不写则不出现在页脚。' },
  toc: { label: '页内目录', type: 'bool', hint: '留空＝默认显示右侧「本页目录」；选 false 关闭。' },
  slug: { label: '自定义 slug', type: 'text', hint: '覆盖由文件名推导的路由，少用。' },
  noindex: {
    label: '不单独成页',
    type: 'bool',
    hint: '留空＝正常成页；选 true 表示只给别的页面提供数据（如一键安装的版本内容）。',
  },
  updated: { label: '更新日期', type: 'text', hint: '可选。显示在页面信息里，格式 YYYY-MM-DD。' },
};

/** 内容类型：决定目录、字段与命名规则 */
export const KINDS = {
  docs: {
    label: '普通页面（content/docs）',
    short: '普通页面',
    fields: ['title', 'description', 'group', 'order', 'icon'],
    optional: ['navOrder', 'navLabel', 'footerOrder', 'toc', 'slug', 'noindex', 'updated'],
    dir: () => 'content/docs/',
    file: (s) => `${s.slug || '<slug>'}.md`,
    route: (s) => `/${s.slug || '<slug>'}`,
    hint: '页面会出现在 /docs 文档索引里；写了 navOrder 才会进顶部导航。',
    bodyStart: '## 第一个小节\n\n正文…\n',
  },
  news: {
    label: '新闻（content/news/<年>/）',
    short: '新闻',
    fields: ['title', 'date', 'summary'],
    optional: ['tag', 'author'],
    dir: (s) => `content/news/${(s.date || '').slice(0, 4) || '<年>'}/`,
    file: (s) => `${(s.date || '').replaceAll('-', '') || '<YYYYMMDD>'}.md`,
    route: (s) =>
      `/news/${(s.date || '').slice(0, 4) || '<年>'}/${(s.date || '').replaceAll('-', '') || '<YYYYMMDD>'}`,
    hint: '文件名必须是 8 位日期；新闻列表、年份归档、首页「最新动态」都会自动更新。',
    bodyStart: '正文…\n',
  },
  skills: {
    label: '使用技巧（content/skills）',
    short: '使用技巧',
    fields: ['title', 'description', 'category', 'icon', 'order'],
    optional: ['updated'],
    dir: () => 'content/skills/',
    file: (s) => `${s.slug || '<slug>'}.md`,
    route: (s) => `/skills/${s.slug || '<slug>'}`,
    hint: '「列表页 + 单篇」结构：用 slug 作为文件名，列表页按 category 分组。',
    bodyStart: '答案正文…\n',
  },
  faq: {
    label: '常见问题（content/faq）',
    short: '常见问题',
    fields: ['title', 'description', 'category', 'icon', 'order'],
    optional: ['updated'],
    dir: () => 'content/faq/',
    file: (s) => `${s.slug || '<slug>'}.md`,
    route: (s) => `/faq/${s.slug || '<slug>'}`,
    hint: '和「使用技巧」一样是列表 + 单篇结构；老地址 /faq#xxx 会自动打开对应单篇。',
    bodyStart: '答案正文…\n',
  },
  skills_section: {
    label: '使用技巧·分区元数据（_section.md）',
    short: '使用技巧分区',
    fields: ['title', 'description', 'icon'],
    optional: ['navOrder', 'navLabel', 'footerOrder'],
    dir: () => 'content/skills/',
    file: () => '_section.md',
    route: () => '/skills',
    hint: '只改一次：列表页顶部的标题、图标、说明和导航配置。下划线开头的文件不会被当成内容条目。',
    fixed: true,
    bodyStart: '',
  },
  faq_section: {
    label: '常见问题·分区元数据（_section.md）',
    short: '常见问题分区',
    fields: ['title', 'description', 'icon'],
    optional: ['navOrder', 'navLabel', 'footerOrder'],
    dir: () => 'content/faq/',
    file: () => '_section.md',
    route: () => '/faq',
    hint: '只改一次：列表页顶部的标题、图标、说明和导航配置。',
    fixed: true,
    bodyStart: '',
  },
};

/** 正文工具栏：插入站点支持的写法 */
export const SNIPPETS = [
  { label: '二级标题', icon: 'fa-solid fa-h2', block: '## 标题' },
  { label: '三级标题', icon: 'fa-solid fa-h3', block: '### 小节' },
  {
    label: '带锚点标题',
    icon: 'fa-solid fa-link',
    block: '## 标题 #anchor',
    hint: '生成 id="anchor"，老地址 /skills#anchor 会自动定位到这里',
  },
  { label: '粗体', icon: 'fa-solid fa-bold', wrap: ['**', '**'], sample: '粗体' },
  { label: '行内代码', icon: 'fa-solid fa-code', wrap: ['`', '`'], sample: 'ls -l' },
  { label: '代码块', icon: 'fa-solid fa-terminal', block: '```bash\n命令\n```', hint: '自动带语言标签和复制按钮' },
  { label: '链接', icon: 'fa-solid fa-link', wrap: ['[', '](https://)', ']'], sample: '文字' },
  { label: '图片', icon: 'fa-regular fa-image', block: '![说明](/images/<host>/<路径>)', hint: '本地路径，见「图片助手」' },
  {
    label: '图标图片',
    icon: 'fa-solid fa-icons',
    block: '<img class="md-icon" src="/images/…" alt="说明">',
    hint: '原图很大、只想当图标用时',
  },
  { label: '无序列表', icon: 'fa-solid fa-list-ul', block: '- 条目一\n- 条目二' },
  { label: '有序列表', icon: 'fa-solid fa-list-ol', block: '1. 第一步\n2. 第二步' },
  { label: '表格', icon: 'fa-solid fa-table', block: '| 项 | 说明 |\n| --- | --- |\n| A | B |' },
  {
    label: '提示',
    icon: 'fa-solid fa-circle-info',
    block: '::: tip 小提示\n提示内容\n:::',
    hint: '另有 note / warning / danger',
  },
  {
    label: '折叠区',
    icon: 'fa-solid fa-square-caret-down',
    block: '<details class="md-details">\n<summary>展开查看</summary>\n\n收起的内容\n\n</details>',
  },
  { label: '横向条目', icon: 'fa-solid fa-grip', block: '::: list\n- QQ\n- 微信\n:::', hint: '适合软件包这类短条目' },
  { label: '分隔线', icon: 'fa-solid fa-minus', block: '---' },
];

export const CHEATS = [
  ['提示块', '::: tip 小提示 / note / warning / danger … :::'],
  ['折叠区', '<details class="md-details"><summary>标题</summary>…</details>'],
  ['横向条目', '::: list … :::'],
  ['页内锚点', '## 标题 #anchor'],
  ['图标图片', '<img class="md-icon" src="/images/…" alt="">'],
];

/* ============================================================
 * 二、frontmatter 读写
 * ============================================================ */

/** 需要加引号的 YAML 值：含冒号、井号、引号 */
function yamlValue(v) {
  const s = String(v ?? '').trim();
  if (s === '') return '';
  if (/^[\d.]+$/.test(s) || /^(true|false)$/.test(s)) return s;
  if (/[:#'"]/.test(s)) return `"${s.replaceAll('"', '\\"')}"`;
  return s;
}

/**
 * 按类型拼出 frontmatter（空值不写；bool 只在关闭时写 false）。
 *
 * @param {string} kindKey
 * @param {object} values
 * @param {string[]} [extraLines] 编辑器字段表之外的原始行，原样带回。
 *   content/docs/yjaz-v1*.md 这类数据文件带有 yjazVersion / architectures 等自定义字段，
 *   不保留的话「载入 → 输出」会把它们弄丢。
 */
export function buildFrontmatter(kindKey, values, extraLines = []) {
  const kind = KINDS[kindKey] || KINDS.docs;
  const lines = [];
  for (const name of [...kind.fields, ...(kind.optional || [])]) {
    const def = FIELD[name] || {};
    const raw = values[name];
    if (def.type === 'bool') {
      // true / false 都照写；留空表示「不写这个字段」（如 toc 默认显示、noindex 默认成页）
      if (raw === 'true' || raw === 'false') lines.push(`${name}: ${raw}`);
      continue;
    }
    const v = yamlValue(raw);
    if (v !== '') lines.push(`${name}: ${v}`);
  }
  for (const line of extraLines) lines.push(line);
  return `---\n${lines.join('\n')}\n---\n`;
}

/**
 * 从 frontmatter 原始行里挑出「编辑器不负责重新生成」的行，原样保留：
 *  - 字段表之外的字段（如 yjaz 数据文件的 architectures、pageTitle）
 *  - bool 字段但值不是 true/false 的（编辑器没法用三态下拉表达，留着原文更安全）
 */
export function extraFrontmatterLines(lines = [], values = {}, kindKey = '') {
  const kind = KINDS[kindKey];
  const known = kind ? new Set([...kind.fields, ...(kind.optional || [])]) : null;
  return lines.filter((l) => {
    const k = /^([A-Za-z][\w-]*)\s*:/.exec(l);
    if (!k) return false;
    const def = FIELD[k[1]];
    if (!def) return true; // 字段表之外的
    if (known && !known.has(k[1])) return true; // 有定义，但不归当前类型管，别弄丢
    if (def.type === 'bool') {
      const v = values[k[1]];
      return v !== 'true' && v !== 'false';
    }
    return false;
  });
}

/** 解析已有文件的 frontmatter，返回 { values, body } */
export function parseFrontmatter(text) {
  const src = String(text || '');
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(src);
  const values = {};
  if (!m) return { values, body: src, lines: [] };
  const lines = m[1].split(/\r?\n/);
  for (const line of lines) {
    const kv = /^([A-Za-z][\w-]*)\s*:\s*(.*)$/.exec(line);
    if (!kv) continue;
    let v = kv[2].trim();
    if (v.startsWith('"') || v.startsWith("'")) {
      if (v.endsWith(v[0])) v = v.slice(1, -1);
    } else {
      // 未加引号的标量：YAML 规定「空格 + #」之后是注释，要丢掉
      // （content/docs/yjaz-v12.md 就写了 `noindex: true    # 由 /yjaz 页面承载`）
      v = v.replace(/\s+#.*$/, '').trim();
    }
    values[kv[1]] = v;
  }
  return { values, body: src.slice(m[0].length), lines };
}

/**
 * 从 frontmatter 猜内容类型。
 * group / date 是唯一的，能直接判定；skills 与 faq 字段结构完全一样，
 * 光看头部字段分不出来，这时沿用用户当前选的类型。
 */
export function guessKind(values, fallback = 'docs') {
  if (values.group) return 'docs';
  if (values.date && !values.category) return 'news';
  if (values.category) return fallback === 'faq' ? 'faq' : 'skills';
  return fallback || 'docs';
}

function defaultsFor(kindKey) {
  const out = {};
  if (kindKey === 'docs') Object.assign(out, { group: DOC_GROUPS[0], order: 50, icon: FA_ICONS[0] });
  if (kindKey === 'skills') Object.assign(out, { category: SKILL_CATEGORIES[0], icon: FA_ICONS[0], order: 100 });
  if (kindKey === 'faq') Object.assign(out, { category: FAQ_CATEGORIES[0], icon: FA_ICONS[0], order: 100 });
  if (kindKey === 'news') {
    const d = new Date();
    out.date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  if (kindKey === 'skills_section') out.icon = 'fa-solid fa-lightbulb';
  if (kindKey === 'faq_section') out.icon = 'fa-regular fa-circle-question';
  return out;
}

/* ============================================================
 * 三、组合式函数：页面所有状态与行为
 * ============================================================ */

export function useEditor() {
  const kind = ref('docs');
  const values = reactive({ ...defaultsFor('docs') });
  const body = ref(KINDS.docs.bodyStart);
  const started = ref(false);
  const modals = ref([]); // 打开的模态框栈，最后一个是「最上层」
  const toastMsg = ref('');
  const toastError = ref(false);
  const copiedKey = ref('');
  const imgUrl = ref('');
  const imageInfo = ref(null);
  /** 左侧「站内内容」侧边栏是否展开（默认展开，不记忆） */
  const sideOpen = ref(true);
  /** 侧边栏宽度（可拖拽拉伸，宽度会记忆） */
  const SIDE_MIN = 200;
  const SIDE_KEY = 'atz-editor-side-width';
  const clampWidth = (w) => Math.min(Math.max(Math.round(w), SIDE_MIN), Math.max(SIDE_MIN, Math.min(620, window.innerWidth - 320)));
  function loadSideWidth() {
    try {
      const saved = Number(localStorage.getItem(SIDE_KEY));
      if (saved) return clampWidth(saved);
    } catch {
      /* 隐私模式 */
    }
    return 320;
  }
  const sideWidth = ref(loadSideWidth());

  /** 拖右侧边缘调整宽度；松开时把宽度记到 localStorage */
  function startResize(e) {
    e.preventDefault();
    const startX = e.clientX;
    const startW = sideWidth.value;
    const onMove = (ev) => {
      sideWidth.value = clampWidth(startW + (ev.clientX - startX));
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      try {
        localStorage.setItem(SIDE_KEY, String(sideWidth.value));
      } catch {
        /* 隐私模式 */
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }
  // 「打开内容」：粘贴 / 链接 / 本地文件（站内内容已移到左侧侧边栏）
  const openMode = ref('paste');
  const siteQuery = ref('');
  const SITE_FILES = listSourceFiles();
  const pasteText = ref('');
  const fetchUrl = ref('');
  const fetchBusy = ref(false);
  const fetchError = ref('');
  /** 原文件里编辑器字段表之外的行，原样保留（见 buildFrontmatter 注释） */
  const extraLines = ref([]);

  let toastTimer = null;

  const meta = computed(() => KINDS[kind.value]);
  const dir = computed(() => meta.value.dir(values));
  const file = computed(() => meta.value.file(values));
  const route = computed(() => meta.value.route(values));
  const fullPath = computed(() => dir.value + file.value);
  const fieldList = computed(() => meta.value.fields.map((n) => ({ name: n, ...FIELD[n] })));
  const optionalList = computed(() => (meta.value.optional || []).map((n) => ({ name: n, ...FIELD[n] })));
  const frontmatter = computed(() => buildFrontmatter(kind.value, values, extraLines.value));
  const fullText = computed(() => `${frontmatter.value}\n${body.value}`);
  const previewHtml = computed(() => renderMarkdown(body.value || ''));
  const charCount = computed(() => `${body.value.length} 字符 · ${body.value.split('\n').length} 行`);
  const slugInvalid = computed(
    () => !meta.value.fixed && kind.value !== 'news' && !!values.slug && !/^[a-z0-9-]+$/.test(values.slug),
  );
  /** 字段说明表（模态框里那个） */
  const fieldRef = computed(() =>
    Object.entries(FIELD).map(([name, d]) => ({ name, required: !!d.required, hint: d.hint || '' })),
  );
  /* 「本站内容」：按 content/ 的目录结构做文件树 */


  /** 搜索命中的文件（标题或路径）；搜索时树只保留命中分支并全部展开 */
  const siteList = computed(() => {
    const q = siteQuery.value.trim().toLowerCase();
    if (!q) return SITE_FILES;
    return SITE_FILES.filter((f) => f.title.toLowerCase().includes(q) || f.file.toLowerCase().includes(q));
  });
  const siteSearching = computed(() => siteQuery.value.trim().length > 0);

  /** 文件树默认全部展开；这里只记「被手动收起」的目录（不记忆，刷新即回到全展开） */
  const siteCollapsed = reactive({});
  const isExpanded = (path) => siteSearching.value || !siteCollapsed[path];
  function toggleDir(path) {
    if (siteSearching.value) return; // 搜索时全部展开，不用手动收放
    siteCollapsed[path] = !siteCollapsed[path];
  }


  /** 由文件清单拼出目录树，并统计每个目录下的文件数 */
  function buildTree(files) {
    // 根节点也要标成目录，否则 count() 会在根上提前返回，所有目录的文件数都是 0
    const root = { path: 'content', name: 'content', label: '内容根目录', dir: true, children: [], count: 0 };
    const dirs = { content: root };
    for (const f of files) {
      const parts = f.file.split('/');
      let parent = root;
      let cur = 'content';
      for (let i = 1; i < parts.length - 1; i++) {
        cur += '/' + parts[i];
        if (!dirs[cur]) {
          dirs[cur] = {
            path: cur,
            name: parts[i],
            label: dirLabel(cur, parts[i]),
            kindKey: parts[1],
            dir: true,
            children: [],
            count: 0,
          };
          parent.children.push(dirs[cur]);
        }
        parent = dirs[cur];
      }
      parent.children.push({ path: f.file, name: parts[parts.length - 1], dir: false, item: f });
    }
    const count = (node) => {
      if (!node.dir) return 1;
      node.count = node.children.reduce((n, c) => n + count(c), 0);
      return node.count;
    };
    count(root);
    /** 文件排序：按分类来 —— 新闻新→旧；使用技巧/常见问题按 category 再按 order；
     *  普通页面按 group 再按 order；都相同才比文件名 */
    const cmpFile = (a, b) => {
      // 注意：这里拿到的是 listSourceFiles() 的条目，只有 file / slug，没有 name
      const byName = () => a.file.localeCompare(b.file);
      if (a.kind === 'news' || b.kind === 'news') {
        return (b.date || '').localeCompare(a.date || '') || byName();
      }
      if (a.kind === 'skills' || a.kind === 'faq') {
        const c = (a.category || '').localeCompare(b.category || '', 'zh');
        if (c) return c;
      } else {
        const g = (a.group || '').localeCompare(b.group || '', 'zh');
        if (g) return g;
      }
      return (a.order || 0) - (b.order || 0) || byName();
    };
    const sort = (node) => {
      if (!node.children) return;
      node.children.sort((a, b) => {
        if (a.dir !== b.dir) return a.dir ? -1 : 1;
        if (a.dir && b.dir) {
          const ka = DIR_ORDER[a.kindKey] ?? 9;
          const kb = DIR_ORDER[b.kindKey] ?? 9;
          if (ka !== kb) return ka - kb;
          // 纯数字目录（新闻年份）新的在前
          if (/^\d+$/.test(a.name) && /^\d+$/.test(b.name)) return b.name.localeCompare(a.name);
          return a.name.localeCompare(b.name);
        }
        return cmpFile(a.item, b.item);
      });
      node.children.forEach(sort);
    };
    sort(root);
    return root;
  }

  /** 摊平成可渲染的行：目录在前、文件在后，按展开状态决定是否下钻 */
  const siteRows = computed(() => {
    const rows = [];
    const walk = (node, depth) => {
      for (const c of node.children || []) {
        rows.push({ ...c, depth });
        if (c.dir && isExpanded(c.path)) walk(c, depth + 1);
      }
    };
    walk(buildTree(siteList.value), 0);
    return rows;
  });

  /** combo 类型的候选值 */
  const categoryOptions = computed(() => (kind.value === 'skills' ? SKILL_CATEGORIES : FAQ_CATEGORIES));

  // 有模态框打开时锁页面滚动
  watch(
    modals,
    (list) => {
      document.documentElement.style.overflow = list.length ? 'hidden' : '';
    },
    { flush: 'post' },
  );

  /* ---------- 提示条 ---------- */
  function toast(msg, ok = true) {
    toastMsg.value = msg;
    toastError.value = !ok;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastMsg.value = '';
    }, 1800);
  }

  /* ---------- 模态框 ---------- */
  const isOpen = (id) => modals.value.includes(id);
  function openModal(id) {
    if (!modals.value.includes(id)) modals.value = [...modals.value, id];
  }
  function closeModal(id) {
    modals.value = id ? modals.value.filter((m) => m !== id) : modals.value.slice(0, -1);
  }

  /* ---------- 引导流程 ---------- */
  function startNew() {
    body.value = meta.value.bodyStart;
    extraLines.value = [];
    openModal('kind');
  }
  function kindNext() {
    closeModal('kind');
    openModal('meta');
  }
  function metaPrev() {
    closeModal('meta');
    openModal('kind');
  }
  function metaDone() {
    closeModal('meta');
    started.value = true;
    toast('开始写正文吧，写完点右下角「输出…」');
  }
  function reopenSetup() {
    openModal('kind');
  }
  function onKindChange() {
    Object.assign(values, defaultsFor(kind.value));
  }

  /* ---------- 打开内容：粘贴 / 链接 / 本地文件 ---------- */

  /** 打开「打开内容」对话框 */
  function openOpenDialog() {
    fetchError.value = '';
    openMode.value = 'paste';
    openModal('open');
  }

  /**
   * 三种来源最终都走这里：解析 frontmatter → 推断类型 → 回填表单 → 进编辑区。
   * @param {string} text  Markdown 原文（可带 frontmatter）
   * @param {object} [opts]
   * @param {string} [opts.name]        来源文件名，用来推导 slug
   * @param {string} [opts.forcedKind]  _section.md 这类要指定类型
   * @param {string} [opts.source]      提示语里说明来源
   */
  function loadText(text, { name = '', forcedKind = '', source = '' } = {}) {
    const { values: parsed, body: text2, lines } = parseFrontmatter(text);
    const k = forcedKind || guessKind(parsed, kind.value);
    kind.value = k;
    for (const key of Object.keys(values)) delete values[key];
    // 只填文件里有的字段：不要套 defaultsFor（否则会给没有 icon 的文件硬加一个，
    // 「载入 → 输出」就不再是原文件了）
    Object.assign(values, parsed);
    if (k !== 'news' && !values.slug && name) values.slug = name.replace(/\.md$/i, '');
    extraLines.value = extraFrontmatterLines(lines, parsed, k);
    body.value = text2.replace(/^\n+/, '');
    started.value = true;
    closeModal('open');
    toast(
      `已载入${source ? '（' + source + '）' : ''}：类型 ${KINDS[k].short}` +
        (values.slug || k === 'news' ? '' : '，记得填文件名'),
    );
  }

  /** 本地文件 */
  function loadFile(f) {
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      const forcedKind =
        f.name === '_section.md'
          ? /faq/i.test(f.webkitRelativePath || '')
            ? 'faq_section'
            : 'skills_section'
          : '';
      loadText(String(reader.result), { name: f.name, forcedKind, source: f.name });
    };
    reader.readAsText(f);
  }

  /** 从本站已有内容载入（原文就在包里，不需要请求） */
  function loadFromSite(item) {
    loadText(item.raw, { name: item.slug, forcedKind: item.kind, source: item.file });
  }

  /** 直接粘贴 Markdown 内容 */
  function loadPasted() {
    if (!pasteText.value.trim()) {
      toast('先粘贴 Markdown 内容', false);
      return;
    }
    loadText(pasteText.value, { source: '粘贴的内容' });
    pasteText.value = '';
  }

  /** 从链接读取（受目标站点 CORS 限制） */
  async function loadFromUrl() {
    const url = fetchUrl.value.trim();
    if (!url) {
      toast('先填一个链接', false);
      return;
    }
    fetchBusy.value = true;
    fetchError.value = '';
    try {
      const res = await fetch(url, { credentials: 'omit' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      let name = '';
      try {
        name = decodeURIComponent(new URL(url, location.href).pathname.split('/').pop() || '');
      } catch {
        /* 相对地址解析失败就算了，slug 让用户自己填 */
      }
      fetchBusy.value = false;
      fetchUrl.value = '';
      loadText(text, { name, source: '链接' });
    } catch (e) {
      fetchBusy.value = false;
      fetchError.value =
        `读取失败：${e.message}。多数情况是对方站点不允许跨域（CORS）—— ` +
        '那就把内容复制过来，用「粘贴内容」打开。';
    }
  }

  /* ---------- 工具栏 ---------- */
  function insertSnippet(s, textarea) {
    const el = textarea;
    const start = el ? el.selectionStart : body.value.length;
    const end = el ? el.selectionEnd : start;
    const sel = body.value.slice(start, end);
    let text;
    let caret;
    if (s.wrap) {
      const [a, b, c = ''] = s.wrap;
      const inner = sel || s.sample || '';
      text = `${a}${inner}${b}${c}`;
      caret = start + a.length + inner.length + b.length;
    } else {
      const needsNl = start > 0 && body.value[start - 1] !== '\n';
      text = `${needsNl ? '\n\n' : ''}${s.block}\n`;
      caret = start + text.length;
    }
    body.value = body.value.slice(0, start) + text + body.value.slice(end);
    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      el.setSelectionRange(caret, caret);
    });
  }

  /* ---------- 复制 ---------- */
  async function copy(text, what = '已复制') {
    if (!text) {
      toast('没有内容可复制', false);
      return false;
    }
    const ok = await copyText(String(text));
    toast(ok ? what : '复制失败，请手动选中', ok);
    return ok;
  }
  async function copyField(key, text) {
    if (await copy(text)) {
      copiedKey.value = key;
      setTimeout(() => {
        if (copiedKey.value === key) copiedKey.value = '';
      }, 1600);
    }
  }

  /* ---------- 输出 ---------- */
  function downloadFile() {
    const blob = new Blob([fullText.value], { type: 'text/markdown;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = file.value;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast(`已下载 ${file.value}`);
  }

  async function saveAs() {
    if (!window.showSaveFilePicker) {
      toast('这个浏览器不支持「另存为」，可以用「下载 .md」', false);
      return;
    }
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName: file.value,
        types: [{ description: 'Markdown', accept: { 'text/markdown': ['.md'] } }],
      });
      const w = await handle.createWritable();
      await w.write(fullText.value);
      await w.close();
      toast(`已保存 ${file.value}`);
    } catch (e) {
      if (e && e.name !== 'AbortError') toast('保存失败：' + e.message, false);
    }
  }

  const FOLLOW_UP_COMMAND = `# 1) 把文件保存到仓库对应目录后，构建并本地预览
npm run build
npm run preview

# 2) 同步到对外副本并推送（见 README「构建与部署」）
rsync -a --exclude '/node_modules' --exclude '/dist' --exclude '/dist-ssr' --exclude '/www' --exclude '/.git' ./ www/
cd www && git add -A && git commit -m "新增内容" && git push`;

  /* ---------- 图片助手 ---------- */
  function calcImage() {
    const raw = imgUrl.value.trim();
    if (!raw) {
      toast('先粘贴一个图片外链', false);
      return;
    }
    let u;
    try {
      u = new URL(raw);
    } catch {
      toast('这不是一个合法的网址', false);
      return;
    }
    // 站点约定：public/images/<host>/<路径>，正文引用 /images/<host>/<路径>
    const host = u.host.replace(/:\d+$/, '').replace(/[^a-zA-Z0-9.-]/g, '_');
    const local = `images/${host}${u.pathname}`;
    imageInfo.value = {
      file: `public/${local}`,
      ref: `/${local}`,
      cmd: `curl -o public/${local} '${raw}'`,
    };
  }

  return {
    // 数据
    KINDS,
    FIELD,
    FA_ICONS,
    SNIPPETS,
    CHEATS,
    // 状态
    kind,
    values,
    body,
    started,
    meta,
    dir,
    file,
    route,
    fullPath,
    fieldList,
    optionalList,
    frontmatter,
    fullText,
    previewHtml,
    charCount,
    slugInvalid,
    extraLines,
    fieldRef,
    categoryOptions,
    toastMsg,
    toastError,
    copiedKey,
    imgUrl,
    imageInfo,
    // 行为
    toast,
    isOpen,
    openModal,
    closeModal,
    startNew,
    kindNext,
    metaPrev,
    metaDone,
    reopenSetup,
    onKindChange,
    openMode,
    sideOpen,
    sideWidth,
    startResize,
    siteQuery,
    siteList,
    siteRows,
    siteSearching,
    isExpanded,
    toggleDir,
    siteFileCount: SITE_FILES.length,
    pasteText,
    fetchUrl,
    fetchBusy,
    fetchError,
    openOpenDialog,
    loadFromSite,
    loadFile,
    loadPasted,
    loadFromUrl,
    insertSnippet,
    copy,
    copyField,
    downloadFile,
    saveAs,
    calcImage,
    FOLLOW_UP_COMMAND,
  };
}
