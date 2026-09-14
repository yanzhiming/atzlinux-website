/**
 * 复制按钮的反馈状态：成功显示绿色对钩、失败显示红色叹号，1.6 秒后自动复原。
 *
 * 代码块在项目里有两种来源，共用这里的一套反馈：
 *  - Markdown 正文：HTML 由 markdown.js 生成，MarkdownBody 用事件委托调用；
 *  - Vue 模板里手写的代码块：CodeBlock.vue 直接调用。
 */

/** 每个按钮一个计时器，连点时不要叠出一堆复原任务 */
const timers = new WeakMap();

const IDLE_LABEL = '复制代码';

/**
 * @param {HTMLElement} btn 带 <i> 图标与 .code-copy 类的按钮
 * @param {boolean} ok 复制是否成功
 */
export function flashCopyState(btn, ok) {
  if (!btn) return;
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
      btn.setAttribute('aria-label', IDLE_LABEL);
      btn.setAttribute('title', IDLE_LABEL);
    }, 1600),
  );
}
