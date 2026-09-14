/**
 * Markdown 渲染管线
 *
 * 设计要点：
 * - 内容在「构建期」解析：Vite 的 import.meta.glob 把 content/ 下的 .md 以 raw 字符串
 *   打进产物，本模块在启动时一次性解析为 HTML。运行时不请求任何 .md 文件，
 *   因此纯静态托管即可工作，也便于 SSG 预渲染直接产出完整正文。
 * - 页面正文允许内嵌 HTML（老站大量内容是 <table>/<img>/<ul> 片段，直接迁移比改写更忠实）。
 * - 代码块用 highlight.js 着色，只注册实际用到的语言。
 *
 * 显式锚点：老站用 <a name="addapt" /> 提供锚点，站内大量链接形如 /faq#addapt。
 * 迁移后统一写成标题尾部的 `## 添加软件源 #addapt`，本模块负责：
 *   1. 用 #addapt 作为该标题的 id（而不是把「addapt」拼进中文 id）；
 *   2. 把 #addapt 从标题显示文本中移除。
 * 两步分别通过 slugify 钩子与渲染后正则实现。
 */
import MarkdownIt from 'markdown-it';
import anchor from 'markdown-it-anchor';
import container from 'markdown-it-container';
import taskLists from 'markdown-it-task-lists';

import hljs from 'highlight.js/lib/core';
import bash from 'highlight.js/lib/languages/bash';
import shell from 'highlight.js/lib/languages/shell';
import ini from 'highlight.js/lib/languages/ini';
import yaml from 'highlight.js/lib/languages/yaml';
import json from 'highlight.js/lib/languages/json';
import xml from 'highlight.js/lib/languages/xml';
import css from 'highlight.js/lib/languages/css';
import javascript from 'highlight.js/lib/languages/javascript';
import typescript from 'highlight.js/lib/languages/typescript';
import python from 'highlight.js/lib/languages/python';
import perl from 'highlight.js/lib/languages/perl';
import vim from 'highlight.js/lib/languages/vim';
import diff from 'highlight.js/lib/languages/diff';
import makefile from 'highlight.js/lib/languages/makefile';
import nginx from 'highlight.js/lib/languages/nginx';
import plaintext from 'highlight.js/lib/languages/plaintext';

for (const [name, lang] of Object.entries({
  bash,
  shell,
  sh: shell,
  ini,
  conf: ini,
  yaml,
  yml: yaml,
  json,
  xml,
  html: xml,
  css,
  javascript,
  js: javascript,
  typescript,
  ts: typescript,
  python,
  perl,
  vim,
  diff,
  makefile,
  nginx,
  text: plaintext,
  plaintext,
})) {
  hljs.registerLanguage(name, lang);
}

/**
 * frontmatter 解析
 *
 * 这里刻意不引入 gray-matter / js-yaml：它们依赖 Node 的 Buffer，
 * 在浏览器里会因为 Buffer is not defined 直接崩掉（内容装载发生在客户端启动阶段）。
 * 本站的 frontmatter 只有 `key: value` 单层标量（title/description/group/order/date/
 * summary/slug/toc/keywords/author/tag/updated），因此用一个零依赖的解析器即可，
 * 同时避免为了几十字节的元信息把整个 YAML 解析器打进产物。
 *
 * 遇到无法处理的语法（嵌套映射、块标量等）直接抛错，让构建期就暴露问题，
 * 而不是静默产生错误的元数据。
 */
const FM_DELIM = /^---[ \t]*\r?\n/;

/** 解析单个标量：支持双/单引号、数字、布尔、null、内联数组 */
function parseScalar(raw) {
  const v = raw.trim();
  if (v === '') return '';
  if (v.startsWith('"')) {
    try {
      return JSON.parse(v);
    } catch {
      throw new Error(`frontmatter 双引号字符串未闭合：${v}`);
    }
  }
  if (v.startsWith("'")) {
    if (!v.endsWith("'") || v.length < 2) throw new Error(`frontmatter 单引号字符串未闭合：${v}`);
    return v.slice(1, -1).replace(/''/g, "'");
  }
  if (v.startsWith('[') && v.endsWith(']')) {
    return v
      .slice(1, -1)
      .split(',')
      .map((s) => parseScalar(s))
      .filter((s) => s !== '');
  }
  // 行内映射：{ to: /faq, label: 常见问题 }（按顶层逗号切分，忽略引号内的逗号）
  if (v.startsWith('{') && v.endsWith('}')) {
    const inner = v.slice(1, -1);
    const parts = [];
    let buf = '';
    let quote = null;
    for (const ch of inner) {
      if (quote) {
        if (ch === quote) quote = null;
        buf += ch;
        continue;
      }
      if (ch === '"' || ch === "'") { quote = ch; buf += ch; continue; }
      if (ch === ',') { parts.push(buf); buf = ''; continue; }
      buf += ch;
    }
    if (buf.trim()) parts.push(buf);
    const obj = {};
    for (const part of parts) {
      const m = /^\s*([A-Za-z_][A-Za-z0-9_-]*)\s*:\s*(.*)$/.exec(part);
      if (m) obj[m[1]] = parseScalar(m[2]);
    }
    return obj;
  }
  if (v === 'true') return true;
  if (v === 'false') return false;
  if (v === 'null' || v === '~') return null;
  if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
  return v;
}

