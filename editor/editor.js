/**
 * 站点 Markdown 编辑器（开发工具，不参与站点构建）
 *
 * 预览直接 import 站点的渲染管线（src/content/markdown.js）与站点样式，
 * 因此右边看到的效果与线上一致：提示块、折叠区、锚点、代码块工具条都是真的。
 */

// 站点样式：预览要跟线上一模一样，所以把站点用到的 CSS 全引进来
import 'bootstrap/dist/css/bootstrap.min.css';
import '@fortawesome/fontawesome-free/css/fontawesome.min.css';
import '@fortawesome/fontawesome-free/css/solid.min.css';
import '@fortawesome/fontawesome-free/css/regular.min.css';
import '@fortawesome/fontawesome-free/css/brands.min.css';
import '../src/styles/global.css';
import './editor.css';

import { renderMarkdown } from '../src/content/markdown.js';
import { flashCopyState } from '../src/utils/copy-button.js';

/* ============================================================
 * 一、内容类型定义：决定目录、字段与命名规则
 * ============================================================ */

const FA_ICONS = [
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

const DOC_GROUPS = ['入门', '软件', '项目', '支持'];
const SKILL_CATEGORIES = ['系统设置', '系统与内核', 'GPG 与加密', '图片处理'];
const FAQ_CATEGORIES = ['安装与版本', '系统使用', '软件包与系统维护', '项目与版权'];

/** 字段定义：hint 会显示在输入框下面，也是引导提示的主要来源 */
const FIELD = {
  title: { label: '标题', type: 'text', required: true, hint: '页面标题。用于浏览器标签、导航、列表卡片。' },
  description: {
    label: '描述',
    type: 'textarea',
    hint: 'meta description，同时显示在 /docs 索引卡片上。写一句话让人一眼能挑出这篇。',
  },
  group: { label: '分组', type: 'select', options: DOC_GROUPS, hint: '决定它出现在 /docs 索引的哪个分组里。' },
  order: { label: '组内排序', type: 'number', hint: '数字越小越靠前；同组内排序用。' },
  icon: { label: '图标', type: 'icon', hint: 'Font Awesome 类名，导航、卡片、列表都用它。' },
  category: { label: '分类', type: 'combo', hint: '列表页按它分组。填一个新的分类名会自动生成新分组，不用改代码。' },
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
  toc: { label: '页内目录', type: 'bool', hint: '关掉后不显示右侧「本页目录」。' },
  slug: { label: '自定义 slug', type: 'text', hint: '覆盖由文件名推导的路由，少用。' },
  noindex: { label: '不单独成页', type: 'bool', hint: '给别的页面提供数据时用，例如一键安装的版本内容。' },
  updated: { label: '更新日期', type: 'text', hint: '可选。显示在页面信息里，格式 YYYY-MM-DD。' },
};

const KINDS = {
  docs: {
    label: '普通页面（content/docs）',
    fields: ['title', 'description', 'group', 'order', 'icon'],
    optional: ['navOrder', 'navLabel', 'footerOrder', 'toc', 'slug', 'updated'],
    dir: () => 'content/docs/',
    file: (s) => `${s.slug || '<slug>'}.md`,
    route: (s) => `/${s.slug || '<slug>'}`,
    hint: '页面会出现在 /docs 文档索引里；写了 navOrder 才会进顶部导航。',
    bodyStart: '## 第一个小节\n\n正文…\n',
  },
  news: {
    label: '新闻（content/news/<年>/）',
    fields: ['title', 'date', 'summary'],
    optional: ['tag', 'author'],
    dir: (s) => `content/news/${(s.date || '').slice(0, 4) || '<年>'}/`,
    file: (s) => `${(s.date || '').replaceAll('-', '') || '<YYYYMMDD>'}.md`,
    route: (s) =>
      `news/${(s.date || '').slice(0, 4) || '<年>'}/${(s.date || '').replaceAll('-', '') || '<YYYYMMDD>'}`.replace(/^/, '/'),
    hint: '文件名必须是 8 位日期；新闻列表、年份归档、首页「最新动态」都会自动更新。',
    bodyStart: '正文…\n',
  },
  skills: {
    label: '使用技巧（content/skills）',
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

/* ============================================================
 * 二、正文工具栏：插入站点支持的写法
 * ============================================================ */

const SNIPPETS = [
  { label: '二级标题', icon: 'fa-solid fa-h2', block: '## 标题' },
  { label: '三级标题', icon: 'fa-solid fa-h3', block: '### 小节' },
  { label: '带锚点标题', icon: 'fa-solid fa-link', block: '## 标题 #anchor', hint: '生成 id="anchor"，老地址 /skills#anchor 会自动定位到这里' },
  { label: '粗体', icon: 'fa-solid fa-bold', wrap: ['**', '**'], sample: '粗体' },
  { label: '行内代码', icon: 'fa-solid fa-code', wrap: ['`', '`'], sample: 'ls -l' },
  { label: '代码块', icon: 'fa-solid fa-terminal', block: '```bash\n命令\n```', hint: '自动带语言标签和复制按钮' },
  { label: '链接', icon: 'fa-solid fa-link', wrap: ['[', '](https://)', ']'], sample: '文字' },
  { label: '图片', icon: 'fa-regular fa-image', block: '![说明](/images/<host>/<路径>)', hint: '本地路径，见右下角「图片助手」' },
  { label: '图标图片', icon: 'fa-solid fa-icons', block: '<img class="md-icon" src="/images/…" alt="说明">', hint: '原图很大、只想当图标用时' },
  { label: '无序列表', icon: 'fa-solid fa-list-ul', block: '- 条目一\n- 条目二' },
  { label: '有序列表', icon: 'fa-solid fa-list-ol', block: '1. 第一步\n2. 第二步' },
  { label: '表格', icon: 'fa-solid fa-table', block: '| 项 | 说明 |\n| --- | --- |\n| A | B |' },
  { label: '提示', icon: 'fa-solid fa-circle-info', block: '::: tip 小提示\n提示内容\n:::', hint: '另有 note / warning / danger' },
  { label: '折叠区', icon: 'fa-solid fa-square-caret-down', block: '<details class="md-details">\n<summary>展开查看</summary>\n\n收起的内容\n\n</details>' },
  { label: '横向条目', icon: 'fa-solid fa-grip', block: '::: list\n- QQ\n- 微信\n:::', hint: '适合软件包这类短条目' },
  { label: '分隔线', icon: 'fa-solid fa-minus', block: '---' },
];

const CHEATS = [
  ['提示块', '::: tip 小提示 / note / warning / danger … :::'],
  ['折叠区', '<details class="md-details"><summary>标题</summary>…</details>'],
  ['横向条目', '::: list … :::'],
  ['页内锚点', '## 标题 #anchor'],
  ['图标图片', '<img class="md-icon" src="/images/…" alt="">'],
];

/* ============================================================
 * 三、状态与工具
 * ============================================================ */

const $ = (id) => document.getElementById(id);

const state = {
  kind: 'docs',
  values: {},
  body: '',
};

function toast(msg, ok = true) {
  const el = $('toast');
  el.textContent = msg;
  el.className = 'ed-toast show' + (ok ? '' : ' is-error');
  clearTimeout(el._t);
  el._t = setTimeout(() => {
    el.className = 'ed-toast';
  }, 1800);
}

async function copy(text, what = '已复制') {
  if (!text) {
    toast('没有内容可复制', false);
    return false;
  }
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;top:-1000px';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    toast(what);
    return true;
  } catch {
    toast('复制失败，请手动选中', false);
    return false;
  }
}

/* ============================================================
 * 四、frontmatter 生成与解析
 * ============================================================ */

/** 需要加引号的 YAML 值：含冒号、井号、引号，或首尾空格 */
function yamlValue(v) {
  const s = String(v ?? '').trim();
  if (s === '') return '';
  if (/^[\d.]+$/.test(s) || /^(true|false)$/.test(s)) return s;
  if (/[:#'"]/.test(s) || s !== String(v)) return `"${s.replaceAll('"', '\\"')}"`;
  return s;
}

function buildFrontmatter() {
  const kind = KINDS[state.kind];
  const names = [...kind.fields, ...kind.optional];
  const lines = [];
  for (const name of names) {
    const raw = state.values[name];
    const def = FIELD[name] || {};
    if (def.type === 'bool') {
      // 只在「关闭」时才写出来（toc: false），默认不写
      if (raw === 'false') lines.push(`${name}: false`);
      continue;
    }
    const v = yamlValue(raw);
    if (v !== '') lines.push(`${name}: ${v}`);
  }
  return `---\n${lines.join('\n')}\n---\n`;
}

function parseFrontmatter(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text);
  const values = {};
  if (!m) return { values, body: text };
  for (const line of m[1].split(/\r?\n/)) {
    const kv = /^([A-Za-z][\w-]*)\s*:\s*(.*)$/.exec(line);
    if (!kv) continue;
    let v = kv[2].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    values[kv[1]] = v;
  }
  return { values, body: text.slice(m[0].length) };
}

/**
 * 从 frontmatter 猜内容类型。
 * group / date 是唯一的，能直接判定；skills 与 faq 的字段结构完全一样，
 * 光看头部字段分不出来，所以这时沿用用户当前选的类型（拿不准就让用户在上方改）。
 */
function guessKind(values, fallback) {
  if (values.group) return 'docs';
  if (values.date && !values.category) return 'news';
  if (values.category) return fallback === 'faq' ? 'faq' : 'skills';
  return fallback || 'docs';
}

/* ============================================================
 * 五、渲染界面
 * ============================================================ */

function buildKindSelect() {
  const sel = $('kind');
  sel.innerHTML = Object.entries(KINDS)
    .map(([k, v]) => `<option value="${k}">${v.label}</option>`)
    .join('');
  sel.value = state.kind;
  sel.addEventListener('change', () => {
    state.kind = sel.value;
    state.values = { ...state.values, ...defaultsFor(state.kind) };
    renderFields();
    update();
  });
}

function defaultsFor(kind) {
  const out = {};
  if (kind === 'docs') Object.assign(out, { group: DOC_GROUPS[0], order: 50, icon: FA_ICONS[0] });
  if (kind === 'skills') Object.assign(out, { category: SKILL_CATEGORIES[0], icon: FA_ICONS[0], order: 100 });
  if (kind === 'faq') Object.assign(out, { category: FAQ_CATEGORIES[0], icon: FA_ICONS[0], order: 100 });
  if (kind === 'news') {
    const d = new Date();
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    Object.assign(out, { date: state.values.date || iso });
  }
  if (kind === 'skills_section') Object.assign(out, { icon: 'fa-solid fa-lightbulb' });
  if (kind === 'faq_section') Object.assign(out, { icon: 'fa-regular fa-circle-question' });
  return out;
}

function fieldControl(name) {
  const def = FIELD[name] || { label: name, type: 'text' };
  const v = state.values[name] ?? '';
  const id = `f-${name}`;
  let control = '';
  if (def.type === 'textarea') {
    control = `<textarea class="form-control form-control-sm" id="${id}" rows="2">${escapeHtml(v)}</textarea>`;
  } else if (def.type === 'select') {
    control = `<select class="form-select form-select-sm" id="${id}">${def.options
      .map((o) => `<option${o === v ? ' selected' : ''}>${o}</option>`)
      .join('')}</select>`;
  } else if (def.type === 'combo') {
    const list = state.kind === 'skills' ? SKILL_CATEGORIES : FAQ_CATEGORIES;
    control = `<input class="form-control form-control-sm" id="${id}" list="${id}-list" value="${escapeHtml(v)}" />
      <datalist id="${id}-list">${list.map((o) => `<option value="${o}">`).join('')}</datalist>`;
  } else if (def.type === 'icon') {
    control = `<div class="input-group input-group-sm">
        <span class="input-group-text"><i class="${escapeHtml(v || 'fa-solid fa-file')}"></i></span>
        <input class="form-control" id="${id}" list="${id}-list" value="${escapeHtml(v)}" />
      </div>
      <datalist id="${id}-list">${FA_ICONS.map((o) => `<option value="${o}">`).join('')}</datalist>`;
  } else if (def.type === 'bool') {
    control = `<select class="form-select form-select-sm" id="${id}">
        <option value=""${v === '' ? ' selected' : ''}>默认（显示）</option>
        <option value="false"${v === 'false' ? ' selected' : ''}>关闭</option>
      </select>`;
  } else if (def.type === 'number') {
    control = `<input type="number" class="form-control form-control-sm" id="${id}" value="${escapeHtml(v)}" />`;
  } else {
    control = `<input class="form-control form-control-sm" id="${id}" value="${escapeHtml(v)}" />`;
  }
  return `<div class="mb-2" data-field="${name}">
      <label class="form-label mb-1" for="${id}">
        ${def.label}${def.required ? ' <span class="ed-req">必填</span>' : ''}
        ${def.hint ? `<span class="ed-help" title="${escapeHtml(def.hint)}"><i class="fa-regular fa-circle-question"></i></span>` : ''}
      </label>
      ${control}
      ${def.hint ? `<div class="form-text">${def.hint}</div>` : ''}
    </div>`;
}

function renderFields() {
  const kind = KINDS[state.kind];
  $('fields').innerHTML = kind.fields
    .map(fieldControl)
    .join('');
  const opt = kind.optional || [];
  $('fields').insertAdjacentHTML(
    'beforeend',
    opt.length
      ? `<details class="ed-optional">
           <summary>可选字段（${opt.map((n) => FIELD[n]?.label || n).join('、')}）</summary>
           <div class="pt-2">${opt.map(fieldControl).join('')}</div>
         </details>`
      : '',
  );
  $('fields')
    .querySelectorAll('input,textarea,select')
    .forEach((el) => {
      const name = el.id.replace(/^f-/, '');
      el.addEventListener('input', () => {
        state.values[name] = el.value;
        update();
        if (FIELD[name]?.type === 'icon') {
          const box = el.closest('.input-group')?.querySelector('.input-group-text i');
          if (box) box.className = el.value || 'fa-solid fa-file';
        }
      });
      el.addEventListener('change', () => {
        state.values[name] = el.value;
        update();
      });
    });
}

function buildRef() {
  $('fields-ref').innerHTML = `<table class="table table-sm ed-ref-table mb-0">
      <thead><tr><th>字段</th><th>必填</th><th>作用</th></tr></thead>
      <tbody>${Object.entries(FIELD)
        .map(([k, d]) => `<tr><td><code>${k}</code></td><td>${d.required ? '✅' : ''}</td><td>${d.hint || ''}</td></tr>`)
        .join('')}</tbody>
    </table>`;
}

function buildToolbar() {
  $('toolbar').innerHTML = SNIPPETS.map(
    (s, i) =>
      `<button type="button" class="btn btn-sm btn-outline-secondary" data-snip="${i}" title="${escapeHtml(s.hint || s.label)}">
         <i class="${s.icon}"></i><span class="d-none d-md-inline ms-1">${s.label}</span>
       </button>`,
  ).join('');
  $('toolbar').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-snip]');
    if (!btn) return;
    applySnippet(SNIPPETS[Number(btn.dataset.snip)]);
  });
}

