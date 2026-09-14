<script setup>
/*
 * 重构作者：Siem <yan@zhiming.xyz>
 */
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue';
import { useRoute } from 'vue-router';
import { useTheme } from './utils/theme.js';
import { SITE_NAME, FOOTER_RESOURCES, EXT_LINKS, BEIAN, LICENSE, LICENSE_URL } from './site.js';
// 顶部导航与页脚站内导航从内容文件派生（见 src/content/nav.js），不在代码里写死
import { navLinks, footerLinks } from './content/nav.js';

const NAV_LINKS = navLinks();
const FOOTER_LINKS = footerLinks();

const { label, icon, cycle } = useTheme();
const route = useRoute();

/* 工具页（编辑器）：整页占满视口高度、自身不滚动，所以不显示站点页脚 */
const isToolPage = computed(() => route.path === '/editor');

/* ---------- 移动端抽屉 ---------- */
const open = ref(false);
watch(
  () => route.fullPath,
  () => {
    open.value = false;
  },
);

const isDesktop = ref(true);
let mq;
function syncViewport(e) {
  isDesktop.value = e.matches;
  if (isDesktop.value) open.value = false;
}
function onKeydown(e) {
  if (e.key === 'Escape') open.value = false;
}

/* ---------- 导航高度写入 CSS 变量（占位、锚点落点、sticky 偏移共用） ---------- */
const navRef = ref(null);
function syncNavHeight() {
  const h = navRef.value?.offsetHeight;
  if (h) document.documentElement.style.setProperty('--nav-h', h + 'px');
}

/* ---------- 回到顶部 ---------- */
const showTop = ref(false);
const topBtn = ref(null);
const footerEl = ref(null);
const parked = ref(false);
const parkTop = ref(0);
const BTN_GAP = 20;

function updateTopBtn() {
  const y = window.scrollY;
  showTop.value = y > 320;
  const footer = footerEl.value;
  const btn = topBtn.value;
  if (!footer) {
    parked.value = false;
    return;
  }
  const size = btn?.offsetHeight || 44;
  // 悬浮时按钮中心的文档坐标越过页脚顶边即改为停靠，切换前后位置连续
  const floatCenter = y + window.innerHeight - BTN_GAP - size / 2;
  const footerTop = footer.getBoundingClientRect().top + y;
  parked.value = floatCenter > footerTop;
  parkTop.value = Math.max(0, footerTop - size / 2);
}
let ticking = false;
function onScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    updateTopBtn();
  });
}
function backToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ---------- 导航激活判断 ---------- */
function isActive(path) {
  if (path === '/') return route.path === '/';
  return route.path === path || route.path.startsWith(path + '/');
}
// 老站 .htm 地址也高亮对应栏目
function isActiveLoose(path) {
  if (isActive(path)) return true;
  const legacy = route.path.replace(/\.html?$/i, '');
  return legacy === path || legacy.startsWith(path + '/');
}

/* ---------- 点击当前栏目回到顶部 ---------- */
function onNavClick(path) {
  if (isActive(path)) window.scrollTo({ top: 0, behavior: 'smooth' });
}
function onDrawerNavClick(path) {
  open.value = false;
  nextTick(() => onNavClick(path));
}

onMounted(() => {
  mq = window.matchMedia('(min-width: 1200px)');
  isDesktop.value = mq.matches;
  mq.addEventListener('change', syncViewport);
  window.addEventListener('keydown', onKeydown);
  window.addEventListener('resize', syncNavHeight);

  syncNavHeight();
  updateTopBtn();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
});

onUnmounted(() => {
  mq?.removeEventListener('change', syncViewport);
  window.removeEventListener('keydown', onKeydown);
  window.removeEventListener('resize', syncNavHeight);
  window.removeEventListener('scroll', onScroll);
  window.removeEventListener('resize', onScroll);
  document.body.style.overflow = '';
});

// 抽屉展开时锁定页面滚动
watch(open, (v) => {
  document.body.style.overflow = v && !isDesktop.value ? 'hidden' : '';
});
</script>

