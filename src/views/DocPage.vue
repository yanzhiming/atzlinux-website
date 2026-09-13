<script setup>
/**
 * 内容页：渲染 content/docs/<slug>.md。
 * 兼容老站 .htm 地址（如 /devel.htm 会解析到 devel 文档）。
 *
 * 页内目录（TOC）：
 *  - 桌面端右侧粘性目录 + 移动端底部浮动抽屉，同一份数据、同一个激活项
 *  - 激活项由滚动位置驱动（scroll spy）：固定导航条高度以下的最后一个标题即当前小节
 *  - 点击目录项走 router.push({ hash })，由路由的 scrollBehavior 统一处理
 *    「导航条高度 + 间距」的落点，避免裸 <a href="#x"> 被固定导航条遮住标题
 */
import { computed, watchEffect, watch, ref, onMounted, onUnmounted, nextTick } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import MarkdownBody from '../components/MarkdownBody.vue';
import { getDoc } from '../content/index.js';
import { stripHtm, LEGACY_DOC_SLUGS } from '../content/legacy.js';
import { setPageMeta } from '../utils/seo.js';

const props = defineProps({
  slug: { type: String, default: '' },
});
const route = useRoute();
const router = useRouter();

/** 从 props / 路由参数解析出真实 slug（去 .htm 后缀 + 别名映射） */
const resolvedSlug = computed(() => {
  const raw = props.slug || route.params.slug || '';
  const base = stripHtm(raw);
  return LEGACY_DOC_SLUGS[base] || base;
});

const doc = computed(() => getDoc(resolvedSlug.value));

const toc = computed(() => (doc.value?.data?.toc === false ? [] : doc.value?.headings || []));

/** 移动端目录抽屉是否展开 */
const tocOpen = ref(false);

watchEffect(() => {
  if (!doc.value) {
    setPageMeta({ title: '页面不存在', path: route.path });
    return;
  }
  setPageMeta({
    title: doc.value.data.title,
    description: doc.value.data.description,
    path: doc.value.route,
    keywords: doc.value.data.keywords,
  });
});

/* ---------------- 滚动定位（scroll spy） ---------------- */

/** 当前激活的标题 id，未匹配到任何标题时为 null */
const activeId = ref('');
/** 正文标题节点，索引与 toc 一一对应 */
const headingEls = ref([]);
/** 各标题在文档中的绝对 top（滚动时无需反复 layout，减少卡顿） */
let headingTops = [];

const rootEl = ref(null);
const articleRef = ref(null);

function isActive(id) {
  return activeId.value === id;
}

/** 采集标题位置。使用相对文档的绝对坐标，避免滚动中反复读取布局。 */
function measureHeadings() {
  const article = articleRef.value;
  if (!article) return;
  const els = toc.value.map((h) => article.querySelector(`#${cssEscape(h.id)}`));
  headingEls.value = els;
  const scrollY = window.scrollY;
  headingTops = els.map((el) => (el ? el.getBoundingClientRect().top + scrollY : Infinity));
}

/** 简易 CSS 选择器转义：中文 id 一般不需要转义，但 # 开头为数字等情况需要 */
function cssEscape(id) {
  const s = String(id);
  if (window.CSS && typeof window.CSS.escape === 'function') return window.CSS.escape(s);
  return s.replace(/[^a-zA-Z0-9_\u4e00-\u9fff-]/g, '\\$&');
}

function navHeight() {
  return (
    parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 68
  );
}

/** 计算当前小节：落在「导航条下方 + 缓冲」之上的最后一个标题 */
function updateActive() {
  if (!headingTops.length) {
    activeId.value = '';
    return;
  }
  const threshold = window.scrollY + navHeight() + 24;

  // 已经滚到页面底部：直接高亮最后一个小节，避免最后一个短小节永远选不中
  const atBottom =
    window.innerHeight + window.scrollY >=
    document.documentElement.scrollHeight - 4;
  if (atBottom) {
    activeId.value = toc.value[toc.value.length - 1]?.id || '';
    return;
  }

  let idx = -1;
  for (let i = 0; i < headingTops.length; i += 1) {
    if (headingTops[i] <= threshold) idx = i;
    else break;
  }
  // 尚未到达第一个标题时，默认高亮第一个
  activeId.value = toc.value[idx < 0 ? 0 : idx]?.id || '';
}

let ticking = false;
function onScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    updateActive();
  });
}

function onResize() {
  measureHeadings();
  updateActive();
}

/** 点击目录项：交给路由处理落点，同时更新 URL hash 与激活态 */
function goHeading(id) {
  activeId.value = id;
  tocOpen.value = false;
  router.push({ path: doc.value?.route || route.path, hash: `#${id}` });
}

