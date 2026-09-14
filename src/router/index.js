/**
 * 路由表：浏览器端（main.js）与构建期预渲染（entry-server.js）共用。
 *
 * 页面组件全部同步引入（不做路由懒加载）：一是切页无 chunk 等待、手感接近原生，
 * 二是构建期 SSG 预渲染时懒加载组件在服务端解析不可靠，会导致正文为空。
 */
import { createRouter, createWebHistory, createMemoryHistory } from 'vue-router';

import Home from '../views/Home.vue';
import Download from '../views/Download.vue';
import Software from '../views/Software.vue';
import NewsList from '../views/NewsList.vue';
import NewsDetail from '../views/NewsDetail.vue';
import DocPage from '../views/DocPage.vue';
import DocsIndex from '../views/DocsIndex.vue';
import Yjaz from '../views/Yjaz.vue';
import SectionList from '../views/SectionList.vue';
import SectionDetail from '../views/SectionDetail.vue';
import NotFound from '../views/NotFound.vue';
import Editor from '../views/Editor.vue';
import { loadContent, newsList, docs } from '../content/index.js';
import { loadSections, skills, faq } from '../content/sections.js';
import { aliasesFor, LEGACY_ALIASES, HOME_ANCHOR_ROUTES } from '../content/legacy.js';
import { handleRouteScroll } from '../utils/scroll.js';

/** 为路由补上 legacy 别名（空数组则不加，避免生成无意义的 alias） */
function withAliases(route) {
  const alias = aliasesFor(route.path);
  return alias.length ? { ...route, alias } : route;
}

export function createRoutes() {
  loadContent();
  loadSections();

  return [
    withAliases({ path: '/', name: 'home', component: Home, meta: { title: '' } }),
    withAliases({
      path: '/download',
      name: 'download',
      component: Download,
      meta: { title: '下载', desc: '《铜豌豆 Linux》操作系统 iso 安装文件下载，提供国内多个镜像站点。' },
    }),
    withAliases({
      path: '/software',
      name: 'software',
      component: Software,
      meta: {
        title: '软件',
        desc: '铜豌豆 Linux 软件生态：QQ、微信、WPS、百度网盘等常用中文软件收录情况。',
      },
    }),
    withAliases({
      path: '/news',
      name: 'news',
      component: NewsList,
      meta: { title: '新闻', desc: '《铜豌豆 Linux》项目新闻与版本发布公告。' },
    }),
    { path: '/news/:year', name: 'news-year', component: NewsList, props: true },
    { path: '/news/:year/:key', name: 'news-detail', component: NewsDetail, props: true },
    // 老站新闻地址是大写目录名 + .htm 后缀，组件内部会规范化 key
    { path: '/News/:year/:key', name: 'news-legacy', component: NewsDetail, props: true },
    withAliases({
      path: '/docs',
      name: 'docs',
      component: DocsIndex,
      meta: { title: '文档', desc: '《铜豌豆 Linux》使用与开发文档索引。' },
    }),

    // 一键安装脚本：11 / 12 版本合并为一个页面，用 Tab 切换（老站是两个独立页面）
    withAliases({
      path: '/yjaz',
      name: 'yjaz',
      component: Yjaz,
      meta: {
        title: '一键安装脚本',
        desc: '在 Debian 及 Debian 系发行版上，用铜豌豆一键安装脚本一次性装好 QQ、微信、WPS、中文字体等常用中文软件，支持 11 与 12 版本。',
      },
    }),

    // 使用技巧 / 常见问题：列表页 + 单篇详情页
    {
      path: '/skills',
      name: 'skills',
      component: SectionList,
      props: { section: 'skills', modal: true },
      meta: { title: '使用技巧' },
    },
    {
      path: '/skills/:slug',
      name: 'skills-detail',
      component: SectionDetail,
      props: (route) => ({ section: 'skills', slug: route.params.slug }),
    },
    {
      path: '/faq',
      name: 'faq',
      component: SectionList,
      props: { section: 'faq', modal: true },
      meta: { title: '常见问题' },
    },
    {
      path: '/faq/:slug',
      name: 'faq-detail',
      component: SectionDetail,
      props: (route) => ({ section: 'faq', slug: route.params.slug }),
    },

    // 站点 Markdown 编辑器：项目内的一个页面，不进主导航，也不进 sitemap
    // （必须排在下面的 /:slug 之前，否则会被当成 slug 为 editor 的内容页）
    {
      path: '/editor',
      name: 'editor',
      component: Editor,
      meta: { title: 'Markdown 编辑器', desc: '站点内容维护工具：按引导新建或打开 Markdown 文章。' },
    },

    // 普通内容页：/yjaz、/devel 等均由 content/docs 的 slug 驱动
    { path: '/:slug', name: 'doc', component: DocPage, props: true },
    { path: '/404', name: 'notfound', component: NotFound },
  ];
}