<template>
  <div id="app-wrapper">
    <nav ref="navRef" class="atz-navbar fixed-top">
      <div class="container atz-navbar-inner">
        <router-link class="atz-brand" to="/" @click="onNavClick('/')">
          <img src="/logo.png" alt="铜豌豆 Linux" width="30" height="30" />
          <span>{{ SITE_NAME }}</span>
        </router-link>

        <!-- 桌面端导航 -->
        <ul class="atz-nav d-none d-xl-flex">
          <li v-for="l in NAV_LINKS" :key="l.to">
            <router-link :to="l.to" :class="{ active: isActiveLoose(l.to) }" @click="onNavClick(l.to)">
              {{ l.label }}
            </router-link>
          </li>
        </ul>

        <div class="atz-nav-actions">
          <a
            class="atz-icon-btn d-none d-md-inline-flex"
            :href="EXT_LINKS.issues"
            target="_blank"
            rel="noopener"
            title="问题反馈"
            aria-label="问题反馈"
          >
            <i class="fa-regular fa-comment-dots" aria-hidden="true"></i>
          </a>
          <button
            class="atz-icon-btn d-none d-xl-inline-flex"
            type="button"
            :title="'主题：' + label"
            :aria-label="'切换主题，当前 ' + label"
            @click="cycle"
          >
            <i :class="['fa-solid', icon]" aria-hidden="true"></i>
          </button>
          <button
            class="atz-icon-btn d-xl-none"
            type="button"
            :aria-expanded="open ? 'true' : 'false'"
            aria-controls="navDrawer"
            aria-label="展开导航"
            @click="open = !open"
          >
            <i :class="['fa-solid', open ? 'fa-xmark' : 'fa-bars']" aria-hidden="true"></i>
          </button>
        </div>
      </div>
    </nav>

    <!-- 移动端：遮罩 + 右侧滑出抽屉 -->
    <Teleport to="body">
      <Transition name="navfade">
        <div v-if="open && !isDesktop" class="nav-backdrop" @click="open = false"></div>
      </Transition>
      <Transition name="navslide">
        <aside v-if="open && !isDesktop" id="navDrawer" class="nav-drawer" aria-label="导航菜单">
          <div class="nav-drawer-header">
            <span class="fw-semibold"><i class="fa-solid fa-bars me-2" aria-hidden="true"></i>导航菜单</span>
            <button class="btn-close btn-close-white" type="button" aria-label="关闭菜单" @click="open = false"></button>
          </div>
          <div class="nav-drawer-body">
            <router-link
              v-for="l in NAV_LINKS"
              :key="l.to"
              class="nav-drawer-link"
              :class="{ active: isActiveLoose(l.to) }"
              :to="l.to"
              @click="onDrawerNavClick(l.to)"
            >
              <i :class="l.icon" aria-hidden="true"></i>{{ l.label }}
            </router-link>
            <div class="nav-drawer-divider"></div>
            <a class="nav-drawer-link" :href="EXT_LINKS.issues" target="_blank" rel="noopener">
              <i class="fa-regular fa-comment-dots" aria-hidden="true"></i>问题反馈
            </a>
            <div class="nav-drawer-divider"></div>
            <button class="btn btn-outline-secondary w-100" type="button" @click="cycle">
              <i :class="['fa-solid', icon, 'me-1']" aria-hidden="true"></i>主题：{{ label }}
            </button>
          </div>
        </aside>
      </Transition>
    </Teleport>

    <main>
      <router-view v-slot="{ Component }">
        <component :is="Component" :key="route.path" />
      </router-view>
    </main>

    <footer v-if="!isToolPage" ref="footerEl" class="atz-footer">
      <div class="footer-watermark" aria-hidden="true"></div>
      <div class="container position-relative">
        <div class="row g-4">
          <div class="col-lg-4 text-center text-lg-start">
            <div class="footer-brand">
              <img src="/logo.png" alt="铜豌豆 Linux" width="32" height="32" />
              <span>{{ SITE_NAME }}</span>
            </div>
            <p class="footer-desc mt-3 mb-0">
              基于 Debian 的中文 Linux 开源操作系统，集成常用中文软件，开箱即用。
              项目全部源代码开放，遵循 GPL3.0 协议。
            </p>
            <div class="footer-social mt-3">
              <a :href="EXT_LINKS.gitee" target="_blank" rel="noopener" title="码云项目主页" aria-label="码云项目主页">
                <i class="fa-solid fa-code-branch" aria-hidden="true"></i>
              </a>
              <a :href="EXT_LINKS.issues" target="_blank" rel="noopener" title="问题反馈" aria-label="问题反馈">
                <i class="fa-regular fa-comment-dots" aria-hidden="true"></i>
              </a>
              <a :href="EXT_LINKS.giteeWww" target="_blank" rel="noopener" title="网站源码" aria-label="网站源码">
                <i class="fa-brands fa-git-alt" aria-hidden="true"></i>
              </a>
            </div>
          </div>

          <div class="col-6 col-lg-2">
            <h6 class="footer-title">站内导航</h6>
            <ul class="list-unstyled footer-list mb-0">
              <li v-for="l in FOOTER_LINKS" :key="l.to">
                <router-link :to="l.to"><i :class="l.icon" aria-hidden="true"></i>{{ l.label }}</router-link>
              </li>
            </ul>
          </div>

          <div class="col-6 col-lg-3">
            <h6 class="footer-title">相关链接</h6>
            <ul class="list-unstyled footer-list mb-0">
              <li v-for="l in FOOTER_RESOURCES" :key="l.href">
                <a :href="l.href" target="_blank" rel="noopener">
                  <i :class="l.icon" aria-hidden="true"></i>{{ l.label }}
                  <i class="fa-solid fa-arrow-up-right-from-square footer-ext" aria-hidden="true"></i>
                </a>
              </li>
            </ul>
          </div>

          <div class="col-lg-3">
            <h6 class="footer-title">联系方式</h6>
            <ul class="list-unstyled footer-list mb-0">
              <li>
                <router-link to="/contact"><i class="fa-regular fa-address-book" aria-hidden="true"></i>联系方式</router-link>
              </li>
              <li>
                <router-link to="/juanzeng"><i class="fa-solid fa-gift" aria-hidden="true"></i>捐赠支持</router-link>
              </li>
              <li>
                <a href="mailto:xsw@atzlinux.com"><i class="fa-regular fa-envelope" aria-hidden="true"></i>xsw@atzlinux.com</a>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div class="footer-beian mt-4 py-3">
        <div class="container">
          <div class="row align-items-center g-2">
            <div class="col-md-7 text-center text-md-start">
              <a :href="BEIAN.icpUrl" target="_blank" rel="noopener noreferrer">{{ BEIAN.icp }}</a>
              <span class="mx-2 opacity-50">·</span>
              <a :href="BEIAN.policeUrl" target="_blank" rel="noopener noreferrer">公安备案号 {{ BEIAN.police }}</a>
            </div>
            <div class="col-md-5 text-center text-md-end">
              <span>版权所有 © {{ SITE_NAME }} · 网站版权协议
                <a :href="LICENSE_URL" target="_blank" rel="noopener noreferrer">{{ LICENSE }}</a>
              </span>
              <span class="footer-sitemap">
                <span class="mx-2 opacity-50">·</span>
                <a href="/sitemap.xml" title="网站地图（sitemap.xml）">网站地图</a>
              </span>
            </div>
          </div>
        </div>
      </div>
    </footer>

    <!-- 回到顶部：悬浮视口右下角，滚到页脚顶边时停靠 -->
    <Transition name="totop">
      <button
        v-if="showTop"
        ref="topBtn"
        type="button"
        class="to-top-btn"
        :class="{ 'is-parked': parked }"
        :style="parked ? { top: parkTop + 'px' } : null"
        aria-label="回到顶部"
        title="回到顶部"
        @click="backToTop"
      >
        <i class="fa-solid fa-chevron-up" aria-hidden="true"></i>
      </button>
    </Transition>
  </div>
