<script setup>
/**
 * 分类内容列表页：使用技巧 / 常见问题共用。
 *
 * 两种交互模式（由 modal 属性切换）：
 *  - 默认（使用技巧）：卡片点击后跳转单篇页面 /<section>/<slug>
 *  - modal（常见问题）：卡片点击后在原地弹出模态框展示内容，
 *    URL 同步为 /faq#<slug>，因此老地址 /faq#sudo 与新地址都能直接打开对应答案，
 *    关闭模态框则回到列表（清掉 hash）
 */
import { computed, ref, watch, watchEffect, onMounted, onUnmounted, nextTick } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import PageHeader from '../components/PageHeader.vue';
import MarkdownBody from '../components/MarkdownBody.vue';
import { SECTIONS, sectionList, sectionCategories, anchorIndex } from '../content/sections.js';
import { renderMarkdown, stripLeadingTitle } from '../content/markdown.js';
import { setPageMeta } from '../utils/seo.js';

const props = defineProps({
  section: { type: String, required: true },
  /** true 时点击卡片弹出模态框，而不是跳转单篇 */
  modal: { type: Boolean, default: false },
});

const route = useRoute();
const router = useRouter();

const meta = computed(() => SECTIONS[props.section] || SECTIONS.skills);
const all = computed(() => sectionList(props.section));
const groups = computed(() => [...sectionCategories(props.section).entries()]);

/** 展示用的分组（保持原分组顺序） */
const visibleGroups = computed(() => groups.value.filter(([, list]) => list.length > 0));

/* ---------------- 模态框模式 ---------------- */

/** 本地记录的打开项；同时用于响应地址栏 hash（直接访问 /faq#sudo 的场景） */
const openSlug = ref('');

/**
 * 把一个 hash 解析成"应该打开哪一条"的 slug。
 *
 * hash 有两种来源：
 *  1. 条目自身的 slug（/skills#grubcfg、/faq#sudo）——直接命中
 *  2. 条目内部子节的锚点（/skills#nodm、/skills#intel_gpu_top）
 *     ——老站是"一篇长文 + 页内锚点"，拆成单篇后这些锚点要落到所属那一篇
 */
function resolveSlug(hash) {
  const name = String(hash || '').replace(/^#/, '');
  if (!name) return '';
  if (all.value.some((it) => it.data.slug === name)) return name;
  const hit = anchorIndex(props.section).get(name);
  return hit ? hit.slug : '';
}

/** 当前打开的条目，未打开时为 null */
const activeSlug = computed(() => {
  if (!props.modal) return null;
  const fromUrl = resolveSlug(route.hash);
  const fromLocal = openSlug.value && all.value.some((it) => it.data.slug === openSlug.value)
    ? openSlug.value
    : '';
  return fromLocal || fromUrl || null;
});

const activeItem = computed(() =>
  activeSlug.value ? all.value.find((it) => it.data.slug === activeSlug.value) : null,
);

const activeHtml = computed(() =>
  activeItem.value
    ? renderMarkdown(stripLeadingTitle(activeItem.value.body, activeItem.value.data.title))
    : '',
);

/** 条目链接：modal 模式用 hash（可复制、可直接打开对应答案），否则用单篇路由 */
function itemHref(it) {
  return props.modal ? `${meta.value.base}#${it.data.slug}` : it.route;
}

/**
 * 原地更新地址栏，不触发 history 导航。
 *
 * 模态框只是"打开哪一条"的状态，用 pushState / router.push 会产生一次历史记录条目，
 * 浏览器随后会按新 hash 做一次原生"滚动到锚点"——而该锚点并不存在，
 * 于是整页被拉到顶部。改用 replaceState：只改 URL，不产生导航，也就不会滚动。
 */
function setHashSilently(slug) {
  if (typeof window === 'undefined') return;
  const url = slug ? `${meta.value.base}#${slug}` : meta.value.base;
  window.history.replaceState(window.history.state, '', url);
}

/**
 * 点击条目：
 *  - modal 模式：拦截默认跳转，把 slug 写进 hash 打开模态框（不触发滚动）
 *  - 普通模式：交给前端路由，避免整页刷新
 */
function onItemClick(it, event) {
  if (props.modal) {
    event.preventDefault();
    setHashSilently(it.data.slug);
    openSlug.value = it.data.slug;
    return;
  }
  // 保留 Ctrl/Cmd 点击新窗口打开等浏览器默认行为
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
  event.preventDefault();
  router.push(it.route);
}

/** 关闭模态框：清掉 hash，回到列表（不触发滚动） */
function closeModal() {
  openSlug.value = '';
  setHashSilently('');
}

function onKeydown(e) {
  if (e.key === 'Escape' && activeSlug.value) closeModal();
}

const panelEl = ref(null);
const bodyEl = ref(null);

/**
 * hash 指向条目内部子节时（/skills#nodm），把模态框内容滚到对应小标题。
 * 找不到就保持顶部。
 */
async function scrollModalToAnchor() {
  const name = String(route.hash || '').replace(/^#/, '');
  if (!name || !bodyEl.value) return;
  await nextTick();
  const target = bodyEl.value.querySelector(`#${window.CSS?.escape ? CSS.escape(name) : name}`);
  if (!target) return;
  const top = target.getBoundingClientRect().top - bodyEl.value.getBoundingClientRect().top;
  bodyEl.value.scrollTop += top - 12;
}

/**
 * 模态框打开期间锁定背景滚动。
 *
 * 锁在 documentElement（html）上：本页 body 高度不足一屏，
 * 若把 overflow:hidden 加在 body 上，html 这个滚动容器的滚动范围会被压到 0，
 * 滚动位置随之丢失，关闭后页面就会跳回顶部。
 *
 * 现在打开/关闭模态框都不会发生 history 导航（见 setHashSilently），
 * 因此不需要额外保存/恢复滚动位置。
 */
watchEffect(() => {
  if (typeof document === 'undefined') return;
  if (activeSlug.value) {
    document.documentElement.style.overflow = 'hidden';
    nextTick(() => panelEl.value?.focus());
    void scrollModalToAnchor();
  } else {
    document.documentElement.style.overflow = '';
  }
});

onMounted(() => {
  window.addEventListener('keydown', onKeydown);
});
onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown);
  document.documentElement.style.overflow = '';
  document.documentElement.style.scrollBehavior = '';
});

