<script setup>
/**
 * 一键安装脚本
 *
 * 老站把 11 版本与 12 版本做成两个独立页面（yjaz-v11.htm / yjaz-v12.htm），
 * 两者内容高度重复、只有版本号与脚本名不同，用户还得先选版本再进页面。
 * 现在合并为一个页面，用顶部 Tab 切换版本，切换时同步 URL hash 便于分享：
 *   /yjaz         -> 默认展示 12 版本
 *   /yjaz#v12     -> 12 版本
 *   /yjaz#v11     -> 11 版本
 */
import { computed, ref, watchEffect } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import MarkdownBody from '../components/MarkdownBody.vue';
import PageHeader from '../components/PageHeader.vue';
import { getDoc } from '../content/index.js';
import { yjazVersions, yjazPageMeta } from '../content/nav.js';
import { setPageMeta } from '../utils/seo.js';

const route = useRoute();
const router = useRouter();

/**
 * 版本 Tab 与页面文案全部来自内容文件：
 *   - 带 `section: yjaz` 的 markdown 即一个版本，按 frontmatter 的 order 排序
 *   - 页面标题/图标取 `pageTitle` / `pageIcon`
 * 新增版本只需复制一份 md 并改版本号，无需改代码。
 */
const VERSIONS = yjazVersions();
const pageMeta = yjazPageMeta();

const docsByKey = computed(() =>
  Object.fromEntries(VERSIONS.map((v) => [v.key, getDoc(v.slug)])),
);

