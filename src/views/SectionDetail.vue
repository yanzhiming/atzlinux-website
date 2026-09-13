<script setup>
/**
 * 分类内容详情页：使用技巧 / 常见问题共用。
 *
 * 页面形态刻意保持「轻」——单篇一个问题/技巧，顶部有返回列表入口，
 * 右侧给出同类其它条目，避免用户在长文档里迷路。
 */
import { computed, watchEffect } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import MarkdownBody from '../components/MarkdownBody.vue';
import { SECTIONS, getSectionItem, sectionList } from '../content/sections.js';
import { renderMarkdown, extractHeadings, stripLeadingTitle } from '../content/markdown.js';
import { setPageMeta } from '../utils/seo.js';

const props = defineProps({
  section: { type: String, required: true },
  slug: { type: String, required: true },
});
const route = useRoute();
const router = useRouter();

const meta = computed(() => SECTIONS[props.section] || SECTIONS.skills);
const item = computed(() => getSectionItem(props.section, props.slug));

/** 正文：去掉与页面标题重复的开头标题后重新渲染 */
const body = computed(() => {
  if (!item.value) return '';
  return stripLeadingTitle(item.value.body, item.value.data.title);
});
const html = computed(() => renderMarkdown(body.value));
const toc = computed(() => (item.value?.data?.toc === false ? [] : extractHeadings(body.value)));

/** 同分类的其它条目（最多 8 条） */
const related = computed(() => {
  if (!item.value) return [];
  const cat = item.value.data.category;
  return sectionList(props.section)
    .filter((x) => x.data.slug !== props.slug && (!cat || x.data.category === cat))
    .slice(0, 8);
});

watchEffect(() => {
  if (!item.value) {
    setPageMeta({ title: '页面不存在', path: route.path });
    return;
  }
  setPageMeta({
    title: item.value.data.title,
    description: item.value.data.description,
    path: item.value.route,
    keywords: item.value.data.keywords,
  });
});
</script>

<template>
  <div class="container py-4 py-lg-5">
    <template v-if="item">
      <nav class="crumb mb-3" aria-label="面包屑">
        <router-link to="/">首页</router-link>
        <i class="fa-solid fa-angle-right mx-2" aria-hidden="true"></i>
        <router-link :to="meta.base">{{ meta.title }}</router-link>
        <i class="fa-solid fa-angle-right mx-2" aria-hidden="true"></i>
        <span v-if="item.data.category" class="crumb-cat">{{ item.data.category }}</span>
      </nav>

      <div class="row g-4 g-xl-5">
        <div class="col-xl-8">
          <header class="entry-head">
            <div class="d-flex align-items-start gap-3">
              <span class="entry-head-icon">
                <i :class="item.data.icon || meta.icon" aria-hidden="true"></i>
              </span>
              <div>
                <h1 class="entry-head-title">{{ item.data.title }}</h1>
                <div class="d-flex flex-wrap align-items-center gap-2 mt-2">
                  <router-link
                    v-if="item.data.category"
                    :to="meta.base"
                    class="badge text-bg-light text-decoration-none"
                  >{{ item.data.category }}</router-link>
                  <span v-if="item.data.updated" class="text-secondary small">
                    <i class="fa-regular fa-clock me-1" aria-hidden="true"></i>更新于 {{ item.data.updated }}
                  </span>
                </div>
              </div>
            </div>
          </header>

          <!-- 页内目录（内容较长的条目才有） -->
          <div v-if="toc.length > 2" class="entry-toc mb-4">
            <div class="entry-toc-title"><i class="fa-solid fa-list-ul me-2" aria-hidden="true"></i>本页内容</div>
            <ul class="list-unstyled mb-0">
              <li v-for="h in toc" :key="h.id" :class="'lvl-' + h.level">
                <a :href="'#' + h.id">{{ h.text }}</a>
              </li>
            </ul>
          </div>

          <article class="entry-article">
            <MarkdownBody :html="html" />
          </article>

          <div class="mt-4">
            <router-link :to="meta.base" class="btn btn-outline-secondary btn-sm">
              <i class="fa-solid fa-list me-1" aria-hidden="true"></i>返回{{ meta.title }}列表
            </router-link>
          </div>
        </div>

        <aside v-if="related.length" class="col-xl-4">
          <div class="related-card">
            <div class="related-title">
              <i class="fa-solid fa-layer-group me-2" aria-hidden="true"></i>
              {{ item.data.category ? item.data.category + ' · 其它' : '相关内容' }}
            </div>
            <ul class="list-unstyled related-list mb-0">
              <li v-for="r in related" :key="r.data.slug">
                <router-link :to="r.route">{{ r.data.title }}</router-link>
              </li>
            </ul>
            <router-link :to="meta.base" class="btn btn-sm btn-outline-primary w-100 mt-3">
              查看全部{{ meta.title }}<i class="fa-solid fa-arrow-right ms-1" aria-hidden="true"></i>
            </router-link>
          </div>
        </aside>
      </div>
    </template>

    <div v-else class="text-center py-5">
      <i class="fa-regular fa-face-frown page-icon d-block mb-3" aria-hidden="true"></i>
      <h1 class="h4">未找到该条目</h1>
      <p class="text-secondary">地址 <code>{{ route.path }}</code> 没有对应的内容。</p>
      <router-link :to="meta.base" class="btn btn-primary">返回{{ meta.title }}列表</router-link>
    </div>
  </div>
</template>

<style scoped>
.crumb {
  font-size: 0.875rem;
  color: var(--bs-secondary-color);
}
.crumb a {
  color: var(--bs-secondary-color);
  text-decoration: none;
}
.crumb a:hover {
  color: var(--bs-primary);
}
.crumb-cat {
  color: var(--bs-body-color);
}

.entry-head {
  margin-bottom: 1.5rem;
}
.entry-head-icon {
  flex: none;
  width: 44px;
  height: 44px;
  border-radius: 0.7rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: rgba(var(--bs-primary-rgb), 0.1);
  color: var(--bs-primary);
  font-size: 1.15rem;
}
.entry-head-title {
  font-size: 1.5rem;
  font-weight: 700;
  line-height: 1.45;
  margin: 0;
}
@media (max-width: 575.98px) {
  .entry-head-title {
    font-size: 1.25rem;
  }
  .entry-head-icon {
    width: 38px;
    height: 38px;
    font-size: 1rem;
  }
}

.entry-toc {
  border: 1px solid var(--atz-surface-border);
  border-radius: 0.7rem;
  background: var(--bs-tertiary-bg);
  padding: 0.9rem 1.1rem;
}
.entry-toc-title {
  font-size: 0.875rem;
  font-weight: 700;
  margin-bottom: 0.5rem;
}
.entry-toc ul {
  font-size: 0.875rem;
  border-left: 2px solid var(--atz-surface-border);
}
.entry-toc li a {
  display: block;
  padding: 0.25rem 0 0.25rem 0.7rem;
  margin-left: -2px;
  border-left: 2px solid transparent;
  color: var(--bs-secondary-color);
  text-decoration: none;
}
.entry-toc li a:hover {
  color: var(--bs-primary);
  border-left-color: var(--bs-primary);
}
.entry-toc li.lvl-3 a {
  padding-left: 1.5rem;
  font-size: 0.84rem;
}

</style>