function buildCheats() {
  $('cheats').innerHTML = CHEATS.map(
    ([name, code]) =>
      `<div class="ed-cheat"><span>${name}</span><code>${escapeHtml(code)}</code>
        <button type="button" class="ed-copy" data-copy-text="${escapeHtml(code)}" title="复制"><i class="fa-regular fa-copy"></i></button>
      </div>`,
  ).join('');
}

/** 在光标处插入片段：wrap 用于包裹选区，block 用于插入整块 */
function applySnippet(s) {
  const ta = $('body');
  const start = ta.selectionStart;
  const end = ta.selectionEnd;
  const sel = state.body.slice(start, end);
  let text;
  let caret;
  if (s.wrap) {
    const [a, b, c = ''] = s.wrap;
    const inner = sel || s.sample || '';
    text = `${a}${inner}${b}${c}`;
    caret = start + a.length + inner.length + b.length;
  } else {
    const needsNl = start > 0 && state.body[start - 1] !== '\n';
    text = `${needsNl ? '\n\n' : ''}${s.block}\n`;
    caret = start + text.length;
  }
  state.body = state.body.slice(0, start) + text + state.body.slice(end);
  ta.value = state.body;
  ta.focus();
  ta.setSelectionRange(caret, caret);
  update();
}

/* ============================================================
 * 六、实时更新：路径、预览、输出
 * ============================================================ */

