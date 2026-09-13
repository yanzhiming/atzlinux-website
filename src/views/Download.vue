<script setup>
/**
 * 下载页
 *
 * 设计原则：页面主体只回答一件事——「我要下哪个架构、点哪里下载」。
 * 老版本把版本信息、6 个镜像、历史版本表、子版本说明、捐赠、自建镜像全铺在一屏里，
 * 信息密度过高反而找不到下载按钮。现在拆成三层：
 *   1. 常驻：架构切换 + 当前版本 + 一个「选择镜像下载」按钮
 *   2. 按需：镜像列表放弹窗；校验/发布说明/子版本/历史版本各自折叠
 *   3. 下沉：自建镜像、捐赠等引导性内容收进折叠区或链接到专页
 */
import { computed, ref, onMounted, onUnmounted, nextTick } from 'vue';
import PageHeader from '../components/PageHeader.vue';
import downloads from '../../data/downloads.json';
import { setPageMeta } from '../utils/seo.js';

const arches = downloads.architectures;
const current = downloads.current;
const activeId = ref(arches.find((a) => a.current)?.id || arches[0].id);
const active = computed(() => arches.find((a) => a.id === activeId.value) || arches[0]);

/** 折叠区状态：默认全部收起，页面保持精简 */
const open = ref({ mirrors: false, history: false, subver: false, mirrorHelp: false });
function toggle(key) {
  open.value[key] = !open.value[key];
}

/* ---------------- 镜像选择弹窗 ---------------- */
const modalOpen = ref(false);
const modalArch = ref(null);
const copied = ref('');
const modalRef = ref(null);

function openMirrors(arch = active.value) {
  modalArch.value = arch;
  modalOpen.value = true;
  copied.value = '';
  nextTick(() => modalRef.value?.focus());
}
function closeMirrors() {
  modalOpen.value = false;
}
function onKeydown(e) {
  if (e.key === 'Escape' && modalOpen.value) closeMirrors();
}
onMounted(() => window.addEventListener('keydown', onKeydown));
onUnmounted(() => window.removeEventListener('keydown', onKeydown));

async function copyUrl(url) {
  try {
    await navigator.clipboard.writeText(url);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = url;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
    } finally {
      document.body.removeChild(ta);
    }
  }
  copied.value = url;
  setTimeout(() => {
    if (copied.value === url) copied.value = '';
  }, 1800);
}

/** 历史版本（当前架构下） */
const history = computed(() => active.value.history || []);

setPageMeta({
  title: '下载',
  description:
    '《铜豌豆 Linux》操作系统 iso 安装文件下载，支持 amd64 与 arm64 架构，提供国内多个镜像站点、校验和与公钥签名验证方式。',
  path: '/download',
});
</script>

