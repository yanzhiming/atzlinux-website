<script setup>
/**
 * Vue 模板里手写代码块时使用。
 *
 * Markdown 正文里的代码块由 markdown.js 自动包装（见 wrapAllCodeBlocks），不需要这个组件；
 * 但像软件列表页「如何安装这些软件」那种直接写在模板里的代码片段，用它才能拿到
 * 与正文一致的样式和右上角工具条。
 *
 * 外面套一层 .markdown-body 是为了复用正文那套代码块样式（全局样式都以 .markdown-body 打头）。
 */
import { ref } from 'vue';
import { copyText } from '../utils/clipboard.js';
import { flashCopyState } from '../utils/copy-button.js';

defineProps({
  /** 语言标签，留空则不显示标签，只保留复制按钮 */
  lang: { type: String, default: '' },
});

const btn = ref(null);

async function copy() {
  const el = btn.value;
  if (!el) return;
  const code = el.closest('.code-block')?.querySelector('pre code') || el.closest('.code-block')?.querySelector('pre');
  const text = (code ? code.textContent : '').replace(/\n+$/, '');
  if (!text) {
    flashCopyState(el, false);
    return;
  }
  flashCopyState(el, await copyText(text));
}
</script>

<template>
  <div class="markdown-body">
    <div class="code-block" data-code-block="1">
      <div class="code-toolbar">
        <span v-if="lang" class="code-lang">{{ lang }}</span>
        <button
          ref="btn"
          type="button"
          class="code-copy"
          title="复制代码"
          aria-label="复制代码"
          @click="copy"
        >
          <i class="fa-regular fa-copy" aria-hidden="true"></i>
        </button>
      </div>
      <pre><code><slot /></code></pre>
    </div>
  </div>
</template>