function update() {
  const kind = KINDS[state.kind];
  const s = state.values;

  // 文件名输入框按类型切换（普通页面/section 用 slug，新闻用日期）
  const isNews = state.kind === 'news';
  const fixed = !!kind.fixed;
  $('slug-wrap').classList.toggle('d-none', isNews || fixed);
  $('date-wrap').classList.toggle('d-none', !isNews);

  const dir = kind.dir(s);
  const file = kind.file(s);
  const route = kind.route(s);
  $('out-dir').textContent = dir;
  $('out-path').textContent = dir + file;
  $('out-route').textContent = route;
  $('out-name').textContent = file;
  // 编辑区摘要条 + 输出模态框里的同一份路径
  $('sum-kind').textContent = kind.label.split('（')[0];
  $('sum-path').textContent = dir + file;
  if ($('out-path2')) $('out-path2').textContent = dir + file;
  $('out-hint').innerHTML = `<i class="fa-regular fa-lightbulb me-1"></i>${kind.hint}`;

  // 文件名合法性提示
  const slugBad = !fixed && !isNews && s.slug && !/^[a-z0-9-]+$/.test(s.slug);
  const warn = $('path-box').querySelector('.ed-warn');
  if (warn) warn.remove();
  if (slugBad) {
    $('path-box').insertAdjacentHTML(
      'beforeend',
      '<div class="ed-warn">文件名建议只用小写字母、数字和连字符（例如 makeusb、no-wifi），中文和空格会让 URL 变得难用。</div>',
    );
  }

  const full = `${buildFrontmatter()}\n${state.body}`;
  $('output').textContent = full;
  $('preview').innerHTML = renderMarkdown(state.body || '');
  const chars = state.body.length;
  $('count').textContent = `${chars} 字符 · ${state.body.split('\n').length} 行`;
  $('btn-saveas').disabled = false;
}

