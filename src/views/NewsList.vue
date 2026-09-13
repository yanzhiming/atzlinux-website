<script setup>
/**
 * 新闻列表：按年份归档浏览（点左侧年份筛选）。
 * 路由 /news 显示全部，/news/:year 只看该年。
 */
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import PageHeader from '../components/PageHeader.vue';
import { newsList, newsByYear, loadContent } from '../content/index.js';
import { setPageMeta } from '../utils/seo.js';

const route = useRoute();
const router = useRouter();
loadContent();

const years = computed(() => [...newsByYear.keys()].sort((a, b) => Number(b) - Number(a)));
const activeYear = ref('');
const page = ref(1);
const PER_PAGE = 20;

// 路由带年份时预选（/news/2024）
watch(
  () => route.params.year,
  (y) => {
    activeYear.value = y ? String(y) : '';
    page.value = 1;
  },
  { immediate: true },
);

const filtered = computed(() =>
  activeYear.value ? newsList.filter((n) => n.year === activeYear.value) : newsList,
);

const totalPages = computed(() => Math.max(1, Math.ceil(filtered.value.length / PER_PAGE)));
const paged = computed(() => filtered.value.slice((page.value - 1) * PER_PAGE, page.value * PER_PAGE));

watch(activeYear, () => {
  page.value = 1;
});
watch(totalPages, (v) => {
  if (page.value > v) page.value = v;
});

function pickYear(y) {
  activeYear.value = y;
  if (y) router.replace({ path: `/news/${y}` });
  else router.replace({ path: '/news' });
}

// 年份筛选变化时同步页面 meta
watch(
  activeYear,
  (y) => {
    setPageMeta({
      title: y ? `新闻 ${y}` : '新闻',
      description: y
        ? `《铜豌豆 Linux》${y} 年项目新闻与版本发布公告。`
        : '《铜豌豆 Linux》项目新闻与版本发布公告，记录自 2020 年以来的项目动态。',
      path: y ? `/news/${y}` : '/news',
    });
  },
  { immediate: true },
);
</script>

<template>
  <div class="container py-4 py-lg-5">
    <PageHeader
      icon="fa-regular fa-newspaper"
      title="新闻"
      :desc="`《铜豌豆 Linux》项目新闻与版本发布公告，共 ${newsList.length} 条记录，覆盖 ${years.length} 个年份。`"
    />

    <div class="row g-4">
      <!-- 侧栏：年份归档 -->
      <aside class="col-lg-3">
        <div class="card archive-card">
          <div class="card-header"><i class="fa-solid fa-calendar-days me-2 text-brand" aria-hidden="true"></i>年份归档</div>
          <div class="list-group list-group-flush">
            <button
              type="button"
              class="list-group-item list-group-item-action d-flex justify-content-between align-items-center"
              :class="{ active: activeYear === '' }"
              @click="pickYear('')"
            >
              <span>全部年份</span>
              <span class="badge text-bg-light">{{ newsList.length }}</span>
            </button>
            <button
              v-for="y in years"
              :key="y"
              type="button"
              class="list-group-item list-group-item-action d-flex justify-content-between align-items-center"
              :class="{ active: activeYear === y }"
              @click="pickYear(y)"
            >
              <span>{{ y }} 年</span>
              <span class="badge text-bg-light">{{ newsByYear.get(y).length }}</span>
            </button>
          </div>
        </div>
      </aside>

      <!-- 主体：新闻列表 -->
      <div class="col-lg-9">
        <div class="text-secondary small mb-3">
          共 <strong class="text-body">{{ filtered.length }}</strong> 条
          <span v-if="activeYear"> · {{ activeYear }} 年</span>
        </div>

        <div v-if="paged.length" class="news-timeline">
          <article v-for="n in paged" :key="n.key" class="news-item">
            <div class="news-date">
              <span class="news-date-day">{{ n.date.slice(8, 10) }}</span>
              <span class="news-date-ym">{{ n.date.slice(0, 7) }}</span>
            </div>
            <div class="news-body">
              <h2 class="h6 mb-1">
                <router-link :to="n.route">{{ n.data.title }}</router-link>
              </h2>
              <p v-if="n.data.summary" class="text-secondary small mb-2">{{ n.data.summary }}</p>
              <div class="d-flex flex-wrap align-items-center gap-2">
                <span v-if="n.data.tag" class="badge text-bg-light">{{ n.data.tag }}</span>
                <span v-if="n.data.author" class="text-secondary news-meta">
                  <i class="fa-regular fa-user me-1" aria-hidden="true"></i>{{ n.data.author }}
                </span>
                <router-link :to="n.route" class="news-more">
                  阅读全文<i class="fa-solid fa-angle-right ms-1" aria-hidden="true"></i>
                </router-link>
              </div>
            </div>
          </article>
        </div>

        <div v-else class="text-center py-5 text-secondary">
          <i class="fa-regular fa-face-meh page-icon d-block mb-3" aria-hidden="true"></i>
          该年份暂无新闻。
        </div>

        <nav v-if="totalPages > 1" class="mt-4 d-flex justify-content-center" aria-label="分页">
          <ul class="pagination mb-0">
            <li class="page-item" :class="{ disabled: page === 1 }">
              <button class="page-link" type="button" @click="page--" aria-label="上一页">
                <i class="fa-solid fa-angle-left" aria-hidden="true"></i>
              </button>
            </li>
            <li
              v-for="n in totalPages"
              v-show="Math.abs(n - page) <= 2 || n === 1 || n === totalPages"
              :key="n"
              class="page-item"
              :class="{ active: n === page }"
            >
              <button class="page-link" type="button" @click="page = n">{{ n }}</button>
            </li>
            <li class="page-item" :class="{ disabled: page === totalPages }">
              <button class="page-link" type="button" @click="page++" aria-label="下一页">
                <i class="fa-solid fa-angle-right" aria-hidden="true"></i>
              </button>
            </li>
          </ul>
        </nav>
      </div>
    </div>
  </div>
