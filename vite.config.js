import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()],
  build: {
    // 产物含 Bootstrap + Font Awesome 字体图标，提高告警阈值避免构建噪音
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      // 两个入口：站点本体（index.html）与站点 Markdown 编辑器（editor/index.html，
      // 部署后访问 /editor）。编辑器不进主导航，也带 noindex，只是个写到 content/ 的辅助工具。
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        editor: resolve(import.meta.dirname, 'editor/index.html'),
      },
      output: {
        // 三方库单独分包：业务代码更新时，用户已缓存的库文件仍可复用
        manualChunks: {
          vendor: ['vue', 'vue-router'],
          markdown: ['markdown-it', 'highlight.js'],
        },
      },
    },
    cssCodeSplit: true,
    assetsInlineLimit: 4096,
  },
  ssr: {
    // SSR 构建时把依赖打进产物，避免 Node 端解析 node_modules 的额外配置
    noExternal: true,
  },
  server: {
    host: true,
    port: 5173,
    watch: {
      // 忽略产物目录与参考克隆：构建与资源同步脚本会大量改动这些文件，
      // 不排除的话 dev server 会频繁整页重载
      ignored: [
        '**/node_modules/**',
        '**/dist/**',
        '**/dist-ssr/**',
        '**/.ref/**',
        '**/.image-cache/**',
      ],
    },
  },
  preview: {
    port: 4173,
  },
});
