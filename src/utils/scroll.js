/**
 * 路由切换后的滚动位置处理。
 *
 * 为什么不用 vue-router 的 scrollBehavior 直接返回 { top: 0 }：
 * scrollBehavior 由 router 在导航确认后立即调用，此时新页面的布局往往还没稳定
 * （旧页面刚卸载、新页面尚未完成重排），滚到 0 会被随后发生的布局变化覆盖，
 * 表现就是「点了链接但没回到顶部」。
 *
 * 这里改为在 afterEach 里等两帧（等浏览器完成一次布局与绘制）再定位，
 * 不依赖 Vue 的更新时机，也不引入对 Vue 的依赖，便于单独测试。
 *
 * 另外：全局 CSS 有 scroll-behavior: smooth，长页面上平滑滚动可能被中途打断而停在半路，
 * 因此定位时临时关闭平滑滚动，定位完再恢复。
 */

/** 用 hash 表示"当前打开条目"的列表页：hash 不对应 DOM 元素，需保持滚动位置 */
const HASH_MODAL_PATHS = new Set(['/faq', '/skills']);

function navHeight() {
  return (
    parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 68
  );
}

/** 关闭平滑滚动后瞬时定位，随后恢复原值 */
function scrollInstant(top) {
  const root = document.documentElement;
  const prev = root.style.scrollBehavior;
  root.style.scrollBehavior = 'auto';
  window.scrollTo({ top, behavior: 'auto' });
  root.style.scrollBehavior = prev;
}

const nextFrame = () => new Promise((r) => requestAnimationFrame(r));

/**
 * 处理一次导航后的滚动
 * @param {{ path: string, hash?: string }} to 目标路由
 */
export async function handleRouteScroll(to) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  // 模态框列表页：带 hash 时表示"打开哪一条"，保持当前滚动位置不动；
  // 不带 hash（例如从别处导航到 /faq）仍按常规回到顶部
  if (HASH_MODAL_PATHS.has(to.path) && to.hash) return;

  // 连续两帧：确保新页面已完成布局与绘制
  await nextFrame();
  await nextFrame();

  if (to.hash) {
    const el = document.querySelector(to.hash);
    if (el) {
      scrollInstant(el.getBoundingClientRect().top + window.scrollY - navHeight() - 16);
      return;
    }
  }
  // 没有页内锚点（或锚点不存在）：回到页面顶部
  scrollInstant(0);
}
