<script setup>
import { computed } from 'vue';
import downloads from '../../data/downloads.json';
import packages from '../../data/software.json';
import { newsList } from '../content/index.js';
import { setPageMeta, SITE_DESC } from '../utils/seo.js';
import { EXT_LINKS } from '../site.js';

const current = downloads.current;
const amd64 = downloads.architectures.find((a) => a.id === 'amd64');
const recentNews = computed(() => newsList.slice(0, 5));
const featuredCount = packages.packages.length;
const sectionCount = packages.sections.length;

/** 首页重点推荐的常用中文软件（与老站首页清单保持一致） */
const HIGHLIGHTS = [
  { name: 'QQ', icon: 'fa-brands fa-qq' },
  { name: '微信', icon: 'fa-solid fa-comment' },
  { name: '百度网盘', icon: 'fa-solid fa-cloud' },
  { name: '搜狗输入法', icon: 'fa-solid fa-keyboard' },
  { name: '网易云音乐', icon: 'fa-solid fa-music' },
  { name: 'WPS Office', icon: 'fa-solid fa-file-word' },
  { name: '中文字体', icon: 'fa-solid fa-font' },
  { name: '有道词典', icon: 'fa-solid fa-book' },
];

setPageMeta({ title: '', description: SITE_DESC, path: '/' });
</script>