<template>
  <div class="container py-4 py-lg-5">
    <PageHeader
      icon="fa-solid fa-download"
      title="下载"
      desc="选择 CPU 架构后点击下载即可。安装文件较大，建议使用有线网络。"
    >
      <p class="page-desc mb-0">
        安装前请先阅读<router-link to="/iso-install#install-prepare">安装准备事项</router-link>，
        完整步骤见 <router-link to="/iso-install">ISO 安装指南</router-link>。
      </p>
    </PageHeader>

    <!-- 架构选择 -->
    <div class="arch-switch mb-4" role="tablist" aria-label="选择 CPU 架构">
      <button
        v-for="a in arches"
        :key="a.id"
        type="button"
        role="tab"
        class="arch-option"
        :class="{ active: a.id === activeId }"
        :aria-selected="a.id === activeId"
        @click="activeId = a.id"
      >
        <span class="arch-option-name">
          <i class="fa-solid fa-microchip me-2" aria-hidden="true"></i>{{ a.label }}
        </span>
        <span class="arch-option-desc">{{ a.desc }}</span>
        <span v-if="a.current" class="arch-option-flag">最新版</span>
      </button>
    </div>

    <!-- 下载主体 -->
    <div class="card download-main mb-4">
      <div class="card-body p-4 p-lg-5">
        <div class="row align-items-center g-4">
          <div class="col-lg-7">
            <div class="d-flex flex-wrap align-items-center gap-2 mb-3">
              <span v-if="active.current" class="badge bg-brand">最新稳定版</span>
              <span v-else class="badge text-bg-warning">旧版本</span>
              <span class="text-secondary small">{{ current.debianBase }}</span>
            </div>
            <h2 class="download-version mb-2">{{ active.version }}</h2>
            <ul class="list-unstyled download-meta mb-0">
              <li><i class="fa-regular fa-calendar" aria-hidden="true"></i>发布于 {{ active.releaseDate }}</li>
              <li><i class="fa-solid fa-hard-drive" aria-hidden="true"></i>安装文件{{ active.size ? ' ' + active.size : '大小见镜像列表' }}</li>
              <li><i class="fa-solid fa-server" aria-hidden="true"></i>{{ active.mirrors.length }} 个国内镜像站点</li>
            </ul>
          </div>
          <div class="col-lg-5">
            <button type="button" class="btn btn-primary btn-lg w-100 mb-2" @click="openMirrors()">
              <i class="fa-solid fa-download me-2" aria-hidden="true"></i>选择镜像下载
            </button>
            <div class="d-flex gap-2">
              <a
                :href="active.checksum"
                target="_blank"
                rel="noopener"
                class="btn btn-outline-secondary btn-sm flex-fill"
              >
                <i class="fa-solid fa-shield-halved me-1" aria-hidden="true"></i>校验文件
              </a>
              <router-link :to="active.newsPath" class="btn btn-outline-secondary btn-sm flex-fill">
                <i class="fa-regular fa-newspaper me-1" aria-hidden="true"></i>发布说明
              </router-link>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 该版本的已知问题（有才显示，且只保留最重要的位置） -->
    <div v-if="active.notes?.length" class="callout callout-danger mb-4">
      <div class="callout-title">
        <i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i>该版本已知问题
      </div>
      <div class="callout-body">
        <ul class="mb-0">
          <li v-for="(n, i) in active.notes" :key="i">{{ n }}</li>
        </ul>
      </div>
    </div>

    <!-- 按需展开的信息 -->
    <div class="accordion-list mb-4">
      <!-- 镜像直链 -->
      <div class="acc-item">
        <button type="button" class="acc-head" :aria-expanded="open.mirrors" @click="toggle('mirrors')">
          <span><i class="fa-solid fa-link me-2" aria-hidden="true"></i>全部镜像直链（便于复制或脚本下载）</span>
          <i :class="['fa-solid', open.mirrors ? 'fa-chevron-up' : 'fa-chevron-down']" aria-hidden="true"></i>
        </button>
        <div v-if="open.mirrors" class="acc-body">
          <div v-for="(m, i) in active.mirrors" :key="i" class="mirror-row">
            <div class="mirror-info">
              <div class="mirror-name">
                <i class="fa-solid fa-location-dot" aria-hidden="true"></i>{{ m.name }}
                <span v-if="m.note" class="mirror-note">· {{ m.note }}</span>
              </div>
              <div class="mirror-url" :title="m.url">{{ m.url }}</div>
            </div>
            <div class="mirror-actions">
              <button
                type="button"
                class="btn btn-sm btn-outline-secondary"
                :title="copied === m.url ? '已复制' : '复制链接'"
                @click="copyUrl(m.url)"
              >
                <i :class="['fa-solid', copied === m.url ? 'fa-check' : 'fa-copy']" aria-hidden="true"></i>
              </button>
              <a :href="m.url" class="btn btn-sm btn-primary" target="_blank" rel="noopener">下载</a>
            </div>
          </div>
        </div>
      </div>

      <!-- 历史版本 -->
      <div v-if="history.length" class="acc-item">
        <button type="button" class="acc-head" :aria-expanded="open.history" @click="toggle('history')">
          <span><i class="fa-solid fa-clock-rotate-left me-2" aria-hidden="true"></i>历史版本（{{ history.length }}）</span>
          <i :class="['fa-solid', open.history ? 'fa-chevron-up' : 'fa-chevron-down']" aria-hidden="true"></i>
        </button>
        <div v-if="open.history" class="acc-body">
          <div class="table-responsive">
            <table class="table align-middle mb-0">
              <thead>
                <tr>
                  <th scope="col">版本号</th>
                  <th scope="col">发布日期</th>
                  <th scope="col" class="text-end">操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="h in history" :key="h.version">
                  <td class="fw-semibold">{{ h.version }}</td>
                  <td class="text-secondary small">{{ h.releaseDate }}</td>
                  <td class="text-end">
                    <button
                      v-if="h.mirrors?.length"
                      type="button"
                      class="btn btn-sm btn-outline-primary"
                      @click="openMirrors({ ...h, title: active.title, desc: '' })"
                    >
                      下载
                    </button>
                    <router-link :to="h.newsPath" class="btn btn-sm btn-outline-secondary ms-1">
                      发布说明
                    </router-link>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- 子版本选择 -->
      <div class="acc-item">
        <button type="button" class="acc-head" :aria-expanded="open.subver" @click="toggle('subver')">
          <span><i class="fa-solid fa-layer-group me-2" aria-hidden="true"></i>安装时如何选择子版本？</span>
          <i :class="['fa-solid', open.subver ? 'fa-chevron-up' : 'fa-chevron-down']" aria-hidden="true"></i>
        </button>
        <div v-if="open.subver" class="acc-body">
          <p class="text-secondary">
            iso 文件集成了 6 个软件包组合子版本，安装过程中会看到选择界面。
            非 Linux 技术人员请选择一种「大众用户版」。
          </p>
          <img
            class="img-fluid rounded border mb-3"
            src="/images/cdn.atzlinux.com/pics/d-i/simple-cdd_profiles_0.png"
            alt="iso 安装过程中的子版本选择界面"
            loading="lazy"
          />
          <div class="d-flex flex-wrap gap-2">
            <router-link to="/faq/ver" class="btn btn-outline-primary btn-sm">
              6 个子版本的详细区别<i class="fa-solid fa-arrow-right ms-1" aria-hidden="true"></i>
            </router-link>
            <router-link to="/iso-type" class="btn btn-outline-secondary btn-sm">
              <i class="fa-solid fa-compact-disc me-1" aria-hidden="true"></i>iso 版本类型
            </router-link>
          </div>
        </div>
      </div>

      <!-- 校验与下载注意事项 -->
      <div class="acc-item">
        <button
          type="button"
          class="acc-head"
          :aria-expanded="open.mirrorHelp"
          @click="toggle('mirrorHelp')"
        >
          <span><i class="fa-solid fa-circle-info me-2" aria-hidden="true"></i>下载注意事项与完整性校验</span>
          <i :class="['fa-solid', open.mirrorHelp ? 'fa-chevron-up' : 'fa-chevron-down']" aria-hidden="true"></i>
        </button>
        <div v-if="open.mirrorHelp" class="acc-body">
          <ul class="mb-3">
            <li v-for="(t, i) in downloads.tips" :key="i">{{ t }}</li>
          </ul>
          <p class="mb-2 text-secondary small">
            下载完成后建议做完整性验证，支持校验和与公钥签名验证：
          </p>
          <div class="d-flex flex-wrap gap-2">
            <a :href="active.checksum" target="_blank" rel="noopener" class="btn btn-outline-secondary btn-sm">
              校验文件目录<i class="fa-solid fa-arrow-up-right-from-square ms-1" aria-hidden="true"></i>
            </a>
            <a :href="downloads.hosted.url" target="_blank" rel="noopener" class="btn btn-outline-secondary btn-sm">
              全部历史版本目录<i class="fa-solid fa-arrow-up-right-from-square ms-1" aria-hidden="true"></i>
            </a>
          </div>
        </div>
      </div>
    </div>

    <!-- 后续步骤：入门三步 + 常见问题 -->
    <div class="next-steps">
      <div class="next-title">下载完成后：安装三步</div>
      <div class="row g-3">
        <div class="col-md-4">
          <router-link to="/makeusb" class="next-card">
            <i class="fa-solid fa-usb" aria-hidden="true"></i>
            <span>
              <strong>1. 制作安装 U 盘</strong>
              <small>dd 命令或图形化工具写入 U 盘</small>
            </span>
          </router-link>
        </div>
        <div class="col-md-4">
          <router-link to="/iso-install" class="next-card">
            <i class="fa-solid fa-hard-drive" aria-hidden="true"></i>
            <span>
              <strong>2. ISO 安装指南</strong>
              <small>启动方式、Secure Boot、分区与安装步骤</small>
            </span>
          </router-link>
        </div>
        <div class="col-md-4">
          <router-link to="/first-run" class="next-card">
            <i class="fa-solid fa-right-to-bracket" aria-hidden="true"></i>
            <span>
              <strong>3. 安装后首次启动</strong>
              <small>登录、默认密码、网络与主机名配置</small>
            </span>
          </router-link>
        </div>
      </div>

      <div class="next-title mt-4">遇到问题 / 参与项目</div>
      <div class="row g-3">
        <div class="col-md-4">
          <router-link to="/iso-type" class="next-card">
            <i class="fa-solid fa-compact-disc" aria-hidden="true"></i>
            <span>
              <strong>ISO 版本类型说明</strong>
              <small>子版本差异、历史版本与特殊版本</small>
            </span>
          </router-link>
        </div>
        <div class="col-md-4">
          <router-link to="/faq/wl" class="next-card">
            <i class="fa-solid fa-wifi" aria-hidden="true"></i>
            <span>
              <strong>装完连不上网？</strong>
              <small>无线网卡驱动的安装方法</small>
            </span>
          </router-link>
        </div>
        <div class="col-md-4">
          <router-link to="/iso-mirrors" class="next-card">
            <i class="fa-solid fa-server" aria-hidden="true"></i>
            <span>
              <strong>为项目提供镜像</strong>
              <small>有闲置带宽可以一起加速下载</small>
            </span>
          </router-link>
        </div>
      </div>
    </div>

    <!-- 镜像选择弹窗 -->
    <Teleport to="body">
      <Transition name="modalfade">
        <div v-if="modalOpen" class="modal-backdrop-custom" @click.self="closeMirrors">
          <div
            ref="modalRef"
            class="modal-panel"
            role="dialog"
            aria-modal="true"
            aria-label="选择镜像站点"
            tabindex="-1"
          >
            <div class="modal-panel-head">
              <div>
                <div class="fw-semibold">选择镜像站点</div>
                <div class="small opacity-75">{{ modalArch?.title || modalArch?.label }} · {{ modalArch?.version }}</div>
              </div>
              <button type="button" class="btn-close btn-close-white" aria-label="关闭" @click="closeMirrors"></button>
            </div>
            <div class="modal-panel-body">
              <div v-for="(m, i) in modalArch?.mirrors || []" :key="i" class="modal-mirror">
                <div class="min-w-0 flex-grow-1">
                  <div class="mirror-name">
                    <i class="fa-solid fa-location-dot" aria-hidden="true"></i>{{ m.name }}
                    <span v-if="m.note" class="mirror-note">· {{ m.note }}</span>
                  </div>
                  <div class="mirror-url" :title="m.url">{{ m.url }}</div>
                </div>
                <div class="mirror-actions">
                  <button
                    type="button"
                    class="btn btn-sm btn-outline-secondary"
                    :title="copied === m.url ? '已复制' : '复制链接'"
                    @click="copyUrl(m.url)"
                  >
                    <i :class="['fa-solid', copied === m.url ? 'fa-check' : 'fa-copy']" aria-hidden="true"></i>
                  </button>
                  <a :href="m.url" class="btn btn-sm btn-primary" target="_blank" rel="noopener">下载</a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
