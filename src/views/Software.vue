<script setup>
/**
 * 软件列表：数据来自 data/software.json（由老站 allpackages 系列数据整合而成）。
 * 支持关键词搜索、分类筛选与架构筛选；不做分页，筛选结果一次全部展示。
 */
import { computed, ref, onBeforeUnmount } from 'vue';
import PageHeader from '../components/PageHeader.vue';
import CodeBlock from '../components/CodeBlock.vue';
import software from '../../data/software.json';
import { setPageMeta } from '../utils/seo.js';
import { categoryColor } from '../utils/category-color.js';
import { copyText } from '../utils/clipboard.js';

const all = software.packages;
const sections = software.sections;
const ARCHS = [
  { id: 'amd64', label: 'amd64' },
  { id: 'arm64', label: 'arm64' },
  { id: 'riscv64', label: 'riscv64' },
];

const keyword = ref('');
const section = ref('');
const arch = ref('');

const filtered = computed(() => {
  const kw = keyword.value.trim().toLowerCase();
  return all.filter((p) => {
    if (section.value && p.section !== section.value) return false;
    if (arch.value && !p.archs.includes(arch.value)) return false;
    if (!kw) return true;
    return (
      p.name.toLowerCase().includes(kw) ||
      p.pkg.toLowerCase().includes(kw) ||
      p.summary.toLowerCase().includes(kw)
    );
  });
});

function reset() {
  keyword.value = '';
  section.value = '';
  arch.value = '';
}

/* ---------- 包名点击复制 ---------- */
/** 刚复制成功的包名：卡片右侧显示绿色对钩，1.5 秒后自动隐藏 */
const copiedPkg = ref('');
let copiedTimer;

async function copyPkg(pkg) {
  if (!pkg) return;
  const ok = await copyText(pkg);
  if (!ok) return;
  copiedPkg.value = pkg;
  clearTimeout(copiedTimer);
  copiedTimer = setTimeout(() => {
    copiedPkg.value = '';
  }, 1500);
}

onBeforeUnmount(() => clearTimeout(copiedTimer));

/** 分类计数（用于筛选下拉） */
const sectionCounts = computed(() => {
  const m = new Map();
  for (const p of all) m.set(p.section, (m.get(p.section) || 0) + 1);
  return m;
});

/** 分类 -> 配色（色相按 105° 步长拉开，详见 src/utils/category-color.js） */
const SECTION_INDEX = new Map(sections.map((name, i) => [name, i]));
function catStyle(name) {
  const i = SECTION_INDEX.get(name);
  return i === undefined ? {} : categoryColor(i);
}

setPageMeta({
  title: '软件',
  description:
    '铜豌豆 Linux 软件生态：QQ、微信、WPS、百度网盘、搜狗输入法、中文字体等常用中文软件包完整列表，支持按分类与架构筛选。',
  path: '/software',
});
</script>