<template>
  <div>
    <!-- Hero -->
    <section class="hero">
      <div class="container">
      <div class="row align-items-center g-4 position-relative">
        <div class="col-lg-8">
          <div class="d-flex align-items-center gap-3 mb-3">
            <img src="/logo.png" alt="铜豌豆 Linux 图标" class="hero-logo" width="92" height="92" />
            <div>
              <h1 class="hero-title h2 mb-1">铜豌豆 Linux</h1>
              <div class="hero-badge">
                <i class="fa-solid fa-code-branch" aria-hidden="true"></i>
                基于 {{ current.debianBase }}
              </div>
            </div>
          </div>
          <p class="hero-sub mb-4">
            <a :href="EXT_LINKS.debian" target="_blank" rel="noopener" class="fw-semibold">Debian</a>
            是一款非常优秀的 Linux 操作系统，但默认安装缺少中文桌面用户常用的软件。
            《铜豌豆 Linux》在 Debian 基础上制作并集成常用软件，提供一次性安装解决方案，
            大幅节省定制 Debian 的时间，实现真正的「开箱即用」。
          </p>
          <div class="d-flex flex-wrap gap-2">
            <router-link to="/download" class="btn btn-primary btn-lg">
              <i class="fa-solid fa-download me-2" aria-hidden="true"></i>下载安装文件
            </router-link>
            <router-link to="/yjaz" class="btn btn-outline-light btn-lg">
              <i class="fa-solid fa-wand-magic-sparkles me-2" aria-hidden="true"></i>一键安装脚本
            </router-link>
          </div>
          <div class="mt-4 d-flex flex-wrap gap-4 hero-facts">
            <div>
              <div class="fact-value">{{ current.version }}</div>
              <div class="fact-label">当前版本</div>
            </div>
            <div>
              <div class="fact-value">{{ current.releaseDate }}</div>
              <div class="fact-label">发布日期</div>
            </div>
            <div>
              <div class="fact-value">{{ featuredCount }}+</div>
              <div class="fact-label">已收录软件包</div>
            </div>
            <div>
              <div class="fact-value">amd64 / arm64</div>
              <div class="fact-label">支持架构</div>
            </div>
          </div>
        </div>

        <div class="col-lg-4">
          <div class="hero-panel">
            <div class="d-flex align-items-center gap-2 mb-3">
              <i class="fa-solid fa-bolt text-brand" aria-hidden="true"></i>
              <span class="fw-semibold">最新版本</span>
            </div>
            <div class="hero-panel-version">{{ current.version }}</div>
            <ul class="list-unstyled hero-panel-list mb-3">
              <li><i class="fa-solid fa-circle-check" aria-hidden="true"></i>发布于 {{ current.releaseDate }}</li>
              <li><i class="fa-solid fa-circle-check" aria-hidden="true"></i>{{ current.debianBase }}</li>
              <li><i class="fa-solid fa-circle-check" aria-hidden="true"></i>默认实时 RT 内核</li>
              <li><i class="fa-solid fa-circle-check" aria-hidden="true"></i>安装文件{{ amd64 ? ' ' + amd64.size : '' }}</li>
            </ul>
            <router-link to="/download" class="btn btn-primary w-100">
              <i class="fa-solid fa-download me-2" aria-hidden="true"></i>立即下载
            </router-link>
            <router-link
              :to="current.newsPath"
              class="btn btn-link btn-sm w-100 mt-1 hero-panel-more text-decoration-none"
            >
              查看版本发布说明<i class="fa-solid fa-chevron-right ms-1" aria-hidden="true"></i>
            </router-link>
          </div>
        </div>
      </div>
      </div>
    </section>

    <div class="container py-4 py-lg-5">
    <!-- 快速入口 -->
    <section class="row g-3 g-lg-4 mb-4 mb-lg-5">
      <div class="col-md-4">
        <router-link to="/download" class="card h-100 text-decoration-none text-body card-hover">
          <div class="card-body">
            <div class="quick-icon"><i class="fa-solid fa-compact-disc" aria-hidden="true"></i></div>
            <h2 class="h5 mt-3 mb-2">下载安装</h2>
            <p class="text-secondary small mb-0">
              获取 amd64 / arm64 架构 iso 安装文件，国内多个镜像站点可选，附校验与签名验证方式。
            </p>
          </div>
        </router-link>
      </div>
      <div class="col-md-4">
        <router-link to="/software" class="card h-100 text-decoration-none text-body card-hover">
          <div class="card-body">
            <div class="quick-icon"><i class="fa-solid fa-box-open" aria-hidden="true"></i></div>
            <h2 class="h5 mt-3 mb-2">软件生态</h2>
            <p class="text-secondary small mb-0">
              已按 {{ sectionCount }} 个分类收录 {{ featuredCount }} 个软件包，覆盖通信、办公、字体、影音等场景。
            </p>
          </div>
        </router-link>
      </div>
      <div class="col-md-4">
        <router-link to="/news" class="card h-100 text-decoration-none text-body card-hover">
          <div class="card-body">
            <div class="quick-icon"><i class="fa-regular fa-newspaper" aria-hidden="true"></i></div>
            <h2 class="h5 mt-3 mb-2">项目动态</h2>
            <p class="text-secondary small mb-0">
              版本发布公告、上游社区进展与项目里程碑，完整记录项目从 2020 年至今的发展历程。
            </p>
          </div>
        </router-link>
      </div>
    </section>

    <!-- 中文软件生态 -->
    <section class="card mb-4 mb-lg-5">
      <div class="card-body p-4">
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <h2 class="h4 mb-0">
            <i class="fa-solid fa-cubes text-brand me-2" aria-hidden="true"></i>两个软件源，开箱即用
          </h2>
          <router-link to="/software" class="btn btn-sm btn-outline-primary">
            查看完整软件列表<i class="fa-solid fa-arrow-right ms-1" aria-hidden="true"></i>
          </router-link>
        </div>
        <p class="text-secondary">
          软件使用十分重要，铜豌豆软件生态目前已经完成了许多流行的中文软件收录工作：
        </p>
        <div class="row row-cols-2 row-cols-sm-3 row-cols-lg-4 g-3 mb-4">
          <div v-for="s in HIGHLIGHTS" :key="s.name" class="col">
            <div class="highlight-chip">
              <i :class="s.icon" aria-hidden="true"></i>
              <span>{{ s.name }}</span>
            </div>
          </div>
        </div>
        <hr />
        <p class="mb-3 text-secondary">
          Debian 自身软件包资源也很丰富，约有 64000 个软件包，《铜豌豆 Linux》100% 兼容这些软件包，
          并内置 Debian 国内官方镜像源。
        </p>
        <div class="d-flex flex-wrap gap-2">
          <a :href="EXT_LINKS.packagesDebian" target="_blank" rel="noopener" class="btn btn-outline-secondary btn-sm">
            <i class="fa-solid fa-magnifying-glass me-1" aria-hidden="true"></i>搜索 Debian 软件包
          </a>
          <a
            href="https://www.debian.org/distrib/packages#search_packages"
            target="_blank"
            rel="noopener"
            class="btn btn-outline-secondary btn-sm"
          >
            <i class="fa-solid fa-list me-1" aria-hidden="true"></i>软件包分类展示
          </a>
        </div>
      </div>
    </section>

    <!-- 桌面环境截屏 -->
    <section class="card mb-4 mb-lg-5">
      <div class="card-body p-4">
        <h2 class="h4 mb-1">
          <i class="fa-solid fa-desktop text-brand me-2" aria-hidden="true"></i>理性、易用、清晰的桌面环境
        </h2>
        <p class="text-secondary">安装完成后，各个软件在同一个屏幕展示的截屏如下：</p>
        <div class="row g-3">
          <div class="col-lg-6">
            <img
              class="img-fluid rounded border"
              src="/images/cdn.atzlinux.com/atzlinux/img/yjaz-v12-jieping.png"
              alt="一键安装软件截屏"
              loading="lazy"
            />
          </div>
          <div class="col-lg-6">
            <img
              class="img-fluid rounded border"
              src="/images/cdn.atzlinux.com/atzlinux/img/yjaz-v12-jieping.png"
              alt="系统安装软件截屏"
              loading="lazy"
            />
          </div>
        </div>
      </div>
    </section>

    <!-- 特性 -->
    <section class="row g-3 g-lg-4 mb-4 mb-lg-5">
      <div class="col-lg-4">
        <div class="card h-100"><div class="card-body">
          <h3 class="h5 mb-3"><i class="fa-solid fa-microchip text-brand me-2" aria-hidden="true"></i>CPU 架构支持</h3>
          <ul class="mb-0 text-secondary small feature-list">
            <li><strong class="text-body">amd64</strong>：支持国内常用的 Intel / AMD 64 位 CPU</li>
            <li><strong class="text-body">arm64</strong>：支持 ARMv8 指令集 64 位 CPU</li>
          </ul>
        </div></div>
      </div>
      <div class="col-lg-4">
        <div class="card h-100"><div class="card-body">
          <h3 class="h5 mb-3"><i class="fa-solid fa-plug text-brand me-2" aria-hidden="true"></i>外设与互联</h3>
          <ul class="mb-0 text-secondary small feature-list">
            <li>支持蓝牙网络热点接入，手机 5G 网络可共享给电脑</li>
            <li>支持蓝牙音频源，可将手机声音输出为电脑音箱</li>
            <li>支持苹果、安卓手机通过数据线拷贝照片与文件</li>
            <li>支持部分型号摄像头，可用「茄子」拍照录像</li>
          </ul>
        </div></div>
      </div>
      <div class="col-lg-4">
        <div class="card h-100" id="rt"><div class="card-body">
          <h3 class="h5 mb-3">
            <i class="fa-solid fa-gauge-high text-brand me-2" aria-hidden="true"></i>默认 RT 实时内核
          </h3>
          <p class="text-secondary small mb-2">
            铜豌豆默认使用打过实时补丁 PREEMPT_RT 的内核，能够提升鼠标键盘操作响应速度。
            即使在硬件性能较低、负载较大的情况下，也能让低优先级进程达到毫秒级低延时响应。
          </p>
          <router-link to="/skills/kernel-normal" class="small text-decoration-none">
            如何切换普通内核 / 最新版内核<i class="fa-solid fa-arrow-right ms-1" aria-hidden="true"></i>
          </router-link>
        </div></div>
      </div>
    </section>

    <!-- 最新动态 -->
    <section class="card mb-4 mb-lg-5">
      <div class="card-body p-4">
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <h2 class="h4 mb-0"><i class="fa-regular fa-newspaper text-brand me-2" aria-hidden="true"></i>最新动态</h2>
          <router-link to="/news" class="btn btn-sm btn-outline-primary">
            全部新闻<i class="fa-solid fa-arrow-right ms-1" aria-hidden="true"></i>
          </router-link>
        </div>
        <ul class="list-unstyled news-mini mb-0">
          <li v-for="n in recentNews" :key="n.key">
            <router-link :to="n.route" class="news-mini-link">
              <span class="news-mini-date">{{ n.date }}</span>
              <span class="news-mini-title">{{ n.data.title }}</span>
            </router-link>
          </li>
        </ul>
      </div>
    </section>

    <!-- 安全性声明（老站首页锚点 #security，需保留） -->
    <section id="security" class="card mb-4 mb-lg-5">
      <div class="card-body p-4">
        <h2 class="h4 mb-3">
          <i class="fa-solid fa-shield-halved text-brand me-2" aria-hidden="true"></i>安全性声明
          <a class="home-anchor" href="#security" aria-label="安全性声明 永久链接">
            <i class="fa-solid fa-link" aria-hidden="true"></i>
          </a>
        </h2>
        <p class="text-secondary">
          Linux/Debian 的安全性在业界享有盛誉，本系统默认继承
          <a :href="EXT_LINKS.debianSecurity" target="_blank" rel="noopener">Debian 的所有安全机制</a>。
        </p>
        <p class="text-secondary">
          Debian 安全更新和业界公认的
          <a :href="EXT_LINKS.cve" target="_blank" rel="noopener">CVE 安全组织</a> 紧密配合。
        </p>
        <ul class="mb-3 text-secondary feature-list">
          <li>
            <strong class="text-body">Debian 软件包</strong>：已经设置好国内的 Debian 官方安全软件更新源，
            使用 <code>apt update; apt upgrade</code> 命令即可安装升级 Debian 最新安全软件包。
          </li>
          <li>
            <strong class="text-body">商业软件</strong>：都从商业公司官网下载，本系统上原则上不做修改；
            如商业软件的原有软件包有无法适配 Debian 的问题，也只做最小的适配修改，所有改动都开放源代码。
          </li>
          <li>
            <strong class="text-body">开源软件</strong>：都从开源项目主页下载；有 deb 包、能够用的直接使用，
            需要适配 Debian 进行格式转换和修改的软件包，改动过程也全部开放代码。
          </li>
          <li><strong class="text-body">自制软件</strong>：本系统自己制作的软件包，全部开放源代码。</li>
        </ul>
        <p class="text-secondary">
          本项目所有源代码地址：<a :href="EXT_LINKS.giteeOrg" target="_blank" rel="noopener">{{ EXT_LINKS.giteeOrg }}</a>
        </p>
        <p class="text-secondary mb-0">
          大家有发现本系统的任何安全问题，麻烦及时向
          <a href="mailto:xsw@atzlinux.com">我们反馈处理</a>，谢谢！
          欢迎使用加密邮件，gpg id：<code>0x2F338C7DC7909957</code>
        </p>
      </div>
    </section>

    <!-- 免责声明（老站首页锚点 #copyright，需保留） -->
    <section id="copyright" class="card mb-2">
      <div class="card-body p-4">
        <h2 class="h4 mb-3">
          <i class="fa-solid fa-scale-balanced text-brand me-2" aria-hidden="true"></i>免责声明
          <a class="home-anchor" href="#copyright" aria-label="免责声明 永久链接">
            <i class="fa-solid fa-link" aria-hidden="true"></i>
          </a>
        </h2>
        <ul class="mb-3 text-secondary feature-list">
          <li>本操作系统基于开源软件和各个厂家的商业软件集成，对使用此操作系统造成的任何问题和损失，均不承担任何赔偿责任。</li>
          <li>相关商业软件的知识产权归各商业公司拥有，相关知识产权风险请自行承担。</li>
          <li>本项目基于 Debian，但不属于 Debian 官方。本项目的任何问题，均与 Debian 官方项目无关。</li>
        </ul>
        <p class="text-secondary mb-0">
          Debian 是 Software in the Public Interest, Inc. 的注册商标。
          <a :href="EXT_LINKS.debianTrademark" target="_blank" rel="noopener">
            Debian is a registered trademark owned by Software in the Public Interest, Inc.
          </a>
          本操作系统与 Debian 官方组织没有任何关系。
        </p>
      </div>
    </section>
  </div>
  </div>