/** 解析 key: value 形式的 frontmatter 文本 */
export function parseFrontmatter(text) {
  const lines = String(text || '').split(/\r?\n/);

  /** 取出一行的缩进宽度（tab 记为 2 空格） */
  const indentOf = (l) => {
    const m = /^[ \t]*/.exec(l)[0];
    return m.replace(/\t/g, '  ').length;
  };
  const isBlank = (l) => !l.trim() || l.trimStart().startsWith('#');

  /**
   * 递归解析一个块。
   * 支持：`key: value`、`key:` 后接缩进的映射、`- item` 序列、
   * 以及 `key: |` / `key: >` 块标量（用于多行文案）。
   */
  function parseBlock(startIdx, baseIndent) {
    const obj = {};
    const arr = [];
    let isArray = false;
    let i = startIdx;

    while (i < lines.length) {
      const line = lines[i];
      if (isBlank(line)) { i += 1; continue; }
      const ind = indentOf(line);
      if (ind < baseIndent) break;
      const content = line.trim();
      const isItem = content.startsWith('- ');

      if (isItem || content === '-') {
        isArray = true;
        const rest = content === '-' ? '' : content.slice(2).trim();
        if (!rest) {
          const [child, next] = parseBlock(i + 1, indentOf(lines[i + 1] ?? '') || ind + 2);
          arr.push(child);
          i = next;
          continue;
        }
        // 行内 `- key: value` 形式
        const inlineMap = /^([A-Za-z_][A-Za-z0-9_-]*)\s*:\s*(.*)$/.exec(rest);
        if (inlineMap) {
          const item = { [inlineMap[1]]: parseScalar(inlineMap[2]) };
          const [child, next] = parseBlock(i + 1, ind + 2);
          arr.push(typeof child === 'object' && child && !Array.isArray(child) ? { ...item, ...child } : item);
          i = next;
          continue;
        }
        arr.push(parseScalar(rest));
        i += 1;
        continue;
      }

      const m = /^([A-Za-z_][A-Za-z0-9_-]*)\s*:\s*(.*)$/.exec(content);
      if (!m) throw new Error(`frontmatter 行无法解析：「${line}」`);
      const key = m[1];
      const rawValue = m[2].trim();

      if (rawValue === '' ) {
        // 后面可能是映射或序列
        const nextIdx = i + 1;
        let j = nextIdx;
        while (j < lines.length && isBlank(lines[j])) j += 1;
        if (j < lines.length && indentOf(lines[j]) > ind) {
          const [child, next] = parseBlock(j, indentOf(lines[j]));
          obj[key] = child;
          i = next;
          continue;
        }
        obj[key] = '';
        i += 1;
        continue;
      }

      // 块标量：保留原始换行
      if (rawValue === '|' || rawValue === '>' || rawValue === '|-' || rawValue === '>-') {
        const fold = rawValue.startsWith('>');
        const buf = [];
        let j = i + 1;
        let blockIndent = null;
        while (j < lines.length) {
          const l = lines[j];
          if (!l.trim()) { buf.push(''); j += 1; continue; }
          const li = indentOf(l);
          if (blockIndent === null) blockIndent = li;
          if (li < blockIndent) break;
          buf.push(l.slice(blockIndent));
          j += 1;
        }
        const joined = fold ? buf.join(' ').replace(/\s+/g, ' ').trim() : buf.join('\n').replace(/\n+$/, '');
        obj[key] = joined;
        i = j;
        continue;
      }

      obj[key] = parseScalar(rawValue);
      i += 1;
    }
    return [isArray && Object.keys(obj).length === 0 ? arr : obj, i];
  }

  const [data] = parseBlock(0, 0);
  return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
}

