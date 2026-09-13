import { createApp } from 'vue';

import 'bootstrap/dist/css/bootstrap.min.css';
// Font Awesome 按需引入：核心样式 + 实际用到的三套，不引 all.min.css（含 v4 兼容层）
import '@fortawesome/fontawesome-free/css/fontawesome.min.css';
import '@fortawesome/fontawesome-free/css/solid.min.css';
import '@fortawesome/fontawesome-free/css/regular.min.css';
import '@fortawesome/fontawesome-free/css/brands.min.css';
import './styles/global.css';

import App from './App.vue';
import { createAppRouter } from './router/index.js';
import { setPageMeta } from './utils/seo.js';
import { SITE_NAME } from './site.js';

const router = createAppRouter();

// 路由切换后同步页面 meta；内容页 / 新闻页在组件内用自身 frontmatter 覆盖
router.afterEach((to) => {
  if (to.name === 'doc' || to.name === 'news-detail' || to.name === 'news-legacy') return;
  const meta = to.meta || {};
  const suffix = to.name === 'home' ? '' : meta.title;
  setPageMeta({
    title: suffix,
    description: meta.desc,
    path: to.path,
  });
});

// 兜底：未匹配到的路由也给出正确标题
router.onError(() => setPageMeta({ title: '页面出错', path: '/' }));

const app = createApp(App);
app.use(router);
app.mount('#app');

export { SITE_NAME };