</template>

<style scoped>
/* ---------- 顶部导航 ---------- */
.atz-navbar {
  z-index: 1035;
  background-color: var(--atz-navbar-bg);
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  backdrop-filter: saturate(180%) blur(8px);
}
.atz-navbar-inner {
  display: flex;
  align-items: center;
  gap: 1rem;
  height: 68px;
}
.atz-brand {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  color: #fff;
  font-size: 1.2rem;
  font-weight: 700;
  text-decoration: none;
  white-space: nowrap;
  flex: none;
}
.atz-brand img {
  border-radius: 6px;
  background: #fff;
}
.atz-brand:hover {
  color: #fff;
}

.atz-nav {
  list-style: none;
  margin: 0 auto 0 0;
  padding: 0;
  display: flex;
  align-items: center;
  gap: 0.1rem;
  overflow: hidden;
}
.atz-nav a {
  display: block;
  padding: 0.45rem 0.6rem;
  font-size: 0.925rem;
  color: rgba(255, 255, 255, 0.82);
  text-decoration: none;
  border-bottom: 2px solid transparent;
  white-space: nowrap;
  transition: color 0.15s ease, border-color 0.15s ease;
}
.atz-nav a:hover {
  color: #fff;
}
.atz-nav a.active {
  color: #fff;
  font-weight: 600;
  border-bottom-color: var(--atz-brand-light);
}

.atz-nav-actions {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  margin-left: auto;
  flex: none;
}
.atz-icon-btn {
  width: 36px;
  height: 36px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 0.5rem;
  background: transparent;
  color: rgba(255, 255, 255, 0.88);
  font-size: 0.95rem;
  text-decoration: none;
  transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}
.atz-icon-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  border-color: rgba(255, 255, 255, 0.3);
  color: #fff;
}

/* ---------- 抽屉 ---------- */
.nav-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 1040;
}
.nav-drawer {
  position: fixed;
  top: 0;
  right: 0;
  width: 100%;
  max-width: 360px;
  height: 100vh;
  background: var(--bs-body-bg);
  z-index: 1050;
  display: flex;
  flex-direction: column;
  box-shadow: -4px 0 24px rgba(0, 0, 0, 0.2);
}
.nav-drawer-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem 1.25rem;
  background: var(--atz-navbar-bg);
  color: #fff;
}
.nav-drawer-body {
  flex: 1;
  overflow-y: auto;
  padding: 0.5rem 0 1.5rem;
}
.nav-drawer-link {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  padding: 0.8rem 1.25rem;
  color: var(--bs-body-color);
  text-decoration: none;
  font-size: 0.975rem;
  border-left: 3px solid transparent;
  transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}
