<script setup>
/**
 * 新闻详情：渲染 content/news/<year>/<date>.md。
 * 兼容老站 /News/2024/20241006.htm 这类大小写混杂、带 .htm 后缀的地址。
 */
import { computed, watchEffect } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import MarkdownBody from '../components/MarkdownBody.vue';
import { getNews, newsList } from '../content/index.js';
import { setPageMeta } from '../utils/seo.js';

const props = defineProps({
  year: { type: String, default: '' },
  key: { type: String, default: '' },
});
const route = useRoute();
const router = useRouter();

const newsKey = computed(() => {
  const raw = props.key || route.params.key || '';
  return String(raw).replace(/\.html?$/i, '').replace(/[^\d]/g, '');
});

const item = computed(() => getNews(newsKey.value));

/** 最新几条，用于侧栏 */
const latest = computed(() => newsList.slice(0, 6));

watchEffect(() => {
  if (!item.value) {
    setPageMeta({ title: '新闻不存在', path: route.path });
    return;
  }
  setPageMeta({
    title: item.value.data.title,
    description: item.value.data.summary,
    path: item.value.route,
    ogType: 'article',
  });
});
</script>

<template>
  <div class="container py-4 py-lg-5">
    <template v-if="item">
      <div class="row g-4 g-xl-5">
        <div class="col-xl-8">
          <nav class="doc-breadcrumb mb-3" aria-label="面包屑">
            <router-link to="/">首页</router-link>
            <i class="fa-solid fa-angle-right mx-2" aria-hidden="true"></i>
            <router-link to="/news">新闻</router-link>
            <i class="fa-solid fa-angle-right mx-2" aria-hidden="true"></i>
            <router-link :to="`/news/${item.year}`">{{ item.year }}</router-link>
          </nav>

          <header class="news-head mb-4">
            <div class="d-flex flex-wrap align-items-center gap-3 mb-2">
              <span class="news-date-chip">
                <i class="fa-regular fa-calendar me-1" aria-hidden="true"></i>{{ item.date }}
              </span>
              <span v-if="item.data.tag" class="badge text-bg-light">{{ item.data.tag }}</span>
              <span v-if="item.data.author" class="text-secondary small">
                <i class="fa-regular fa-user me-1" aria-hidden="true"></i>{{ item.data.author }}
              </span>
            </div>
            <h1 class="news-title">{{ item.data.title }}</h1>
          </header>

          <MarkdownBody :html="item.html" />

          <div class="mt-4">
            <router-link to="/news" class="btn btn-outline-secondary btn-sm">
              <i class="fa-solid fa-list me-1" aria-hidden="true"></i>返回新闻列表
            </router-link>
          </div>
        </div>

        <aside class="col-xl-4">
          <div class="doc-side">
            <div class="toc-card">
              <div class="toc-title"><i class="fa-regular fa-clock me-2" aria-hidden="true"></i>最新新闻</div>
              <ul class="list-unstyled latest-list mb-0">
                <li v-for="n in latest" :key="n.key">
                  <router-link :to="n.route">
                    <span class="latest-date">{{ n.date }}</span>
                    <span class="latest-title">{{ n.data.title }}</span>
                  </router-link>
                </li>
              </ul>
              <router-link to="/news" class="btn btn-sm btn-outline-primary w-100 mt-3">
                全部新闻<i class="fa-solid fa-arrow-right ms-1" aria-hidden="true"></i>
              </router-link>
            </div>
          </div>
        </aside>
      </div>
    </template>

    <div v-else class="text-center py-5">
      <i class="fa-regular fa-face-frown page-icon d-block mb-3" aria-hidden="true"></i>
      <h1 class="h4">未找到该新闻</h1>
      <p class="text-secondary">地址 <code>{{ route.path }}</code> 没有对应的新闻记录。</p>
      <router-link to="/news" class="btn btn-primary">返回新闻列表</router-link>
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
.news-date-chip {
  display: inline-flex;
  align-items: center;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--bs-primary);
  background: rgba(var(--bs-primary-rgb), 0.1);
  border-radius: 999px;
  padding: 0.2rem 0.75rem;
  font-variant-numeric: tabular-nums;
}
.news-title {
  font-size: 1.7rem;
  font-weight: 700;
  line-height: 1.45;
}
@media (max-width: 575.98px) {
  .news-title {
    font-size: 1.4rem;
  }
}
.doc-side {
  position: sticky;
  top: calc(var(--nav-h, 68px) + 20px);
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
}
.latest-list li {
  border-bottom: 1px dashed var(--atz-surface-border);
}
.latest-list li:last-child {
  border-bottom: none;
}
.latest-list a {
  display: block;
  padding: 0.5rem 0;
  text-decoration: none;
  color: var(--bs-body-color);
}
.latest-list a:hover .latest-title {
  color: var(--bs-primary);
}
.latest-date {
  display: block;
  font-size: 0.75rem;
  color: var(--bs-secondary-color);
  font-variant-numeric: tabular-nums;
}
.latest-title {
  display: block;
  font-size: 0.875rem;
  line-height: 1.5;
}
</style>
