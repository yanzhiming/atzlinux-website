/**
 * SSG 预渲染入口（构建期在 Node 中执行）。
 *
 * 为什么需要它：本站是 Vue SPA，直接部署会让所有 URL 返回同一份空壳 HTML，
 * 搜索引擎抓不到正文、首屏也要等 JS 执行完才可见。这里用服务端渲染为每个路由
 * 预先生成带完整正文与专属 meta 的静态 HTML。
 */
import { createSSRApp } from 'vue';
import { renderToString } from 'vue/server-renderer';

import App from './App.vue';
import { createAppRouter, allCanonicalPaths } from './router/index.js';
import { loadContent, newsList } from './content/index.js';
import { LEGACY_ALIASES } from './content/legacy.js';
import { takeCapturedMeta, canonicalUrl, SITE_NAME, SITE_DESC } from './utils/seo.js';

/**
 * 预渲染需要生成静态文件的所有路径。
 *
 * 产出两份：
 *  - canonical：规范路由（/devel、/skills/grubcfg、/news/2024/...），进 sitemap
 *  - legacy：老站 .htm 地址，只生成静态文件以兼容外链，不进 sitemap
 *
 * 老地址在渲染时会先规范化为对应的规范路由，这样 /skills.htm 得到的是使用技巧
 * 列表页的真实内容与 canonical，而不是一个空壳。
 */
export function prerenderTargets() {
  loadContent();
  const canonical = allCanonicalPaths();
  const canonicalSet = new Set(canonical);

  const legacy = [];
  for (const item of newsList) {
    legacy.push({ output: `/News/${item.year}/${item.key}.htm`, route: item.route });
  }
  for (const [oldPath, target] of Object.entries(LEGACY_ALIASES)) {
    // 别名目标可能带 hash（如 '/yjaz#v11'），拆开：route 交给路由解析，hash 用于定位 Tab
    const [targetPath, targetHash] = target.split('#');
    if (!canonicalSet.has(targetPath)) continue;
    legacy.push({
      output: oldPath,
      route: targetHash ? `${targetPath}#${targetHash}` : targetPath,
    });
  }

  // 去重（同一 output 只保留一次）
  const seen = new Set();
  const uniqueLegacy = legacy.filter((x) => !seen.has(x.output) && seen.add(x.output));

  return { canonical, legacy: uniqueLegacy };
}

/**
 * 渲染单个路径
 * @param {string} url 形如 /devel 或 /devel.htm
 * @returns {Promise<{html: string, meta: {title: string, description: string, url: string, ogType: string}}>}
 */
export async function render(url) {
  loadContent();
  takeCapturedMeta(); // 清掉上一次渲染可能残留的 meta

  const app = createSSRApp(App);
  const router = createAppRouter({ ssr: true });
  app.use(router);

  router.push(url);
  await router.isReady();

  const html = await renderToString(app);

  const current = router.currentRoute.value;
  // 页面组件通过 setPageMeta 设置的 meta 优先；没有设置时退回路由表声明
  const captured = takeCapturedMeta();
  const meta = captured || {
    title: current.meta?.title ? `${current.meta.title} - ${SITE_NAME}` : `${SITE_NAME} - 中文 Linux 操作系统`,
    description: current.meta?.desc || SITE_DESC,
    url: canonicalUrl(current.path),
    ogType: 'website',
  };

  return { html, meta };
}