/** 当前选中的版本：hash 命中则用 hash，否则用第一个（12 版本） */
const active = ref('v12');
watchEffect(() => {
  const h = String(route.hash || '').replace(/^#/, '');
  active.value = VERSIONS.some((v) => v.key === h) ? h : 'v12';
});

const current = computed(() => VERSIONS.find((v) => v.key === active.value) || VERSIONS[0]);
const currentDoc = computed(() => docsByKey.value[active.value]);

/** 切换版本：同步 hash（用 replace 避免污染历史记录） */
function select(key) {
  active.value = key;
  router.replace({ path: '/yjaz', hash: `#${key}` });
}

watchEffect(() => {
  const doc = currentDoc.value;
  setPageMeta({
    title: doc?.data?.title || '一键安装',
    description:
      doc?.data?.description ||
      '在 Debian 及 Debian 系发行版上，用铜豌豆一键安装脚本一次性装好常用中文软件。',
    path: '/yjaz',
  });
});
</script>

<template>
  <div class="container py-4 py-lg-5">
    <PageHeader :icon="pageMeta.icon" :title="pageMeta.title" :desc="pageMeta.desc" />

    <!-- 版本切换 -->
    <div class="version-tabs mb-4" role="tablist" aria-label="选择铜豌豆版本">
      <button
        v-for="v in VERSIONS"
        :key="v.key"
        type="button"
        role="tab"
        class="version-tab"
        :class="{ active: v.key === active }"
        :aria-selected="v.key === active"
        :aria-controls="`panel-${v.key}`"
        @click="select(v.key)"
      >
        <span class="version-tab-head">
          <span class="version-tab-label">{{ v.label }}</span>
          <span v-if="v.badge" class="version-tab-badge">{{ v.badge }}</span>
        </span>
        <span class="version-tab-hint">{{ v.hint }}</span>
      </button>
    </div>

    <!-- 当前版本内容 -->
    <div
      v-if="currentDoc"
      :id="`panel-${active}`"
      role="tabpanel"
      class="version-panel"
    >
      <div class="version-meta mb-4">
        <span class="version-meta-item">
          <i class="fa-brands fa-debian" aria-hidden="true"></i>
          适用 {{ currentDoc.data.debianBase }}
        </span>
        <span class="version-meta-item version-meta-arch">
          <i class="fa-solid fa-microchip" aria-hidden="true"></i>
          <span class="version-meta-label">CPU 架构</span>
          <span
            v-for="a in currentDoc.data.architectures || []"
            :key="a"
            class="arch-chip"
          >{{ a }}</span>
        </span>
      </div>

      <div class="version-meta mb-4">
        <span class="version-meta-item">
          <i class="fa-solid fa-file-code" aria-hidden="true"></i>
          <span class="version-meta-label">安装脚本</span>
          <code>{{ currentDoc.data.scriptName }}</code>
        </span>
      </div>

      <MarkdownBody :html="currentDoc.html" />

      <div class="version-switch-hint mt-5">
        <i class="fa-solid fa-circle-info me-2" aria-hidden="true"></i>
        在
        <button
          v-for="v in VERSIONS.filter((x) => x.key !== active)"
          :key="v.key"
          type="button"
          class="btn btn-link btn-sm p-0 align-baseline"
          @click="select(v.key)"
        >{{ v.label }}</button>
        上安装？请切换到对应版本，脚本与卸载方式不同。
      </div>
    </div>

    <div v-else class="text-center py-5 text-secondary">
      内容加载失败，请返回<a href="/">首页</a>重试。
    </div>
  </div>
</template>

<style scoped>
.version-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}
.version-tab {
  flex: 1 1 14rem;
  text-align: left;
  border: 1px solid var(--atz-surface-border);
  border-radius: 0.75rem;
  background: var(--atz-surface);
  padding: 0.9rem 1.1rem;
  transition: border-color 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease;
}
.version-tab:hover {
  border-color: rgba(var(--bs-primary-rgb), 0.45);
}
.version-tab.active {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 2px rgba(var(--bs-primary-rgb), 0.16);
  background: rgba(var(--bs-primary-rgb), 0.04);
}
.version-tab-head {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.version-tab-label {
  font-size: 1.05rem;
  font-weight: 700;
}
.version-tab.active .version-tab-label {
  color: var(--bs-primary);
}
.version-tab-badge {
  font-size: 0.68rem;
  font-weight: 600;
  color: #fff;
  background: var(--atz-brand);
  border-radius: 999px;
  padding: 0.1rem 0.5rem;
}
.version-tab-hint {
  display: block;
  margin-top: 0.2rem;
  font-size: 0.8rem;
  color: var(--bs-secondary-color);
}

.version-meta {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  padding: 0.85rem 1rem;
  border: 1px solid var(--atz-surface-border);
  border-radius: 0.7rem;
  background: var(--bs-tertiary-bg);
  font-size: 0.875rem;
}
.version-meta-item {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.45rem;
  color: var(--bs-secondary-color);
}
.version-meta-item > i {
  width: 1rem;
  text-align: center;
  color: var(--bs-primary);
}
.version-meta-label {
  color: var(--bs-secondary-color);
}
.version-meta-item code {
  color: var(--atz-code-inline-color);
  background: var(--atz-code-inline-bg);
  border: 1px solid var(--atz-code-inline-border);
  border-radius: 0.35rem;
  padding: 0.1rem 0.42rem;
  font-size: 0.83rem;
}

/* CPU 架构小标签：与下载页的架构选择保持一致的视觉语言 */
.arch-chip {
  display: inline-flex;
  align-items: center;
  padding: 0.15rem 0.6rem;
  border-radius: 999px;
  border: 1px solid rgba(var(--bs-primary-rgb), 0.35);
  background: rgba(var(--bs-primary-rgb), 0.09);
  color: var(--bs-primary);
  font-size: 0.8rem;
  font-weight: 600;
  line-height: 1.6;
}

.version-switch-hint {
  padding: 0.85rem 1rem;
  border: 1px dashed var(--atz-surface-border);
  border-radius: 0.7rem;
  font-size: 0.9rem;
  color: var(--bs-secondary-color);
}
.version-switch-hint .btn-link {
  text-decoration: none;
  font-weight: 600;
}
</style>