/** 拆分文档为 (frontmatter 对象, 正文) */
export function splitFrontmatter(raw) {
  const text = String(raw || '');
  // 允许文件以 BOM 或空行开头
  const start = text.replace(/^\uFEFF/, '');
  if (!FM_DELIM.test(start)) return { data: {}, content: start };

  const rest = start.replace(FM_DELIM, '');
  const end = /\r?\n---[ \t]*(?:\r?\n|$)/.exec(rest);
  if (!end) throw new Error('frontmatter 缺少结束的 --- 分隔行');

  const head = rest.slice(0, end.index);
  const content = rest.slice(end.index + end[0].length);
  return { data: parseFrontmatter(head), content };
}

/** 生成标题 id：保留中英文与数字，其余转连字符 */
export function slugify(str) {
  return String(str)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\p{Script=Han}\w-]/gu, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * 标题尾部的显式锚点：`## 添加软件源 #addapt`
 *
 * 锚点字符集限定为 [A-Za-z0-9_-]，且不允许跨过 `]`/`)`——否则遇到
 * `### [捐赠记录列表](/juanzeng#liebiao)` 这类「标题里带 Markdown 链接」的写法时，
 * 会把链接里的 `#liebiao` 甚至整段链接一起吃成锚点名。
 */
const EXPLICIT_ANCHOR = /^(.*?)\s+#([A-Za-z0-9_-]+)\s*$/;

/** 从标题原文中取纯文本：去掉 Markdown 链接语法、强调符号与行内代码标记 */
export function headingPlainText(text) {
  return String(text || '')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1') // [文字](链接) / ![alt](src) -> 文字
    .replace(/[`*_]/g, '')
    .trim();
}

/** 从标题原文中拆出 (显示文本, 显式锚点|null) */
export function splitAnchor(text) {
  const t = String(text || '').trim();
  const m = EXPLICIT_ANCHOR.exec(t);
  if (!m) return { text: headingPlainText(t), anchor: null };
  const display = m[1].trim();
  // 标题本身以 Markdown 链接结尾时（`[文字](/path#frag)`），
  // 末尾的 `#frag` 属于链接的一部分，不是显式锚点
  if (/\]\([^)]*$/.test(display)) return { text: headingPlainText(t), anchor: null };
  return { text: headingPlainText(display), anchor: m[2] };
}

const md = new MarkdownIt({
  html: true,
  linkify: true,
  typographer: false,
  breaks: false,
  highlight(code, lang) {
    if (lang && hljs.getLanguage(lang)) {
      try {
        return hljs.highlight(code, { language: lang, ignoreIllegals: true }).value;
      } catch {
        /* 落到纯文本转义 */
      }
    }
    return md.utils.escapeHtml(code);
  },
});

// 标题锚点：id 由 slugify 生成；显式锚点（`## 标题 #addapt`）在渲染后统一改写 id
md.use(anchor, {
  slugify: (text) => slugify(text),
  permalink: anchor.permalink.linkInsideHeader({
    symbol: '<i class="fa-solid fa-link" aria-hidden="true"></i>',
    placement: 'after',
    class: 'header-anchor',
    ariaHidden: true,
  }),
});

/* ---------- 代码块：右上角悬浮工具条（语言标签 + 复制按钮） ---------- */

const COPY_ICON = '<i class="fa-regular fa-copy" aria-hidden="true"></i>';

/**
 * 工具条 HTML。语言标签可为空（无语言信息的裸 <pre>）。
 * 工具条是滚动容器 <pre> 的兄弟节点，因此代码横向滚动时它不会跟着位移。
 */
export function codeToolbar(lang = '') {
  const label = lang ? `<span class="code-lang">${md.utils.escapeHtml(lang)}</span>` : '';
  return (
    '<div class="code-toolbar">' +
    label +
    '<button type="button" class="code-copy" title="复制代码" aria-label="复制代码">' +
    COPY_ICON +
    '</button>' +
    '</div>'
  );
}

/** 把一段 <pre>…</pre> 包成带工具条的代码块 */
export function wrapCodeBlock(html, lang = '') {
  const body = html.endsWith('\n') ? html.slice(0, -1) : html;
  const pre = lang
    ? body.replace('<pre>', `<pre data-lang="${md.utils.escapeHtml(lang)}">`)
    : body;
  return `<div class="code-block" data-code-block="1">${codeToolbar(lang)}${pre}</div>`;
}

const defaultFence = md.renderer.rules.fence;
md.renderer.rules.fence = (tokens, idx, options, env, self) => {
  const rendered = (defaultFence || self.renderToken)(tokens, idx, options, env, self);
  const lang = (tokens[idx].info || '').trim().split(/\s+/)[0];
  if (!lang) return rendered;
  // 只补语言标记；工具条的包装统一放在 renderMarkdown 的最后一步，
  // 让围栏代码块和正文里手写的裸 <pre> 走同一条路径（新闻里就有这种裸 <pre>）
  return rendered.replace('<pre>', `<pre data-lang="${md.utils.escapeHtml(lang)}">`);
};

/**
 * 给渲染结果里所有 <pre> 套上 .code-block 工具条。
 *
 * markdown-it 只把围栏代码块交给 fence 规则，正文里手写的 <pre> 属于 html_block，
 * 会原样透传；不在这一步统一包装的话，这类代码块要等浏览器跑完 JS 才有工具条，
 * 预渲染出来的 HTML 里是空的，抓取和禁用 JS 时都看不到。
 */
function wrapAllCodeBlocks(html) {
  return html.replace(/<pre(\s[^>]*)?>[\s\S]*?<\/pre>/g, (block, attrs = '') => {
    if (!block.startsWith('<pre')) return block;
    const m = /\bdata-lang="([^"]*)"/.exec(attrs || '');
    return wrapCodeBlock(block, m ? m[1] : '');
  });
}