// 地址栏 hash 变化（直接访问 /faq#sudo、浏览器前进后退）时同步本地状态
watch(
  () => route.hash,
  (h) => {
    openSlug.value = resolveSlug(h);
  },
);

watchEffect(() => {
  setPageMeta({
    title: meta.value.title,
    description: meta.value.desc,
    path: meta.value.base,
  });
});
</script>

<template>
  <div class="container py-4 py-lg-5">
    <PageHeader :icon="meta.icon" :title="meta.title" :desc="meta.desc" />

    <div class="text-secondary small mb-3">
      共 <strong class="text-body">{{ all.length }}</strong> 条
    </div>

    <!-- 分组列表：Bootstrap list-group 横向布局（窄屏自动堆叠） -->
    <section v-for="[name, list] in visibleGroups" :key="name" class="mb-4">
      <h2 class="section-group-title">
        <i class="fa-solid fa-folder-open" aria-hidden="true"></i>{{ name }}
        <span class="badge text-bg-light fw-normal">{{ list.length }}</span>
      </h2>

      <div class="list-group entry-group">
        <!-- 统一用 <a href>：可复制链接、可右键新窗口打开。
             modal 模式点击弹模态框，否则走前端路由跳转单篇。 -->
        <a
          v-for="it in list"
          :key="it.data.slug"
          :href="itemHref(it)"
          class="list-group-item list-group-item-action entry-item"
          @click="onItemClick(it, $event)"
        >
          <span class="entry-icon">
            <i :class="it.data.icon || 'fa-solid fa-circle-info'" aria-hidden="true"></i>
          </span>
          <span class="entry-main">
            <span class="entry-title">{{ it.data.title }}</span>
            <span class="entry-desc">{{ it.data.description }}</span>
            <span v-if="!modal && it.data.updated" class="entry-updated">
              <i class="fa-regular fa-clock me-1" aria-hidden="true"></i>{{ it.data.updated }}
            </span>
          </span>
          <span class="entry-tail">
            <span class="entry-cat">{{ it.data.category }}</span>
            <i class="fa-solid fa-chevron-right entry-open" aria-hidden="true"></i>
          </span>
        </a>
      </div>
    </section>

    <div v-if="!visibleGroups.length" class="text-center py-5 text-secondary">
      <i class="fa-regular fa-face-meh page-icon d-block mb-3" aria-hidden="true"></i>
      暂无内容。
    </div>

    <!-- 模态框：展示单条内容的完整正文 -->
    <Teleport to="body">
      <Transition name="entrymodal">
        <div v-if="activeItem" class="entry-modal" @click.self="closeModal">
          <div
            ref="panelEl"
            class="entry-modal-panel"
            role="dialog"
            aria-modal="true"
            tabindex="-1"
            :aria-label="activeItem.data.title"
          >
            <header class="entry-modal-head">
              <div class="min-w-0">
                <div v-if="activeItem.data.category" class="entry-modal-cat">
                  {{ activeItem.data.category }}
                </div>
                <h2 class="entry-modal-title">{{ activeItem.data.title }}</h2>
              </div>
              <button type="button" class="entry-modal-close" aria-label="关闭" @click="closeModal">
                <i class="fa-solid fa-xmark" aria-hidden="true"></i>
              </button>
            </header>

            <div ref="bodyEl" class="entry-modal-body">
              <MarkdownBody :html="activeHtml" />
            </div>

            <footer class="entry-modal-foot">
              <button type="button" class="btn btn-sm btn-outline-secondary" @click="closeModal">
                关闭
              </button>
            </footer>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.section-group-title {
  font-size: 1.05rem;
  font-weight: 700;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.85rem;
}
.section-group-title i {
  color: var(--bs-primary);
  font-size: 0.95rem;
}
.section-group-title .badge {
  border: 1px solid var(--atz-surface-border);
  font-size: 0.72rem;
}

