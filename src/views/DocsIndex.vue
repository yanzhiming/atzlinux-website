<script setup>
/** 文档索引：按 frontmatter 的 group 分组展示全部内容页 */
import { computed } from 'vue';
import PageHeader from '../components/PageHeader.vue';
import { docGroups } from '../content/index.js';
import { setPageMeta } from '../utils/seo.js';

// noindex 的内容由专门页面承载（如一键安装的两个版本文件由 /yjaz 的 Tab 展示），
// 不在索引里重复出现
const groups = computed(() =>
  [...docGroups().entries()]
    .map(([name, list]) => [name, list.filter((d) => !d.data.noindex)])
    .filter(([, list]) => list.length > 0),
);

setPageMeta({
  title: '文档',
  description: '《铜豌豆 Linux》安装、使用与开发文档索引。',
  path: '/docs',
});
</script>

<template>
  <div class="container py-4 py-lg-5">
    <PageHeader
      icon="fa-solid fa-book"
      title="文档"
      desc="按主题归类的安装、使用与开发文档。也可以直接使用顶部导航进入常用栏目。"
    />

    <div v-for="[name, list] in groups" :key="name" class="mb-4">
      <h2 class="h5 mb-3 d-flex align-items-center gap-2">
        <i class="fa-solid fa-folder-open text-brand" aria-hidden="true"></i>{{ name }}
        <span class="badge text-bg-light fw-normal">{{ list.length }}</span>
      </h2>
      <div class="row g-3">
        <div v-for="d in list" :key="d.data.slug" class="col-md-6 col-xl-4">
          <router-link :to="d.route" class="card h-100 text-decoration-none text-body card-hover">
            <div class="card-body">
              <h3 class="h6 mb-2">{{ d.data.title }}</h3>
              <p class="small text-secondary mb-0">{{ d.data.description || '查看详情' }}</p>
            </div>
          </router-link>
        </div>
      </div>
    </div>

    <p v-if="!groups.length" class="text-secondary">内容目录为空。</p>
  </div>
</template>