onMounted(async () => {
  await nextTick();
  measureHeadings();
  updateActive();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize);
  // 正文里的图片与字体是异步落位的，加载完成后标题位置会变，需要重新采集
  window.addEventListener('load', onResize, { once: true });
  for (const img of articleRef.value?.querySelectorAll('img') || []) {
    if (!img.complete) img.addEventListener('load', onResize, { once: true });
  }
});

onUnmounted(() => {
  window.removeEventListener('scroll', onScroll);
  window.removeEventListener('resize', onResize);
  window.removeEventListener('load', onResize);
});

// 切换文档时重新采集标题位置
watch(
  () => doc.value?.route,
  async () => {
    await nextTick();
    measureHeadings();
    updateActive();
  },
);

// 路由 hash 变化（含从别处跳转过来）时同步激活项
watchEffect(() => {
  const h = route.hash?.replace(/^#/, '');
  if (h && toc.value.some((t) => t.id === h)) activeId.value = h;
});
</script>


<template>
  <div class="container py-4 py-lg-5">
    <template v-if="doc">
      <div class="row g-4 g-xl-5">
        <div class="col-xl-9">
          <nav class="doc-breadcrumb mb-3" aria-label="面包屑">
            <router-link to="/">首页</router-link>
            <i class="fa-solid fa-angle-right mx-2" aria-hidden="true"></i>
            <span>{{ doc.data.group || '文档' }}</span>
            <i class="fa-solid fa-angle-right mx-2" aria-hidden="true"></i>
            <span class="text-body">{{ doc.data.title }}</span>
          </nav>

          <!-- 移动端/平板：底部浮动目录抽屉（与桌面端共用同一份数据与激活项） -->
          <div v-if="toc.length > 2" class="toc-mobile-wrap d-xl-none">
            <Transition name="tocfade">
              <div v-if="tocOpen" class="toc-sheet-backdrop" @click="tocOpen = false"></div>
            </Transition>
            <Transition name="tocsheet">
              <div v-if="tocOpen" class="toc-sheet" role="dialog" aria-label="本页目录">
                <div class="toc-sheet-head">
                  <span class="fw-semibold"><i class="fa-solid fa-list-ul me-2" aria-hidden="true"></i>本页目录</span>
                  <button
                    type="button"
                    class="btn-close"
                    aria-label="关闭目录"
                    @click="tocOpen = false"
                  ></button>
                </div>
                <ul class="list-unstyled toc-sheet-list mb-0">
                  <li v-for="h in toc" :key="h.id" :class="['lvl-' + h.level, { active: isActive(h.id) }]">
                    <a
                      :href="'#' + h.id"
                      :aria-current="isActive(h.id) ? 'location' : undefined"
                      @click.prevent="goHeading(h.id)"
                    >{{ h.text }}</a>
                  </li>
                </ul>
              </div>
            </Transition>
            <button
              type="button"
              class="toc-fab"
              :aria-expanded="tocOpen ? 'true' : 'false'"
              aria-label="打开本页目录"
              @click="tocOpen = !tocOpen"
            >
              <i :class="['fa-solid', tocOpen ? 'fa-xmark' : 'fa-list-ul']" aria-hidden="true"></i>
              <span class="toc-fab-label">目录</span>
            </button>
          </div>

          <article ref="articleRef" class="doc-article">
            <MarkdownBody :html="doc.html" />
          </article>

        </div>

        <!-- 桌面端：右侧粘性目录（xl 及以上显示） -->
        <aside class="col-xl-3 d-none d-xl-block">
          <div class="doc-side">
            <div v-if="toc.length > 2" class="toc-card">
              <div class="toc-title"><i class="fa-solid fa-list-ul me-2" aria-hidden="true"></i>本页目录</div>
              <ul class="list-unstyled toc-list mb-0">
                <li v-for="h in toc" :key="h.id" :class="['lvl-' + h.level, { active: isActive(h.id) }]">
                  <a
                    :href="'#' + h.id"
                    :aria-current="isActive(h.id) ? 'location' : undefined"
                    @click.prevent="goHeading(h.id)"
                  >{{ h.text }}</a>
                </li>
              </ul>
            </div>
          </div>
        </aside>
      </div>
    </template>

    <!-- 未找到对应文档 -->
    <div v-else class="text-center py-5">
      <i class="fa-regular fa-face-frown page-icon d-block mb-3" aria-hidden="true"></i>
      <h1 class="h4">未找到页面</h1>
      <p class="text-secondary">
        没有找到与
        <code>{{ route.path }}</code>
        对应的内容。
      </p>
      <router-link to="/" class="btn btn-primary">返回首页</router-link>
    </div>
  </div>
</template>

<style scoped>
.doc-breadcrumb {
  font-size: 0.875rem;
  color: var(--bs-secondary-color);
}
.doc-breadcrumb a {
  color: var(--bs-secondary-color);
  text-decoration: none;
}
.doc-breadcrumb a:hover {
  color: var(--bs-primary);
}

.doc-article :deep(.markdown-body > h1:first-child) {
  margin-top: 0;
}

.doc-side {
  position: sticky;
  top: calc(var(--nav-h, 68px) + 20px);
  max-height: calc(100vh - var(--nav-h, 68px) - 40px);
  overflow-y: auto;
}
.toc-card {
  border: 1px solid var(--atz-surface-border);
  border-radius: 0.7rem;
  background: var(--atz-surface);
  padding: 1rem 1.1rem;
}
.toc-title {
  font-size: 0.9rem;
  font-weight: 700;
  margin-bottom: 0.7rem;
  color: var(--bs-body-color);
}
.toc-list {
  font-size: 0.875rem;
  border-left: 2px solid var(--atz-surface-border);
}
.toc-list li a {
  display: block;
  padding: 0.28rem 0 0.28rem 0.7rem;
  margin-left: -2px;
  border-left: 2px solid transparent;
  color: var(--bs-secondary-color);
  text-decoration: none;
  line-height: 1.5;
}
.toc-list li a:hover {
  color: var(--bs-primary);
  border-left-color: var(--bs-primary);
}
/* 当前所在小节：左侧色条 + 品牌色 + 加粗，滚动时实时跟随 */
.toc-list li.active a,
.toc-list li.active a:hover {
  color: var(--bs-primary);
  border-left-color: var(--bs-primary);
  font-weight: 600;
}
.toc-list li.lvl-3 a {
  padding-left: 1.5rem;
  font-size: 0.83rem;
}
.toc-mobile-wrap {
  /* 容器只负责提供定位上下文，本身不占布局高度 */
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 1040;
}
.toc-fab {
  position: absolute;
  left: 0;
  top: 40%;
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.6rem 0.7rem;
  border: 1px solid var(--atz-surface-border);
  border-left: none;
  border-radius: 0 0.6rem 0.6rem 0;
  background: var(--bs-body-bg);
  color: var(--bs-body-color);
  font-size: 0.8rem;
  box-shadow: 0 0.25rem 0.75rem rgba(0, 0, 0, 0.18);
  transition: background-color 0.15s ease, color 0.15s ease;
}
.toc-fab:hover {
  background: var(--atz-brand);
  border-color: var(--atz-brand);
  color: #fff;
}
.toc-fab-label {
  font-weight: 500;
  writing-mode: vertical-rl;
  letter-spacing: 0.15em;
  font-size: 0.75rem;
}

/* 抽屉展开时从底部升起；移动端回到顶部按钮位于右下角，这里整体上移避让 */
.toc-sheet-backdrop {
  position: absolute;
  inset: 0;
  pointer-events: auto;
  background: rgba(0, 0, 0, 0.45);
}
.toc-sheet {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  pointer-events: auto;
  max-height: 70vh;
  display: flex;
  flex-direction: column;
  background: var(--bs-body-bg);
  border-radius: 1rem 1rem 0 0;
  box-shadow: 0 -0.5rem 1.5rem rgba(0, 0, 0, 0.25);
}
.toc-sheet-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem 1.25rem;
  border-bottom: 1px solid var(--atz-surface-border);
  font-size: 0.95rem;
}
.toc-sheet-list {
  overflow-y: auto;
  padding: 0.5rem 0 1.25rem;
  border-left: 2px solid var(--atz-surface-border);
  margin: 0 1.25rem 0.75rem;
  font-size: 0.95rem;
}
.toc-sheet-list li a {
  display: block;
  padding: 0.45rem 0 0.45rem 0.85rem;
  margin-left: -2px;
  border-left: 2px solid transparent;
  color: var(--bs-secondary-color);
  text-decoration: none;
}
.toc-sheet-list li.lvl-3 a {
  padding-left: 1.75rem;
  font-size: 0.9rem;
}
.toc-sheet-list li.active a {
  color: var(--bs-primary);
  border-left-color: var(--bs-primary);
  font-weight: 600;
}
.tocsheet-enter-active,
.tocsheet-leave-active {
  transition: transform 0.24s cubic-bezier(0.4, 0, 0.2, 1);
}
.tocsheet-enter-from,
.tocsheet-leave-to {
  transform: translateY(100%);
}
.tocfade-enter-active,
.tocfade-leave-active {
  transition: opacity 0.2s ease;
}
.tocfade-enter-from,
.tocfade-leave-to {
  opacity: 0;
}

</style>