/* ---------- 架构选择 ---------- */
.arch-switch {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}
.arch-option {
  position: relative;
  flex: 1 1 16rem;
  text-align: left;
  border: 1px solid var(--atz-surface-border);
  border-radius: 0.75rem;
  background: var(--atz-surface);
  padding: 1rem 1.15rem;
  transition: border-color 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease;
}
.arch-option:hover {
  border-color: rgba(var(--bs-primary-rgb), 0.45);
}
.arch-option.active {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 2px rgba(var(--bs-primary-rgb), 0.16);
  background: rgba(var(--bs-primary-rgb), 0.04);
}
.arch-option-name {
  display: block;
  font-weight: 700;
  font-size: 1.05rem;
  margin-bottom: 0.25rem;
}
.arch-option.active .arch-option-name {
  color: var(--bs-primary);
}
.arch-option-desc {
  display: block;
  font-size: 0.83rem;
  color: var(--bs-secondary-color);
  line-height: 1.6;
}
.arch-option-flag {
  position: absolute;
  top: 0.7rem;
  right: 0.75rem;
  font-size: 0.68rem;
  font-weight: 600;
  color: #fff;
  background: var(--atz-brand);
  border-radius: 999px;
  padding: 0.1rem 0.5rem;
}

/* ---------- 下载主体 ---------- */
.download-main {
  background: linear-gradient(135deg, rgba(var(--bs-primary-rgb), 0.07), transparent 55%);
}
.download-version {
  font-size: 2.4rem;
  font-weight: 800;
  line-height: 1.1;
  letter-spacing: 0.01em;
}
.download-meta li {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--bs-secondary-color);
  font-size: 0.9rem;
  margin-bottom: 0.35rem;
}
.download-meta i {
  width: 1rem;
  color: var(--bs-primary);
  font-size: 0.85rem;
}

