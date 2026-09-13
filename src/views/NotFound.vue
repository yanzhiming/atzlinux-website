<script setup>
/** 404 页 */
import { setPageMeta } from '../utils/seo.js';
setPageMeta({ title: '页面不存在', path: '/404' });
</script>

<template>
  <div class="container py-5 text-center">
    <div class="notfound-code">404</div>
    <h1 class="h3 mt-3 mb-2">页面不存在</h1>
    <p class="text-secondary mb-4">
      你访问的地址可能已被移动或删除。站点已完成重构，部分旧地址会自动跳转到新的栏目页。
    </p>
    <div class="d-flex flex-wrap justify-content-center gap-2">
      <router-link to="/" class="btn btn-primary"><i class="fa-solid fa-house me-1" aria-hidden="true"></i>返回首页</router-link>
      <router-link to="/docs" class="btn btn-outline-secondary"><i class="fa-solid fa-book me-1" aria-hidden="true"></i>文档索引</router-link>
      <router-link to="/news" class="btn btn-outline-secondary"><i class="fa-regular fa-newspaper me-1" aria-hidden="true"></i>新闻</router-link>
    </div>
  </div>
</template>

<style scoped>
.notfound-code {
  font-size: clamp(4rem, 16vw, 8rem);
  font-weight: 900;
  line-height: 1;
  background: linear-gradient(135deg, var(--bs-primary), var(--atz-brand-light));
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  letter-spacing: 0.05em;
}
</style>