/**
 * 给一个模态框接上开关：打开时锁滚动并把焦点移进面板，关闭后焦点还给触发按钮。
 * Esc / 点遮罩 / 点任何 [data-modal-close] 都能关；Esc 只关最上面那层
 * （步骤 2 里能再打开「全部字段说明」，这时 Esc 应该先关字段说明）。
 *
 * @param {string} modalId
 * @param {string} [openBtnId] 可选的触发按钮
 * @returns {{ open: () => void, close: () => void }}
 */
function setupModal(modalId, openBtnId) {
  const modal = $(modalId);
  let lastFocus = null;
  const open = () => {
    lastFocus = document.activeElement;
    modal.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    modal.querySelector('.ed-modal-panel').focus();
  };
  const close = () => {
    modal.hidden = true;
    // 还有别的模态框开着就保持滚动锁
    if (![...document.querySelectorAll('.ed-modal')].some((m) => !m.hidden)) {
      document.documentElement.style.overflow = '';
    }
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  };
  const btn = openBtnId ? $(openBtnId) : null;
  if (btn) btn.addEventListener('click', open);
  modal.addEventListener('click', (e) => {
    if (e.target.closest('[data-modal-close]')) close();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || modal.hidden) return;
    const openModals = [...document.querySelectorAll('.ed-modal')].filter((m) => !m.hidden);
    if (openModals[openModals.length - 1] !== modal) return; // 只关最上层
    close();
  });
  return { open, close };
}

