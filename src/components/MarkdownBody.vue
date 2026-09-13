<script setup>
/**
 * Markdown 正文渲染。
 *
 * 链接处理：正文里的链接有两类
 *  - 站内 .htm 旧地址（老站内容迁移而来）：由路由 legacy 兜底，普通 <a> 即可命中，
 *    但用 router-link 走前端路由体验更好，这里在挂载后把命中别名的链接接管。
 *  - 外链：补上 target="_blank" 与 rel="noopener"，并在末尾加外链图标。
 *
 * 代码块：markdown-it 渲染出来的围栏代码块已带好工具条（语言标签 + 复制按钮）；
 * 正文里手写的裸 <pre> 由这里补包一层，行为保持一致。复制用事件委托实现，
 * 这样 v-html 内容被整体替换后无需重新绑定。
 */
import { ref, onMounted, onUpdated, onBeforeUnmount } from 'vue';
import { useRouter } from 'vue-router';
import { codeToolbar } from '../content/markdown.js';
import { copyText } from '../utils/clipboard.js';

const props = defineProps({
  html: { type: String, default: '' },
});

const root = ref(null);
const router = useRouter();

/* ---------- 链接装饰 ---------- */
function decorateLinks(el) {
  for (const a of el.querySelectorAll('a[href]')) {
    const href = a.getAttribute('href') || '';
    if (a.dataset.decorated === '1') continue;
    a.dataset.decorated = '1';

    // 页内锚点
    if (href.startsWith('#')) continue;

    // 外链
    if (/^(https?:)?\/\//i.test(href) || href.startsWith('mailto:')) {
      if (!href.startsWith('mailto:')) {
        a.setAttribute('target', '_blank');
        a.setAttribute('rel', 'noopener noreferrer');
      }
      continue;
    }

    // 站内链接：去掉 .htm 后缀交给路由处理（命中 legacy 别名或内容页 slug）
    const clean = href.replace(/\.html?$/i, '').replace(/^\.\//, '/');
    const resolved = router.resolve(clean.startsWith('/') ? clean : '/' + clean);
    if (resolved && resolved.matched.length) {
      a.setAttribute('href', resolved.href);
    }
  }
}

/* ---------- 裸 <pre> 补工具条 ---------- */
function decorateCodeBlocks(el) {
  for (const pre of el.querySelectorAll('pre')) {
    if (pre.parentElement?.classList.contains('code-block')) continue;
    const wrap = document.createElement('div');
    wrap.className = 'code-block';
    wrap.dataset.codeBlock = '1';
    wrap.innerHTML = codeToolbar(pre.getAttribute('data-lang') || '');
    pre.replaceWith(wrap);
    wrap.appendChild(pre);
  }
}

function decorate() {
  const el = root.value;
  if (!el) return;
  decorateLinks(el);
  decorateCodeBlocks(el);
}

/* ---------- 复制按钮 ---------- */
const timers = new WeakMap();

function flash(btn, ok) {
  const icon = btn.querySelector('i');
  btn.classList.toggle('is-copied', ok);
  btn.classList.toggle('is-failed', !ok);
  if (icon) icon.className = ok ? 'fa-solid fa-check' : 'fa-solid fa-triangle-exclamation';
  const label = ok ? '已复制' : '复制失败';
  btn.setAttribute('aria-label', label);
  btn.setAttribute('title', label);
  clearTimeout(timers.get(btn));
  timers.set(
    btn,
    setTimeout(() => {
      btn.classList.remove('is-copied', 'is-failed');
      if (icon) icon.className = 'fa-regular fa-copy';
      btn.setAttribute('aria-label', '复制代码');
      btn.setAttribute('title', '复制代码');
    }, 1600),
  );
}

async function onRootClick(e) {
  const btn = e.target.closest?.('.code-copy');
  if (!btn || !root.value?.contains(btn)) return;
  const code = btn.closest('.code-block')?.querySelector('pre code');
  const text = (code ? code.textContent : '').replace(/\n+$/, '');
  if (!text) {
    flash(btn, false);
    return;
  }
  flash(btn, await copyText(text));
}

onMounted(() => {
  decorate();
  root.value?.addEventListener('click', onRootClick);
});
onUpdated(decorate);
onBeforeUnmount(() => root.value?.removeEventListener('click', onRootClick));
</script>

<template>
  <div ref="root" class="markdown-body" v-html="html"></div>
</template>
