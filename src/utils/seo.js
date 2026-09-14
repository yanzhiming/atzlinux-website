/**
 * SEO 元信息：SPA 路由切换时同步 title / description / canonical / OG 标签。
 *
 * 同一份逻辑同时服务两个场景：
 *  - 浏览器：写入 document.head
 *  - Node（SSG 预渲染）：没有 document，只把结果记录到内存，由 prerender.js 写进静态 <head>
 * 这样页面组件只需调用一次 setPageMeta，两种产物天然一致。
 */
import { SITE_NAME, SITE_URL, SITE_DESC, SITE_KEYWORDS } from '../site.js';

const isBrowser = typeof document !== 'undefined';
const isNode = typeof process !== 'undefined' && !!process.versions?.node;

/** SSG 阶段收集到的最近一次 meta（浏览器端不使用） */
let captured = null;

function upsertMeta(attr, key, content) {
  if (!isBrowser || !content) return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href) {
  if (!isBrowser) return;
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

/** 生成规范 URL（去掉 legacy 的 .htm 后缀，规整尾部斜杠） */
export function canonicalUrl(path = '/') {
  let clean = String(path).replace(/\.html?$/i, '');
  if (clean === '/index' || clean === '') clean = '/';
  clean = clean.replace(/\/+$/, '');
  return SITE_URL + (clean || '/');
}

/**
 * 设置当前页面的 SEO 元信息
 * @param {object} o
 * @param {string} [o.title]       页面标题（不含站点后缀）
 * @param {string} [o.description]
 * @param {string} [o.path]        规范路径
 * @param {string} [o.ogType]
 * @param {string} [o.keywords]
 */
/**
 * @param {object} opts
 * @param {boolean} [opts.noindex] true 时写 noindex, nofollow（工具页等不想被收录的页面）
 */
export function setPageMeta({ title, description, path = '/', ogType = 'website', keywords, noindex = false } = {}) {
  const fullTitle = title
    ? `${title} - ${SITE_NAME}`
    : `${SITE_NAME} - 基于 Debian 的中文 Linux 操作系统`;
  const desc = description || SITE_DESC;
  const url = canonicalUrl(path);

  const meta = { title: fullTitle, description: desc, url, ogType, keywords: keywords || SITE_KEYWORDS, noindex };

  if (isNode) captured = meta;
  if (!isBrowser) return;

  document.title = meta.title;
  upsertMeta('name', 'description', desc);
  upsertMeta('name', 'keywords', meta.keywords);
  upsertMeta('property', 'og:title', meta.title);
  upsertMeta('property', 'og:description', desc);
  upsertMeta('property', 'og:url', url);
  upsertMeta('property', 'og:type', ogType);
  upsertCanonical(url);
  if (noindex) upsertMeta('name', 'robots', 'noindex, nofollow');
}

/** 取出并清空 SSG 阶段收集的 meta（仅预渲染使用） */
export function takeCapturedMeta() {
  const m = captured;
  captured = null;
  return m;
}

export { SITE_NAME, SITE_URL, SITE_DESC };