</template>

<style scoped>
/* 老站首页锚点（#rt / #security / #copyright）：固定导航栏下方留出落点间距 */
section[id],
.card[id] {
  scroll-margin-top: calc(var(--nav-h, 68px) + 16px);
}
.home-anchor {
  margin-left: 0.4rem;
  font-size: 0.68em;
  opacity: 0;
  text-decoration: none;
  color: var(--bs-secondary-color);
  transition: opacity 0.15s ease;
}
h2:hover .home-anchor {
  opacity: 0.65;
}
.home-anchor:hover {
  opacity: 1;
}

.hero-facts {
  border-top: 1px solid var(--atz-hero-divider);
  padding-top: 1.25rem;
}
.fact-value {
  font-size: 1.05rem;
  font-weight: 700;
}
.fact-label {
  font-size: 0.78rem;
  color: var(--atz-hero-sub);
}
.hero-panel {
  background: var(--atz-hero-panel-bg);
  border: 1px solid var(--atz-hero-panel-border);
  border-radius: 0.9rem;
  padding: 1.4rem;
  box-shadow: var(--atz-hero-panel-shadow);
}
.hero-panel-version {
  font-size: 2rem;
  font-weight: 800;
  line-height: 1.1;
  margin-bottom: 0.85rem;
  color: var(--atz-hero-fg);
}
.hero-panel-list li {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--atz-hero-panel-fg);
  font-size: 0.875rem;
  margin-bottom: 0.4rem;
}
.hero-panel-list i {
  color: var(--atz-green);
  font-size: 0.8rem;
}
.hero-panel-more {
  color: var(--atz-hero-panel-fg);
}
.hero-panel-more:hover {
  color: var(--atz-hero-fg);
}