/* ---------- 折叠区 ---------- */
.accordion-list {
  border: 1px solid var(--atz-surface-border);
  border-radius: 0.75rem;
  overflow: hidden;
  background: var(--atz-surface);
}
.acc-item + .acc-item {
  border-top: 1px solid var(--atz-surface-border);
}
.acc-head {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.95rem 1.15rem;
  background: transparent;
  border: none;
  text-align: left;
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--bs-body-color);
  transition: background-color 0.15s ease;
}
.acc-head:hover {
  background: var(--bs-tertiary-bg);
}
.acc-head > span i {
  color: var(--bs-primary);
}
.acc-body {
  padding: 0 1.15rem 1.15rem;
}

.mirror-row {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.6rem 0;
  border-bottom: 1px dashed var(--atz-surface-border);
}
.mirror-row:last-child {
  border-bottom: none;
}
.mirror-info {
  min-width: 0;
  flex: 1;
}
.mirror-name {
  font-size: 0.875rem;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 0.4rem;
  flex-wrap: wrap;
}
.mirror-name i {
  color: var(--bs-primary);
  font-size: 0.78rem;
}
.mirror-note {
  font-weight: 400;
  color: var(--bs-secondary-color);
  font-size: 0.8rem;
}
.mirror-url {
  font-size: 0.75rem;
  color: var(--bs-secondary-color);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  margin-top: 0.15rem;
}
.mirror-actions {
  display: flex;
  gap: 0.4rem;
  flex: none;
}