/* ---------------- Bootstrap list-group 列表 ---------------- */
.entry-group {
  border-radius: 0.75rem;
  overflow: hidden;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
}
.entry-item {
  display: flex;
  align-items: center;
  gap: 0.85rem;
  padding: 0.85rem 1.1rem;
  border-color: var(--atz-surface-border);
  background: var(--atz-surface);
  color: var(--bs-body-color);
  text-decoration: none;
  transition: background-color 0.15s ease, color 0.15s ease;
}
/* 纵向列表：每行一条，左侧图标 + 中间标题说明 + 右侧分类与箭头 */
.entry-item {
  min-width: 0;
}
.entry-item:hover,
.entry-item:focus-visible {
  background: rgba(var(--bs-primary-rgb), 0.06);
  color: var(--bs-body-color);
  z-index: 1;
}
.entry-icon {
  flex: none;
  width: 36px;
  height: 36px;
  border-radius: 0.55rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: rgba(var(--bs-primary-rgb), 0.1);
  color: var(--bs-primary);
  font-size: 0.95rem;
}
.entry-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}
.entry-title {
  font-weight: 600;
  font-size: 0.95rem;
  line-height: 1.55;
}
.entry-desc {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  color: var(--bs-secondary-color);
  font-size: 0.83rem;
  line-height: 1.6;
}
.entry-updated {
  font-size: 0.75rem;
  color: var(--bs-secondary-color);
}
.entry-tail {
  flex: none;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.entry-cat {
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--bs-primary);
  background: rgba(var(--bs-primary-rgb), 0.1);
  border-radius: 999px;
  padding: 0.12rem 0.55rem;
  white-space: nowrap;
}
.entry-open {
  font-size: 0.72rem;
  color: var(--bs-secondary-color);
  opacity: 0;
  transition: opacity 0.15s ease, color 0.15s ease, transform 0.15s ease;
}
.entry-item:hover .entry-open {
  opacity: 1;
  color: var(--bs-primary);
  transform: translateX(2px);
}
@media (hover: none) {
  /* 触屏设备没有 hover，箭头常显 */
  .entry-open {
    opacity: 0.6;
  }
}

.min-w-0 {
  min-width: 0;
}

/* 卡片右侧的"打开"提示图标 */
.entry-open {
  flex: none;
  align-self: flex-start;
  font-size: 0.72rem;
  color: var(--bs-secondary-color);
  opacity: 0;
  transition: opacity 0.15s ease, color 0.15s ease;
}
.entry-card:hover .entry-open {
  opacity: 1;
  color: var(--bs-primary);
}

/* ---------------- 模态框 ---------------- */
.entry-modal {
  position: fixed;
  inset: 0;
  z-index: 1060;
  background: rgba(0, 0, 0, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}
.entry-modal-panel {
  width: 100%;
  max-width: 760px;
  max-height: 86vh;
  display: flex;
  flex-direction: column;
  background: var(--bs-body-bg);
  border: 1px solid var(--atz-surface-border);
  border-radius: 0.9rem;
  overflow: hidden;
  box-shadow: 0 1rem 3rem rgba(0, 0, 0, 0.35);
}
.entry-modal-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  padding: 1.1rem 1.25rem;
  border-bottom: 1px solid var(--atz-surface-border);
  background: var(--bs-tertiary-bg);
}
.entry-modal-cat {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--bs-primary);
  letter-spacing: 0.03em;
  margin-bottom: 0.2rem;
}
.entry-modal-title {
  font-size: 1.15rem;
  font-weight: 700;
  line-height: 1.5;
  margin: 0;
}
.entry-modal-close {
  flex: none;
  width: 2rem;
  height: 2rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--atz-surface-border);
  border-radius: 0.5rem;
  background: var(--bs-body-bg);
  color: var(--bs-body-color);
  transition: background-color 0.15s ease, color 0.15s ease;
}
.entry-modal-close:hover {
  background: var(--atz-brand);
  border-color: var(--atz-brand);
  color: #fff;
}
.entry-modal-body {
  flex: 1;
  overflow-y: auto;
  padding: 1.25rem;
  overscroll-behavior: contain;
}
.entry-modal-foot {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 1rem;
  padding: 0.75rem 1.25rem;
  border-top: 1px solid var(--atz-surface-border);
  background: var(--bs-tertiary-bg);
}

@media (max-width: 575.98px) {
  .entry-modal {
    padding: 0;
  }
  .entry-modal-panel {
    max-height: 100vh;
    height: 100%;
    border-radius: 0;
    border: none;
  }
  .entry-modal-title {
    font-size: 1.05rem;
  }
}

.entrymodal-enter-active,
.entrymodal-leave-active {
  transition: opacity 0.2s ease;
}
.entrymodal-enter-from,
.entrymodal-leave-to {
  opacity: 0;
}
.entrymodal-enter-active .entry-modal-panel,
.entrymodal-leave-active .entry-modal-panel {
  transition: transform 0.22s cubic-bezier(0.4, 0, 0.2, 1);
}
.entrymodal-enter-from .entry-modal-panel,
.entrymodal-leave-to .entry-modal-panel {
  transform: translateY(12px) scale(0.98);
}
</style>