.quick-icon {
  width: 46px;
  height: 46px;
  border-radius: 0.7rem;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.25rem;
  background: rgba(var(--bs-primary-rgb), 0.1);
  color: var(--bs-primary);
}

.highlight-chip {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.7rem 0.9rem;
  border-radius: 0.6rem;
  background: var(--bs-tertiary-bg);
  border: 1px solid var(--atz-surface-border);
  font-size: 0.9rem;
  font-weight: 500;
}
.highlight-chip i {
  color: var(--bs-primary);
  font-size: 1.05rem;
  width: 1.15rem;
  text-align: center;
}

.feature-list {
  padding-left: 1.1rem;
  line-height: 1.8;
}
.feature-list li {
  margin-bottom: 0.4rem;
}

.news-mini li {
  border-bottom: 1px dashed var(--atz-surface-border);
}
.news-mini li:last-child {
  border-bottom: none;
}
.news-mini-link {
  display: flex;
  gap: 1rem;
  padding: 0.7rem 0;
  text-decoration: none;
  color: var(--bs-body-color);
}
.news-mini-link:hover {
  color: var(--bs-primary);
}
.news-mini-date {
  flex: none;
  width: 6.5rem;
  color: var(--bs-secondary-color);
  font-size: 0.875rem;
  font-variant-numeric: tabular-nums;
}
.news-mini-title {
  flex: 1;
  font-size: 0.95rem;
}
@media (max-width: 575.98px) {
  .news-mini-link {
    flex-direction: column;
    gap: 0.15rem;
  }
  .news-mini-date {
    width: auto;
  }
}
</style>