/** 引导走完（或打开了已有文件）：切到编辑区 */
function startEditing() {
  $('start-screen').hidden = true;
  $('editor-main').hidden = false;
  update();
  $('body').focus();
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
}

/* ============================================================
 * 七、保存与打开
 * ============================================================ */

function currentFileName() {
  return KINDS[state.kind].file(state.values);
}

function download() {
  const name = currentFileName();
  const blob = new Blob([`${buildFrontmatter()}\n${state.body}`], { type: 'text/markdown;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast(`已下载 ${name}`);
}

async function saveAs() {
  const name = currentFileName();
  const text = `${buildFrontmatter()}\n${state.body}`;
  if (!window.showSaveFilePicker) {
    toast('这个浏览器不支持「另存为」，可以用「下载 .md」', false);
    return;
  }
  try {
    const handle = await window.showSaveFilePicker({
      suggestedName: name,
      types: [{ description: 'Markdown', accept: { 'text/markdown': ['.md'] } }],
    });
    const w = await handle.createWritable();
    await w.write(text);
    await w.close();
    toast(`已保存 ${name}`);
  } catch (e) {
    if (e && e.name !== 'AbortError') toast('保存失败：' + e.message, false);
  }
}

function openFile(file) {
  const reader = new FileReader();
  reader.onload = () => {
    const { values, body } = parseFrontmatter(String(reader.result));
    const kind = file.name === '_section.md'
      ? (/faq/i.test(file.webkitRelativePath || '') ? 'faq_section' : 'skills_section')
      : guessKind(values, state.kind);
    state.kind = kind;
    state.values = { ...defaultsFor(kind), ...values };
    if (kind !== 'news' && !state.values.slug) {
      state.values.slug = file.name.replace(/\.md$/i, '');
    }
    state.body = body.replace(/^\n+/, '');
    $('kind').value = kind;
    $('body').value = state.body;
    $('slug').value = state.values.slug || '';
    $('date').value = state.values.date || '';
    renderFields();
    startEditing();
    toast(`已载入 ${file.name}（类型：${KINDS[kind].label.split('（')[0]}），不对可点「重新设置」切换`);
  };
  reader.readAsText(file);
}

/* ============================================================
 * 八、图片助手
 * ============================================================ */

function imageHelper() {
  const raw = $('img-url').value.trim();
  if (!raw) return toast('先粘贴一个图片外链', false);
  let u;
  try {
    u = new URL(raw);
  } catch {
    return toast('这不是一个合法的网址', false);
  }
  const host = u.host.replace(/:\d+$/, '').replace(/[^a-zA-Z0-9.-]/g, '_');
  // 站点约定：public/images/<host>/<路径>，正文引用 /images/<host>/<路径>
  const local = `images/${host}${u.pathname}`;
  $('img-file').textContent = `public/${local}`;
  $('img-ref').textContent = `/${local}`;
  $('img-cmd').textContent = `curl -o public/${local} '${raw}'`;
  $('img-out').classList.remove('d-none');
}

/* ============================================================
 * 九、启动
 * ============================================================ */

function boot() {
  buildKindSelect();
  state.values = { ...defaultsFor(state.kind) };
  renderFields();
  buildRef();
  buildToolbar();
  buildCheats();
  $('body').value = KINDS[state.kind].bodyStart;
  state.body = $('body').value;

  $('body').addEventListener('input', () => {
    state.body = $('body').value;
    update();
  });
  $('slug').addEventListener('input', (e) => {
    state.values.slug = e.target.value.trim();
    update();
  });
  $('date').addEventListener('input', (e) => {
    state.values.date = e.target.value;
    update();
  });
  $('slug').value = state.values.slug || '';
  $('date').value = state.values.date || '';
  update(); // 先把界面刷出来，后面接线出问题也不影响可用性

  // 复制按钮（路径、说明片段、图片助手）
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-copy],[data-copy-text]');
    if (!btn) return;
    if (btn.dataset.copyText) return copy(btn.dataset.copyText);
    const el = $(btn.dataset.copy);
    copy(el ? el.textContent : '');
  });

  $('btn-download').addEventListener('click', download);
  $('btn-saveas').addEventListener('click', saveAs);
  $('btn-copy-all').addEventListener('click', () => copy($('output').textContent, '已复制完整文件'));
  $('btn-copy-body').addEventListener('click', () => copy(state.body, '已复制正文'));
  $('btn-copy-cmd').addEventListener('click', () =>
    copy(
      `# 1) 把文件保存到仓库对应目录后，构建并本地预览\nnpm run build\nnpm run preview\n\n# 2) 同步到对外副本并推送（见 README「构建与部署」）\nrsync -a --exclude '/node_modules' --exclude '/dist' --exclude '/dist-ssr' --exclude '/www' --exclude '/.git' ./ www/\ncd www && git add -A && git commit -m "新增内容" && git push`,
      '已复制后续命令',
    ),
  );

  $('btn-open').addEventListener('click', () => $('file-input').click());
  $('btn-open-top').addEventListener('click', () => $('file-input').click());
  $('file-input').addEventListener('change', (e) => {
    const f = e.target.files && e.target.files[0];
    if (f) openFile(f);
    e.target.value = '';
  });

  // 预览里的代码块是站点管线生成的，带复制按钮；这里把点击接上，用的是同一套反馈
  $('preview').addEventListener('click', async (e) => {
    const btn = e.target.closest('.code-copy');
    if (!btn) return;
    const code = btn.closest('.code-block')?.querySelector('pre code') || btn.closest('.code-block')?.querySelector('pre');
    const text = (code ? code.textContent : '').replace(/\n+$/, '');
    flashCopyState(btn, text ? await copy(text, '已复制代码') !== false : false);
  });

  $('btn-img').addEventListener('click', imageHelper);
  $('img-url').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') imageHelper();
  });

  $('btn-theme').addEventListener('click', () => {
    const root = document.documentElement;
    root.setAttribute('data-bs-theme', root.getAttribute('data-bs-theme') === 'dark' ? 'light' : 'dark');
  });

  // 模态框：新建引导的两步、输出、怎么用、字段说明，共用一套开关
  const kindModal = setupModal('kind-modal', 'btn-new'); // 开始页「新建文件」
  const metaModal = setupModal('meta-modal');
  const outputModal = setupModal('output-modal', 'btn-output');
  setupModal('guide-modal', 'btn-guide');
  setupModal('fields-modal', 'btn-fields');

  // 引导流程：① 类型与存放位置 → ② 头部信息 → 写正文
  $('kind-next').addEventListener('click', () => {
    kindModal.close();
    metaModal.open();
  });
  $('meta-prev').addEventListener('click', () => {
    metaModal.close();
    kindModal.open();
  });
  $('meta-done').addEventListener('click', () => {
    metaModal.close();
    startEditing();
  });
  // 编辑中想改类型/路径
  $('btn-resetup').addEventListener('click', () => kindModal.open());

}

// 接线出问题时要能看见，别让一个按钮把后面全部拖垮
try {
  boot();
} catch (e) {
  console.error(e);
  const tip = document.createElement('div');
  tip.style.cssText =
    'position:fixed;left:0;right:0;bottom:0;z-index:99999;background:#b02a37;color:#fff;padding:.5rem 1rem;font-size:.85rem';
  tip.textContent = '编辑器初始化失败：' + e.message + '（请把这条报错发给维护者）';
  document.body.appendChild(tip);
}