<template>
  <div class="container py-4 py-lg-5">
    <PageHeader
      icon="fa-solid fa-box-open"
      :title="`软件（${all.length} 个软件包）`"
      :desc="`铜豌豆软件源当前收录 ${all.length} 个软件包，分为 ${sections.length} 个分类。安装后可直接从铜豌豆软件源安装，全部与 Debian 官方软件包共存兼容。`"
    />

    <!-- 筛选工具条 -->
    <div class="card mb-3 filter-bar">
      <div class="card-body p-3">
        <div class="row g-2 align-items-center">
          <div class="col-lg-5">
            <div class="input-group">
              <span class="input-group-text bg-transparent border-end-0">
                <i class="fa-solid fa-magnifying-glass text-secondary" aria-hidden="true"></i>
              </span>
              <input
                v-model="keyword"
                type="search"
                class="form-control border-start-0"
                placeholder="搜索软件名称、包名或说明…"
                aria-label="搜索软件"
              />
            </div>
          </div>
          <div class="col-6 col-lg-3">
            <select v-model="section" class="form-select" aria-label="按分类筛选">
              <option value="">全部分类（{{ sections.length }}）</option>
              <option v-for="s in sections" :key="s" :value="s">
                {{ s }}（{{ sectionCounts.get(s) }}）
              </option>
            </select>
          </div>
          <div class="col-6 col-lg-2">
            <select v-model="arch" class="form-select" aria-label="按架构筛选">
              <option value="">全部架构</option>
              <option v-for="a in ARCHS" :key="a.id" :value="a.id">{{ a.label }}</option>
            </select>
          </div>
          <div class="col-lg-2 d-grid">
            <button type="button" class="btn btn-outline-secondary" @click="reset">
              <i class="fa-solid fa-rotate-left me-1" aria-hidden="true"></i>重置
            </button>
          </div>
        </div>
      </div>
    </div>

    <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
      <div class="text-secondary small">
        共 <strong class="text-body">{{ filtered.length }}</strong> 个结果
        <span v-if="section"> · 分类<span class="cat-badge-inline" :style="catStyle(section)">「{{ section }}」</span></span>
        <span v-if="arch"> · 架构 {{ arch }}</span>
        <span v-if="keyword.trim()"> · 关键词「{{ keyword.trim() }}」</span>
      </div>
    </div>

    <!-- 软件列表 -->
    <div v-if="filtered.length" class="row g-3">
      <div v-for="p in filtered" :key="p.pkg || p.name" class="col-md-6 col-xl-4">
        <div class="card h-100 pkg-card">
          <div class="card-body">
            <div class="d-flex align-items-start justify-content-between gap-2 mb-2">
              <h2 class="h6 mb-0">{{ p.name }}</h2>
              <span class="badge cat-badge flex-none" :style="catStyle(p.section)">{{ p.section }}</span>
            </div>
            <p class="pkg-summary text-secondary small mb-2">{{ p.summary || '暂无说明' }}</p>
            <button
              v-if="p.pkg"
              type="button"
              class="pkg-name"
              :class="{ 'is-copied': copiedPkg === p.pkg }"
              :title="`复制包名 ${p.pkg}`"
              :aria-label="`复制包名 ${p.pkg}`"
              @click="copyPkg(p.pkg)"
            >
              <span class="pkg-name-text">
                <i class="fa-solid fa-terminal" aria-hidden="true"></i>
                <span class="pkg-name-pkg">{{ p.pkg }}</span>
              </span>
              <i
                class="pkg-name-state"
                :class="copiedPkg === p.pkg ? 'fa-solid fa-check text-success' : 'fa-regular fa-copy'"
                aria-hidden="true"
              ></i>
            </button>
            <div class="d-flex flex-wrap align-items-center gap-2 mt-2">
              <span v-for="a in p.archs" :key="a" class="arch-badge">{{ a }}</span>
              <span v-if="p.dlsize" class="text-secondary pkg-size">下载 {{ p.dlsize }}</span>
              <span v-if="p.instsize" class="text-secondary pkg-size">安装 {{ p.instsize }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-else class="text-center py-5 text-secondary">
      <i class="fa-regular fa-face-meh page-icon d-block mb-3" aria-hidden="true"></i>
      没有找到匹配的软件包，试试调整关键词或筛选条件。
      <div class="mt-3">
        <button type="button" class="btn btn-outline-secondary btn-sm" @click="reset">清除筛选</button>
      </div>
    </div>

    <!-- 使用说明 -->
    <div class="callout callout-tip mt-5">
      <div class="callout-title"><i class="fa-solid fa-circle-info" aria-hidden="true"></i>如何安装这些软件</div>
      <div class="callout-body">
        <p class="mb-2">《铜豌豆 Linux》已经内置铜豌豆软件源，安装系统中的软件可以直接用 apt 命令安装：</p>
        <CodeBlock lang="bash">apt update
apt install 软件包名</CodeBlock>
        <p class="mb-0">
          已经安装 Debian 的用户可以使用
          <router-link to="/yjaz">一键安装脚本</router-link>
          批量安装常用中文软件，或参考
          <router-link to="/skills">使用技巧</router-link>
          手工添加铜豌豆软件源。
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.filter-bar {
  /* 不做 sticky：筛选区较高，吸顶会占掉过多视口，且与固定导航条存在层级竞争 */
  background: var(--atz-surface);
}
.pkg-card {
  height: 100%;
}
.pkg-card .badge {
  flex: none;
  font-weight: 500;
  max-width: 6.5rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
/* 分类标签：具体颜色由 categoryColor() 内联注入，这里只负责形状与层次 */
.cat-badge,
.cat-badge-inline {
  border: 0;
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.1);
}
.cat-badge-inline {
  border-radius: 0.35rem;
  padding: 0.05rem 0.4rem;
  font-weight: 500;
}
.pkg-summary {
  line-height: 1.65;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  min-height: 2.6em;
}
/* 包名：整行可点，点击复制；复制成功右侧短暂出现绿色对钩 */
.pkg-name {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.78rem;
  color: var(--bs-secondary-color);
  background: var(--bs-tertiary-bg);
  border: 1px solid transparent;
  border-radius: 0.35rem;
  padding: 0.2rem 0.5rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.4rem;
  width: 100%;
  max-width: 100%;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.15s ease, background-color 0.15s ease;
}
.pkg-name:hover {
  border-color: var(--atz-surface-border);
  background: var(--bs-secondary-bg);
}
/* 图标与包名之间留一格间距 */
.pkg-name-text {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  min-width: 0;
}
.pkg-name-text > i {
  flex: none;
}
/* 包名过长时收缩并显示省略号（长包名不撑破卡片） */
.pkg-name-pkg {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
/* 复制图标平时很淡，悬停/聚焦才明显；复制成功后换成绿色对钩 */
.pkg-name-state {
  flex: none;
  opacity: 0.35;
  transition: opacity 0.15s ease;
}
.pkg-name:hover .pkg-name-state,
.pkg-name:focus-visible .pkg-name-state {
  opacity: 1;
}
.pkg-name.is-copied {
  border-color: rgba(25, 135, 84, 0.35);
  background: rgba(25, 135, 84, 0.1);
}
.pkg-name.is-copied .pkg-name-state {
  opacity: 1;
}
.arch-badge {
  font-size: 0.7rem;
  padding: 0.1rem 0.4rem;
  border-radius: 0.3rem;
  background: rgba(var(--bs-primary-rgb), 0.1);
  color: var(--bs-primary);
  font-weight: 600;
}
.pkg-size {
  font-size: 0.72rem;
}
.flex-none {
  flex: none;
}
</style>