md.use(taskLists, { enabled: false, label: true });

// 横向条目列表：::: list ... ::: 把内部的无序列表渲染成一行可换行的胶囊，
// 适合软件包清单这类短条目，避免竖向占满一屏
md.use(container, 'list', {
  render(tokens, idx) {
    return tokens[idx].nesting === 1 ? '<div class="md-list">' : '</div>';
  },
});

// 提示块：::: tip / warning / danger / note
const CALLOUTS = {
  tip: { icon: 'fa-solid fa-circle-info', cls: 'callout-tip', label: '提示' },
  warning: { icon: 'fa-solid fa-triangle-exclamation', cls: 'callout-warning', label: '注意' },
  danger: { icon: 'fa-solid fa-circle-exclamation', cls: 'callout-danger', label: '警告' },
  note: { icon: 'fa-regular fa-pen-to-square', cls: 'callout-note', label: '说明' },
};
for (const [name, opt] of Object.entries(CALLOUTS)) {
  md.use(container, name, {
    render(tokens, idx) {
      if (tokens[idx].nesting === 1) {
        return (
          `<div class="callout ${opt.cls}">` +
          `<div class="callout-title"><i class="${opt.icon}" aria-hidden="true"></i>${opt.label}</div>` +
          `<div class="callout-body">\n`
        );
      }
      return '</div></div>\n';
    },
  });
}

/**
 * 显式锚点处理（渲染后一遍完成）
 *
 * markdown-it-anchor 只能按标题文本生成 id，无法让 `## 标题 #addapt` 直接产出 id="addapt"。
 * 这里按顺序遍历渲染结果里的标题，把带显式锚点的标题 id 改成锚点名。
 * 顺序与 collectAnchors 的结果一一对应，不依赖 markdown-it 的内部行为。
 */
function applyExplicitAnchors(anchors, html) {
  let i = 0;
  return String(html).replace(/<h([1-6])\b([^>]*)>/g, (tag, level, attrs) => {
    const item = anchors[i++];
    if (!item || !item.anchor) return tag;
    return `<h${level}${attrs.replace(/\bid="[^"]*"/, `id="${item.anchor}"`)}>`;
  });
}

/** 把标题内自动生成的锚链接 href 改成显式锚点，保证复制/点击得到老锚点 URL */
function fixAnchorLinks(anchors, html) {
  let i = 0;
  return String(html).replace(/<h([1-6])\b[\s\S]*?<\/h\1>/g, (block) => {
    const item = anchors[i++];
    if (!item || !item.anchor) return block;
    return block.replace(/href="#[^"]*"/, `href="#${item.anchor}"`);
  });
}

/** 把 Markdown 正文渲染为 HTML */
export function renderMarkdown(body) {
  const raw = String(body || '');
  // 顺序很关键：先从「原始正文」收集显式锚点（此时 #anchor 还在标题里），
  // 再把标记摘掉去渲染，最后按收集结果回填 id 与锚链接。
  const anchors = collectAnchors(raw);
  const prepared = stripAnchorMarkers(raw);
  const html = md.render(prepared);
  const withCodeBlocks = wrapAllCodeBlocks(html);
  return fixAnchorLinks(anchors, applyExplicitAnchors(anchors, withCodeBlocks));
}

