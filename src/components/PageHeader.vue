<script setup>
/** 页面标题区：图标 + 标题 + 描述，各页面统一使用 */
defineProps({
  icon: { type: String, default: 'fa-solid fa-circle-info' },
  title: { type: String, required: true },
  desc: { type: String, default: '' },
});
</script>

<template>
  <header class="mb-4">
    <div class="page-head">
      <i :class="[icon, 'page-icon']" aria-hidden="true"></i>
      <h1 class="page-title">{{ title }}</h1>
    </div>
    <p v-if="desc" class="page-desc mb-0">{{ desc }}</p>
    <slot />
  </header>
</template>
