#!/usr/bin/env node
/**
 * 构建期预渲染（SSG）
 *
 * 用法（由 npm run build 串联）：
 *   vite build                                  # 客户端产物 -> dist/
 *   vite build --ssr src/entry-server.js --outDir dist-ssr
 *   node scripts/prerender.js                   # 逐路由输出静态 HTML
 *
 * 产出：
 *   dist/index.html                 首页
 *   dist/<slug>/index.html          内容页
 *   dist/news/<year>/<key>/index.html
 *   dist/<legacy>.htm               老站地址，直接输出同名文件以兼容外链
 *   dist/sitemap.xml                仅含规范路径（不含 .htm 别名，避免重复收录）
 *   dist/404.html                   静态托管默认错误页
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CLIENT_DIST = path.join(ROOT, 'dist');
const SSR_ENTRY = path.join(ROOT, 'dist-ssr', 'entry-server.js');

const SITE_URL = 'https://www.atzlinux.com';

const esc = (s = '') =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

/** 把页面专属 meta 写进骨架 HTML 的 <head> */
function injectHead(html, { title, description, url, ogType = 'website', noindex = false }) {
  return html
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
    .replace(
      /<meta\s+name="description"[\s\S]*?\/>/,
      `<meta name="description" content="${esc(description)}" />`,
    )
    .replace(/<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${esc(url)}" />`)
    .replace(
      /<meta\s+property="og:title"[\s\S]*?\/>/,
      `<meta property="og:title" content="${esc(title)}" />`,
    )
    .replace(
      /<meta\s+property="og:description"[\s\S]*?\/>/,
      `<meta property="og:description" content="${esc(description)}" />`,
    )
    .replace(/<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${esc(url)}" />`)
    .replace(/<meta property="og:type"[^>]*>/, `<meta property="og:type" content="${esc(ogType)}" />`)
    .replace(
      /<meta name="robots"[^>]*>/,
      `<meta name="robots" content="${noindex ? 'noindex, nofollow' : 'index, follow'}" />`,
    );
}

/** URL 路径 -> 输出文件路径 */
function outputFileFor(urlPath) {
  // 老站 .htm 地址：原样输出同名文件
  if (/\.html?$/i.test(urlPath)) {
    return path.join(CLIENT_DIST, urlPath.replace(/^\//, ''));
  }
  if (urlPath === '/') return path.join(CLIENT_DIST, 'index.html');
  return path.join(CLIENT_DIST, urlPath.replace(/^\//, ''), 'index.html');
}

function writeFile(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content, 'utf8');
}

async function main() {
  if (!fs.existsSync(SSR_ENTRY)) {
    throw new Error(`缺少 SSR 构建产物：${SSR_ENTRY}\n请先执行 npm run build（内含 vite build --ssr）`);
  }
  const shellPath = path.join(CLIENT_DIST, 'index.html');
  if (!fs.existsSync(shellPath)) {
    throw new Error(`缺少客户端产物：${shellPath}`);
  }
  const shell = fs.readFileSync(shellPath, 'utf8');

  const { render, prerenderTargets } = await import(pathToFileURL(SSR_ENTRY).href);
  const { canonical, legacy } = prerenderTargets();

  const canonicalPaths = [];
  let ok = 0;
  const failures = [];

  // 先渲染规范路由，再按同样的规范路由渲染老地址的静态文件
  const jobs = [
    ...canonical.map((route) => ({ route, output: route, sitemap: true })),
    ...legacy.map(({ route, output }) => ({ route, output, sitemap: false })),
  ];

  for (const job of jobs) {
    try {
      const { html, meta } = await render(job.route);
      const url = meta.url || SITE_URL + (job.route === '/' ? '/' : job.route);
      const page = injectHead(shell, {
        title: meta.title,
        description: meta.description,
        url,
        ogType: meta.ogType,
        noindex: meta.noindex,
      }).replace('<div id="app"></div>', `<div id="app">${html}</div>`);

      writeFile(outputFileFor(job.output), page);

      if (job.sitemap) canonicalPaths.push(url);
      ok += 1;
    } catch (err) {
      failures.push(`${job.output} (route ${job.route}): ${err.message}`);
    }
  }

  // 404 页
  try {
    const { html, meta } = await render('/404');
    const page = injectHead(shell, {
      title: meta.title || `页面不存在 - 铜豌豆 Linux`,
      description: meta.description,
      url: meta.url || `${SITE_URL}/404`,
    }).replace('<div id="app"></div>', `<div id="app">${html}</div>`);
    writeFile(path.join(CLIENT_DIST, '404.html'), page);
  } catch (err) {
    failures.push(`/404: ${err.message}`);
  }

  // sitemap：只收录内容页。编辑器（/editor）会预渲染成静态文件，
  // 但它是工具页、不进导航也 Disallow，所以不放进 sitemap。
  // 注意：canonicalPaths 里存的是完整 URL（meta.url），所以按 pathname 比对
  const SITEMAP_EXCLUDE = new Set(['/editor']);
  const inSitemap = (u) => !SITEMAP_EXCLUDE.has(new URL(u).pathname);
  const today = new Date().toISOString().slice(0, 10);
  const sitemap =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    canonicalPaths
      .filter(inSitemap)
      .sort()
      .map((u) => `  <url><loc>${esc(u)}</loc><lastmod>${today}</lastmod></url>`)
      .join('\n') +
    `\n</urlset>\n`;
  writeFile(path.join(CLIENT_DIST, 'sitemap.xml'), sitemap);

  // robots.txt
  writeFile(
    path.join(CLIENT_DIST, 'robots.txt'),
    `User-agent: *\nAllow: /\nDisallow: /editor\n\nSitemap: ${SITE_URL}/sitemap.xml\n`,
  );

  console.log(
    `[prerender] 已渲染 ${ok} 个页面，sitemap ${canonicalPaths.filter(inSitemap).length} 条`,
  );
  if (failures.length) {
    console.error(`[prerender] ${failures.length} 个页面渲染失败：`);
    for (const f of failures) console.error('  - ' + f);
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error('[prerender] 失败：', err);
  process.exit(1);
});