/**
 * 从原始正文按顺序收集标题及其显式锚点。
 *
 * 必须跳过围栏代码块内的行：代码块里以 `#` 开头的内容（例如 nginx/ini 配置的注释、
 * `### User to autologin for` 这类配置段落标题）不是标题。
 * 若把代码块内的 `#` 行也算进来，标题序号就会与 md.render() 的结果错位，
 * 后面所有显式锚点都会被写到错误的标题上。
 */
function collectAnchors(body) {
  const list = [];
  const lines = String(body || '').split(/\r?\n/);
  let fence = null; // 当前围栏标记（``` 或 ~~~），非空表示处于代码块内
  let inFence = false;

  for (const line of lines) {
    const fenceMatch = /^\s{0,3}(`{3,}|~{3,})/.exec(line);
    if (fenceMatch) {
      if (!inFence) {
        inFence = true;
        fence = fenceMatch[1][0];
      } else if (line.trim().startsWith(fence.repeat(3))) {
        inFence = false;
        fence = null;
      }
      continue;
    }
    if (inFence) continue;

    const m = /^(#{1,6})[ \t]+(.+?)[ \t]*$/.exec(line);
    if (!m) continue;
    // 不做 `*` 预剥离：splitAnchor 需要看到原始的 Markdown 链接形态来判断
    // 末尾的 #frag 究竟属于链接还是显式锚点
    const { text, anchor } = splitAnchor(m[2]);
    list.push({ level: m[1].length, text, anchor });
  }
  return list;
}

/**
 * 把标题尾部的 `#anchor` 从正文里摘掉，只留显示文本。
 * 同样只处理代码块之外的行（与 collectAnchors 保持一致）。
 */
function stripAnchorMarkers(body) {
  const lines = String(body || '').split(/\r?\n/);
  let inFence = false;
  let fence = null;

  return lines
    .map((line) => {
      const fenceMatch = /^\s{0,3}(`{3,}|~{3,})/.exec(line);
      if (fenceMatch) {
        if (!inFence) {
          inFence = true;
          fence = fenceMatch[1][0];
        } else if (line.trim().startsWith(fence.repeat(3))) {
          inFence = false;
          fence = null;
        }
        return line;
      }
      if (inFence) return line;

      const m = /^(#{1,6})[ \t]+(.+?)[ \t]*$/.exec(line);
      if (!m) return line;
      const { text: display, anchor: name } = splitAnchor(m[2]);
      return name ? `${m[1]} ${display}` : line;
    })
    .join('\n');
}

/** 渲染行内 Markdown（不含 <p> 包裹） */
export function renderInline(text) {
  return md.renderInline(String(text || ''));
}

/**
 * 去掉正文开头的第一个一级/二级标题。
 *
 * 适用场景：页面已用 frontmatter 的 title 渲染了可见大标题，
 * 而正文开头又重复写了一遍同样的标题（迁移自老站的 `# 标题` 写法）。
 * 只在该标题与页面标题「实质相同」时才去掉，避免误删真正的章节。
 */
export function stripLeadingTitle(body, title) {
  const text = String(body || '');
  const m = /^\s*#{1,2}[ \t]+(.+?)[ \t]*\r?\n/.exec(text);
  if (!m) return text;

  const norm = (s) =>
    String(s || '')
      .replace(/[`*_]/g, '')
      .replace(/\s*#[A-Za-z0-9_-]+\s*$/, '')
      .replace(/\s+/g, '')
      .trim();
  if (norm(m[1]) !== norm(title)) return text;
  return text.slice(m[0].length);
}

/** 从 Markdown 正文中提取 h2/h3 标题，用于页内目录（与渲染结果保持一致的 id） */
export function extractHeadings(body) {
  return collectAnchors(body)
    .filter((h) => h.level === 2 || h.level === 3)
    .map((h) => ({
      level: h.level,
      text: h.text,
      id: h.anchor || slugify(h.text),
    }));
}

/**
 * 解析一篇 Markdown 源文件
 * @param {string} raw  文件原始内容（含 frontmatter）
 * @param {string} path 文件路径，用于推导 slug
 */
export function parseDoc(raw, path = '') {
  const { data, content } = splitFrontmatter(raw);
  const slug =
    data.slug ||
    String(path)
      .split('/')
      .pop()
      .replace(/\.md$/, '');
  return {
    data: { ...data, slug },
    body: content,
    html: renderMarkdown(content),
    headings: extractHeadings(content),
    path,
  };
}

export { md };