</template>

<style scoped>
.archive-card {
  position: sticky;
  top: calc(var(--nav-h, 68px) + 20px);
}
.archive-card .list-group-item {
  background: transparent;
  border-color: var(--atz-surface-border);
  font-size: 0.9rem;
  padding: 0.6rem 1rem;
  color: var(--bs-body-color);
  text-align: left;
}
.archive-card .list-group-item:hover {
  background: var(--bs-tertiary-bg);
}
.archive-card .list-group-item.active {
  background: var(--bs-primary);
  border-color: var(--bs-primary);
  color: #fff;
}
.archive-card .list-group-item.active .badge {
  color: var(--bs-primary) !important;
}

.news-timeline {
  border-left: 2px solid var(--atz-surface-border);
  padding-left: 0;
}
.news-item {
  position: relative;
  display: flex;
  gap: 1.1rem;
  padding: 0 0 1.5rem 1.35rem;
}
.news-item::before {
  content: '';
  position: absolute;
  left: -7px;
  top: 6px;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--bs-body-bg);
  border: 2px solid var(--bs-primary);
}
.news-date {
  flex: none;
  width: 4.2rem;
  text-align: right;
  padding-top: 0.1rem;
}
.news-date-day {
  display: block;
  font-size: 1.15rem;
  font-weight: 700;
  line-height: 1;
  color: var(--bs-primary);
  font-variant-numeric: tabular-nums;
}
.news-date-ym {
  display: block;
  font-size: 0.72rem;
  color: var(--bs-secondary-color);
  font-variant-numeric: tabular-nums;
  margin-top: 0.15rem;
}
.news-body {
  flex: 1;
  min-width: 0;
}
.news-body h2 a {
  color: var(--bs-body-color);
  text-decoration: none;
}
.news-body h2 a:hover {
  color: var(--bs-primary);
}
.news-more {
  font-size: 0.82rem;
  text-decoration: none;
  margin-left: auto;
}
.news-meta {
  font-size: 0.78rem;
}
@media (max-width: 575.98px) {
  .news-item {
    flex-direction: column;
    gap: 0.35rem;
  }
  .news-date {
    width: auto;
    text-align: left;
    display: flex;
    align-items: baseline;
    gap: 0.4rem;
  }
}
</style>