.nav-drawer-link i {
  width: 1.1rem;
  text-align: center;
  color: var(--bs-secondary-color);
}
.nav-drawer-link:hover {
  background: var(--bs-tertiary-bg);
  color: var(--bs-primary);
  border-left-color: var(--bs-primary);
}
.nav-drawer-link.active {
  background: var(--bs-tertiary-bg);
  color: var(--bs-primary);
  font-weight: 600;
  border-left-color: var(--bs-primary);
}
.nav-drawer-link.active i {
  color: var(--bs-primary);
}
.nav-drawer-divider {
  height: 1px;
  background: var(--atz-surface-border);
  margin: 0.75rem 1.25rem;
}
.navfade-enter-active,
.navfade-leave-active {
  transition: opacity 0.2s ease;
}
.navfade-enter-from,
.navfade-leave-to {
  opacity: 0;
}
.navslide-enter-active,
.navslide-leave-active {
  transition: transform 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}
.navslide-enter-from,
.navslide-leave-to {
  transform: translateX(100%);
}

/* ---------- 页脚 ---------- */
.atz-footer {
  position: relative;
  overflow: hidden;
  background-color: #101216;
  color: rgba(255, 255, 255, 0.85);
  padding-top: 2.5rem;
  margin-top: 3rem;
}
.footer-watermark {
  position: absolute;
  right: 1rem;
  bottom: 3rem;
  width: 200px;
  height: 200px;
  background: url('/logo.png') no-repeat center/contain;
  opacity: 0.06;
  pointer-events: none;
}
.footer-brand {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  font-size: 1.25rem;
  font-weight: 700;
  color: #fff;
}
.footer-brand img {
  border-radius: 6px;
  background: #fff;
}
.footer-desc {
  color: rgba(255, 255, 255, 0.62);
  font-size: 0.9rem;
  line-height: 1.8;
  max-width: 22rem;
}
.footer-social {
  display: flex;
  gap: 0.5rem;
}
.footer-social a {
  width: 34px;
  height: 34px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 0.5rem;
  border: 1px solid rgba(255, 255, 255, 0.16);
  color: rgba(255, 255, 255, 0.8);
  text-decoration: none;
  transition: background-color 0.15s ease, color 0.15s ease;
}
.footer-social a:hover {
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
}
.footer-title {
  font-size: 0.9rem;
  font-weight: 700;
  color: #fff;
  margin-bottom: 0.85rem;
  letter-spacing: 0.03em;
}
.footer-list li {
  margin-bottom: 0.5rem;
}
.footer-list a {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  color: rgba(255, 255, 255, 0.72);
  text-decoration: none;
  font-size: 0.9rem;
  transition: color 0.15s ease;
}
.footer-list a i {
  width: 1rem;
  text-align: center;
  opacity: 0.85;
}
.footer-list a:hover {
  color: #fff;
}
.footer-ext {
  font-size: 0.62rem;
  opacity: 0.5 !important;
  width: auto !important;
}
/* 「· 网站地图」作为一组换行，避免窄屏下被拆成半行 */
.footer-sitemap {
  white-space: nowrap;
}

.footer-beian {
  background-color: #0a0c0f;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  font-size: 0.83rem;
  color: rgba(255, 255, 255, 0.6);
}
.footer-beian a {
  color: rgba(255, 255, 255, 0.6);
  text-decoration: none;
  /* 备案号、协议名、网站地图都不要在中间断行 */
  white-space: nowrap;
}
.footer-beian a:hover {
  color: #fff;
}

/* ---------- 回到顶部 ---------- */
.to-top-btn {
  position: fixed;
  right: 1.25rem;
  bottom: 1.25rem;
  z-index: 1030;
  width: 2.75rem;
  height: 2.75rem;
  padding: 0;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 50%;
  background: #2b3038;
  color: #fff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 0.25rem 0.75rem rgba(0, 0, 0, 0.3);
  transition: background-color 0.15s ease;
}
.to-top-btn:hover {
  background: var(--atz-brand);
}
.to-top-btn.is-parked {
  position: absolute;
  bottom: auto;
}
@media (max-width: 575.98px) {
  .to-top-btn {
    right: 0.75rem;
    bottom: 0.75rem;
    width: 2.5rem;
    height: 2.5rem;
  }
}
.totop-enter-active,
.totop-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}
.totop-enter-from,
.totop-leave-to {
  opacity: 0;
  transform: translateY(0.5rem) scale(0.9);
}
</style>