export function createAppRouter({ ssr = false } = {}) {
  const router = createRouter({
    history: ssr ? createMemoryHistory() : createWebHistory(),
    routes: createRoutes(),
    // 路由切换后的滚动统一交给 src/utils/scroll.js（见下方 afterEach），
    // 因为 scrollBehavior 执行时新页面还没完成布局，滚到顶部会被覆盖
  });

  /**
   * 老地址规范化（构建期预渲染同样会经过这里）
   *
   * 0. 老首页的页内锚点：老首页整段安装教程已拆成独立页面，
   *    `/#partman`、`/#login` 这类「首页 + hash」改为跳到对应新页面（HOME_ANCHOR_ROUTES）。
   * 1. 显式别名表优先：`/skills-tech.htm`、`/allpackages.htm` 这类地址在
   *    LEGACY_ALIASES 里登记过，直接跳到对应新页面。
   * 2. 其余 `.htm/.html` 一律去后缀：老站所有地址都带 .htm，去后缀后多数能命中
   *    规范路由（如 `/devel.htm` -> `/devel`）。
   * 3. `/News/...` -> `/news/...`：老站新闻目录名是大写。
   * 4. `/skills#grubcfg` -> `/skills/grubcfg`：内容拆分为单篇后，老锚点应落到对应单篇，
   *    而不是停在列表页顶部。只有该 slug 确实存在时才跳，避免误伤真实页内锚点。
   */
  router.beforeEach((to) => {
    let path = to.path;
    let changed = false;

    // 0) 老首页页内锚点：教程已拆成独立页面，改跳过去
    if (path === '/' && to.hash) {
      const target = HOME_ANCHOR_ROUTES[to.hash.slice(1)];
      if (target) {
        const [targetPath, targetHash] = target.split('#');
        return {
          path: targetPath,
          hash: targetHash ? `#${targetHash}` : '',
          query: to.query,
          replace: true,
        };
      }
    }

    // 1) 显式别名（别名目标可能自带 hash，如 '/yjaz#v11'，需要拆开分别传）
    if (LEGACY_ALIASES[path]) {
      const target = LEGACY_ALIASES[path];
      const [targetPath, targetHash] = target.split('#');
      return {
        path: targetPath,
        hash: targetHash ? `#${targetHash}` : to.hash,
        query: to.query,
        replace: true,
      };
    }

    // 2) 去 .htm / .html 后缀
    if (/\.html?$/i.test(path)) {
      path = path.replace(/\.html?$/i, '');
      if (path === '/index' || path === '') path = '/';
      changed = true;
    }
    // 3) 新闻目录名统一为小写
    if (path.startsWith('/News/')) {
      path = '/news/' + path.slice('/News/'.length);
      changed = true;
    }

    if (changed) {
      return { path: path === '' ? '/' : path, hash: to.hash, query: to.query, replace: true };
    }
    return true;
  });

  // 导航完成后处理滚动（含回到顶部与页内锚点定位）
  router.afterEach((to) => {
    void handleRouteScroll(to);
  });

  return router;
}

/**
 * 预渲染需要枚举的全部规范路由：
 * 固定页面 + 全部内容页 + 使用技巧/常见问题单篇 + 全部新闻页 + 年份归档。
 */
export function allCanonicalPaths() {
  loadContent();
  loadSections();
  const paths = new Set(['/', '/download', '/software', '/news', '/docs', '/skills', '/faq', '/yjaz', '/editor']);

  for (const doc of docs.values()) {
    if (doc.data.noindex) continue;
    paths.add(doc.route);
  }
  for (const item of skills.values()) paths.add(item.route);
  for (const item of faq.values()) paths.add(item.route);
  for (const n of newsList) paths.add(n.route);
  for (const y of new Set(newsList.map((n) => n.year))) paths.add(`/news/${y}`);

  return [...paths];
}