/* ---------- 后续步骤 ---------- */
.next-steps {
  border-top: 1px solid var(--atz-surface-border);
  padding-top: 1.5rem;
}
.next-title {
  font-size: 0.9rem;
  font-weight: 700;
  color: var(--bs-secondary-color);
  margin-bottom: 0.85rem;
}
.next-card {
  display: flex;
  align-items: center;
  gap: 0.85rem;
  height: 100%;
  padding: 0.9rem 1rem;
  border: 1px solid var(--atz-surface-border);
  border-radius: 0.7rem;
  background: var(--atz-surface);
  text-decoration: none;
  color: var(--bs-body-color);
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}
.next-card:hover {
  border-color: rgba(var(--bs-primary-rgb), 0.5);
  box-shadow: 0 0.35rem 1rem rgba(0, 0, 0, 0.08);
}
.next-card > i {
  flex: none;
  width: 34px;
  height: 34px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 0.55rem;
  background: rgba(var(--bs-primary-rgb), 0.1);
  color: var(--bs-primary);
}
.next-card strong {
  display: block;
  font-size: 0.9rem;
}
.next-card small {
  display: block;
  color: var(--bs-secondary-color);
  font-size: 0.78rem;
  line-height: 1.5;
}

/* ---------- 弹窗 ---------- */
.modal-backdrop-custom {
  position: fixed;
  inset: 0;
  z-index: 1060;
  background: rgba(0, 0, 0, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}
.modal-panel {
  width: 100%;
  max-width: 620px;
  max-height: 85vh;
  display: flex;
  flex-direction: column;
  background: var(--bs-body-bg);
  border-radius: 0.85rem;
  overflow: hidden;
  box-shadow: 0 1rem 3rem rgba(0, 0, 0, 0.35);
  animation: modal-in 0.18s ease-out;
}
.modal-panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 1rem 1.25rem;
  background: var(--atz-navbar-bg);
  color: #fff;
}
.modal-panel-body {
  overflow-y: auto;
}
.modal-mirror {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.75rem 1.25rem;
  border-bottom: 1px solid var(--atz-surface-border);
}
.modal-mirror:last-child {
  border-bottom: none;
}
.modal-mirror:nth-child(odd) {
  background: var(--bs-tertiary-bg);
}
@keyframes modal-in {
  from {
    opacity: 0;
    transform: translateY(-10px) scale(0.98);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
.modalfade-enter-active,
.modalfade-leave-active {
  transition: opacity 0.18s ease;
}
.modalfade-enter-from,
.modalfade-leave-to {
  opacity: 0;
}
.min-w-0 {
  min-width: 0;
}
</style>
