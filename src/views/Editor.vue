<script setup>
/**
 * 站点 Markdown 编辑器页面（/editor）。
 *
 * 页面结构：开始页（新建 / 打开）→ 两步引导模态框 → 写正文 + 实时预览 → 输出模态框。
 * 状态与行为全部来自 useEditor()（src/utils/editor.js），这里只负责渲染：
 * 没有按 id 取元素，也没有手工绑 DOM 事件。
 *
 * 注意：这个页面不进主导航、不进 sitemap，robots 也是 noindex；它只是纯前端工具，
 * 写不了服务器上的文件。
 */
import { ref, watch, nextTick, onMounted, onBeforeUnmount } from 'vue';
import { setPageMeta } from '../utils/seo.js';
import { useEditor } from '../utils/editor.js';

setPageMeta({
  title: 'Markdown 编辑器',
  description: '站点内容维护工具：按引导新建或打开 content/ 下的 Markdown 文章。',
  path: '/editor',
  noindex: true, // 工具页：不进搜索引擎
});

const {
  KINDS,
  FA_ICONS,
  SNIPPETS,
  CHEATS,
  kind,
  values,
  body,
  started,
  meta,
  dir,
  route,
  fullPath,
  fieldList,
  optionalList,
  fullText,
  previewHtml,
  charCount,
  slugInvalid,
  fieldRef,
  categoryOptions,
  toastMsg,
  toastError,
  copiedKey,
  imgUrl,
  imageInfo,
  openMode,
  sideOpen,
  sideWidth,
  startResize,
  siteQuery,
  siteRows,
  siteSearching,
  isExpanded,
  toggleDir,
  siteFileCount,
  pasteText,
  fetchUrl,
  fetchBusy,
  fetchError,
  isOpen,
  openModal,
  closeModal,
  startNew,
  kindNext,
  metaPrev,
  metaDone,
  reopenSetup,
  onKindChange,
  openOpenDialog,
  loadFromSite,
  loadFile,
  loadPasted,
  loadFromUrl,
  insertSnippet,
  copy,
  copyField,
  downloadFile,
  saveAs,
  calcImage,
  FOLLOW_UP_COMMAND,
} = useEditor();

/** 模态框打开顺序：最后一个是「最上层」，Esc 与焦点都按它来 */
const MODAL_ORDER = ['kind', 'meta', 'open', 'output', 'guide', 'fields'];

const fileInput = ref(null);
const bodyEl = ref(null);

/** 各模态框的面板元素，打开后把焦点移进去 */
const panels = {};
const setPanel = (id) => (el) => {
  panels[id] = el;
};

const triggerOpen = () => openOpenDialog();

function onFileChange(e) {
  loadFile(e.target.files?.[0]);
  e.target.value = '';
}

const insert = (s) => insertSnippet(s, bodyEl.value);

function onKeydown(e) {
  if (e.key !== 'Escape') return;
  // 只关最上面那层（步骤 2 里能再开「全部字段说明」）
  const open = MODAL_ORDER.filter(isOpen);
  if (open.length) closeModal(open[open.length - 1]);
}

onMounted(() => document.addEventListener('keydown', onKeydown));
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown));

// 新开一层时把焦点移进面板
watch(
  () => MODAL_ORDER.filter(isOpen).join(),
  async (now, before) => {
    if (now.length <= (before || '').length) return;
    const top = MODAL_ORDER.filter(isOpen).pop();
    if (!top) return;
    await nextTick();
    panels[top]?.focus();
  },
);
</script>

<template>
  <div class="ed-page">
    <input ref="fileInput" type="file" accept=".md,.markdown,text/markdown" hidden @change="onFileChange" />

    <!-- ===== 左侧：站内内容（悬浮抽屉，收起后不占编辑区空间） ===== -->
    <div class="ed-shell">
      <button v-if="!sideOpen" type="button" class="ed-side-tab" title="展开站内内容" @click="sideOpen = true">
        <i class="fa-solid fa-chevron-right" aria-hidden="true"></i>
        <span>站内内容</span>
      </button>
      <aside class="ed-siderail" :class="{ 'is-open': sideOpen }" :style="{ width: sideWidth + 'px' }">
        <div class="ed-siderail-head">
          <i class="fa-solid fa-book-open" aria-hidden="true"></i>
          <span>站内内容</span>
          <span class="ed-siderail-count">{{ siteFileCount }}</span>
          <button
            type="button"
            class="ed-siderail-toggle"
            title="收起站内内容"
            aria-label="收起站内内容"
            @click="sideOpen = false"
          >
            <i class="fa-solid fa-chevron-left" aria-hidden="true"></i>
          </button>
        </div>

        <input
          v-model="siteQuery"
          type="search"
          class="form-control form-control-sm ed-siderail-search"
          placeholder="搜索标题或路径"
        />

        <div class="ed-tree">
          <button
            v-for="row in siteRows"
            :key="row.path"
            type="button"
            class="ed-tree-row"
            :class="{ 'is-dir': row.dir }"
            :style="{ paddingLeft: 0.5 + row.depth * 0.9 + 'rem' }"
            @click="row.dir ? toggleDir(row.path) : loadFromSite(row.item)"
          >
            <i
              v-if="row.dir"
              class="fa-solid ed-tree-caret"
              :class="isExpanded(row.path) ? 'fa-caret-down' : 'fa-caret-right'"
              aria-hidden="true"
            ></i>
            <i
              class="ed-tree-icon"
              :class="row.dir ? 'fa-regular fa-folder' : 'fa-regular fa-file-lines'"
              aria-hidden="true"
            ></i>
            <span class="ed-tree-name">{{ row.dir ? row.label : row.item.title }}</span>
            <code :class="{ 'ed-tree-dirname': row.dir }">{{ row.dir ? row.name + '/' : row.name }}</code>
            <span v-if="row.dir" class="ed-tree-count">{{ row.count }}</span>
          </button>
          <div v-if="!siteRows.length" class="text-secondary small py-3 text-center">没有匹配的内容</div>
        </div>
        <!-- 拖这里调整侧边栏宽度（宽度会记住） -->
        <div
          class="ed-side-resizer"
          role="separator"
          aria-orientation="vertical"
          :aria-label="'调整站内内容宽度，当前 ' + sideWidth + ' 像素'"
          title="拖动调整宽度"
          @pointerdown="startResize"
        ></div>
      </aside>

      <!-- ===== 主区 ===== -->
      <div class="ed-main">
        <!-- 开始页：新建文件 / 打开文件 -->
        <section v-if="!started" class="ed-start">
      <div class="ed-start-card">
        <i class="fa-solid fa-file-pen ed-start-icon" aria-hidden="true"></i>
        <h1 class="ed-start-title">站点 Markdown 编辑器</h1>
        <p class="ed-start-desc">
          写 <code>content/</code> 下的文章与站点内容。右侧预览用的是站点自己的渲染管线，
          提示块、折叠区、代码块工具条都是线上真实效果。
        </p>

        <div class="ed-start-actions">
          <button type="button" class="ed-start-btn is-primary" @click="startNew">
            <i class="fa-solid fa-plus" aria-hidden="true"></i>
            <strong>新建文件</strong>
            <small>三步引导：① 内容类型与存放位置 → ② 头部信息 → ③ 写正文并输出</small>
          </button>
          <button type="button" class="ed-start-btn" @click="triggerOpen">
            <i class="fa-regular fa-folder-open" aria-hidden="true"></i>
            <strong>打开内容</strong>
            <small>直接粘贴 Markdown、从链接读取，或打开本地 <code>.md</code> 文件</small>
          </button>
        </div>

        <div class="ed-start-tip">
          不知道从哪下手？
          <button type="button" class="ed-link" @click="openModal('guide')">看看「怎么用」</button>
        </div>
      </div>
    </section>

    <!-- ===== 编辑区：整页固定高度，两列各自内部滚动 ===== -->
    <div v-else class="ed-layout">
      <div class="ed-col">
        <!-- 已选配置摘要，随时可以重新设置 -->
        <div class="ed-summary mb-3">
          <div class="ed-summary-main">
            <span class="ed-summary-kind">{{ meta.short }}</span>
            <code>{{ fullPath }}</code>
          </div>
          <button type="button" class="btn btn-sm btn-outline-secondary flex-none" @click="reopenSetup">
            <i class="fa-solid fa-sliders me-1"></i>重新设置
          </button>
        </div>

        <section class="card ed-col-main">
          <div class="card-body">
            <h2 class="ed-h">3. 正文</h2>
            <div class="ed-toolbar">
              <button
                v-for="(s, i) in SNIPPETS"
                :key="i"
                type="button"
                class="btn btn-sm btn-outline-secondary"
                :title="s.hint || s.label"
                @click="insert(s)"
              >
                <i :class="s.icon" aria-hidden="true"></i>
                <span class="d-none d-md-inline ms-1">{{ s.label }}</span>
              </button>
            </div>
            <textarea
              ref="bodyEl"
              v-model="body"
              class="form-control ed-body"
              spellcheck="false"
              placeholder="正文从二级标题开始（页面标题由 title 自动渲染，正文不要再写一遍大标题）"
            ></textarea>
            <div class="d-flex align-items-center gap-2 mt-2">
              <span class="ed-count text-secondary small">{{ charCount }}</span>
              <button type="button" class="btn btn-sm btn-primary ms-auto" @click="openModal('output')">
                <i class="fa-solid fa-arrow-right-from-bracket me-1"></i>输出…
              </button>
            </div>
          </div>
        </section>
      </div>

      <!-- 右：预览独立成一块，内容超出时自己出滚动条 -->
      <div class="ed-col">
        <div class="ed-side">
          <section class="card ed-side-main">
            <div class="card-body">
              <h2 class="ed-h">
                预览
                <span class="text-secondary small fw-normal">与线上渲染一致</span>
                <div class="ms-auto d-flex gap-2">
                  <button type="button" class="btn btn-sm btn-outline-secondary" @click="openModal('guide')">
                    <i class="fa-regular fa-circle-question me-1"></i>怎么用
                  </button>
                  <button type="button" class="btn btn-sm btn-outline-secondary" @click="triggerOpen">
                    <i class="fa-regular fa-folder-open me-1"></i>打开
                  </button>
                </div>
              </h2>
              <div class="ed-preview-wrap">
                <article class="markdown-body" v-html="previewHtml"></article>
              </div>
            </div>
          </section>

          <section class="card ed-side-aux">
            <details>
              <summary><i class="fa-regular fa-image me-2"></i>图片助手</summary>
              <div class="card-body pt-2">
                <p class="text-secondary small mb-2">
                  正文图片一律用本地路径。把外链粘进来，这里会算出本地路径，并给出下载命令 ——
                  下载到 <code>public/images/</code> 下的对应目录后，正文里引用 <code>/images/…</code> 即可。
                </p>
                <div class="input-group input-group-sm mb-2">
                  <span class="input-group-text">外链</span>
                  <input
                    v-model="imgUrl"
                    type="url"
                    class="form-control"
                    placeholder="https://cdn.example.com/pics/a.png"
                    @keydown.enter="calcImage"
                  />
                  <button class="btn btn-outline-secondary" type="button" @click="calcImage">算路径</button>
                </div>
                <div v-if="imageInfo">
                  <div
                    v-for="row in [
                      { k: 'img-file', label: '存放位置', v: imageInfo.file },
                      { k: 'img-ref', label: '正文引用', v: imageInfo.ref },
                      { k: 'img-cmd', label: '下载命令', v: imageInfo.cmd },
                    ]"
                    :key="row.k"
                    class="ed-path-row"
                  >
                    <span class="ed-path-label">{{ row.label }}</span>
                    <code>{{ row.v }}</code>
                    <button type="button" class="ed-copy" title="复制" @click="copyField(row.k, row.v)">
                      <i :class="copiedKey === row.k ? 'fa-solid fa-check text-success' : 'fa-regular fa-copy'"></i>
                    </button>
                  </div>
                </div>
              </div>
            </details>
          </section>

          <section class="card ed-side-aux">
            <details>
              <summary><i class="fa-solid fa-book me-2"></i>站点支持的写法</summary>
              <div class="card-body pt-2">
                <div v-for="([name, code], i) in CHEATS" :key="i" class="ed-cheat">
                  <span>{{ name }}</span>
                  <code>{{ code }}</code>
                  <button type="button" class="ed-copy" title="复制" @click="copy(code)">
                    <i class="fa-regular fa-copy"></i>
                  </button>
                </div>
              </div>
            </details>
          </section>
        </div>
      </div>
      </div>
    </div>
    </div>

    <!-- ===== 引导第 1 步：内容类型与存放位置 ===== -->
    <div v-if="isOpen('kind')" class="ed-modal">
      <div class="ed-modal-backdrop" @click="closeModal('kind')"></div>
      <div :ref="setPanel('kind')" class="ed-modal-panel" role="dialog" aria-modal="true" tabindex="-1">
        <header class="ed-modal-head">
          <strong><span class="ed-step">1</span>内容类型与存放位置</strong>
          <button type="button" class="btn-close" aria-label="关闭" @click="closeModal('kind')"></button>
        </header>
        <div class="ed-modal-body">
          <div class="row g-2 align-items-end">
            <div class="col-sm-6">
              <label class="form-label" for="ed-kind">内容类型</label>
              <select id="ed-kind" v-model="kind" class="form-select" @change="onKindChange">
                <option v-for="(v, k) in KINDS" :key="k" :value="k">{{ v.label }}</option>
              </select>
            </div>
            <div v-if="!meta.fixed && kind !== 'news'" class="col-sm-6">
              <label class="form-label" for="ed-slug">
                文件名（slug）
                <span
                  class="ed-help"
                  title="文件名就是 URL 末段：content/faq/no-wifi.md → /faq/no-wifi。只能用英文小写字母、数字和连字符。"
                >
                  <i class="fa-regular fa-circle-question"></i>
                </span>
              </label>
              <input id="ed-slug" v-model="values.slug" class="form-control" placeholder="例如 makeusb" autocomplete="off" />
            </div>
            <div v-if="kind === 'news'" class="col-sm-6">
              <label class="form-label" for="ed-date">
                发布日期
                <span class="ed-help" title="新闻文件名必须是 8 位日期：content/news/2026/20260822.md">
                  <i class="fa-regular fa-circle-question"></i>
                </span>
              </label>
              <input id="ed-date" v-model="values.date" type="date" class="form-control" />
            </div>
          </div>

          <div class="ed-path mt-3">
            <div
              v-for="row in [
                { k: 'dir', label: '存放目录', v: dir },
                { k: 'path', label: '完整路径', v: fullPath },
                { k: 'route', label: '访问地址', v: route },
              ]"
              :key="row.k"
              class="ed-path-row"
            >
              <span class="ed-path-label">{{ row.label }}</span>
              <code>{{ row.v }}</code>
              <button type="button" class="ed-copy" title="复制" @click="copyField(row.k, row.v)">
                <i :class="copiedKey === row.k ? 'fa-solid fa-check text-success' : 'fa-regular fa-copy'"></i>
              </button>
            </div>
            <div class="ed-path-hint"><i class="fa-regular fa-lightbulb me-1"></i>{{ meta.hint }}</div>
            <div v-if="slugInvalid" class="ed-warn">
              文件名建议只用小写字母、数字和连字符（例如 makeusb、no-wifi），中文和空格会让 URL 变得难用。
            </div>
          </div>
        </div>
        <footer class="ed-modal-foot">
          <span class="text-secondary small me-auto">决定文件放哪个目录、需要哪些头部字段</span>
          <button type="button" class="btn btn-sm btn-primary" @click="kindNext">
            下一步：头部信息<i class="fa-solid fa-arrow-right ms-1"></i>
          </button>
        </footer>
      </div>
    </div>

    <!-- ===== 引导第 2 步：头部信息 ===== -->
    <div v-if="isOpen('meta')" class="ed-modal">
      <div class="ed-modal-backdrop" @click="closeModal('meta')"></div>
      <div :ref="setPanel('meta')" class="ed-modal-panel" role="dialog" aria-modal="true" tabindex="-1">
        <header class="ed-modal-head">
          <strong><span class="ed-step">2</span>头部信息（frontmatter）</strong>
          <button type="button" class="btn-close" aria-label="关闭" @click="closeModal('meta')"></button>
        </header>
        <div class="ed-modal-body">
          <div v-for="f in fieldList" :key="f.name" class="mb-2">
            <label class="form-label mb-1">
              {{ f.label }}
              <span v-if="f.required" class="ed-req">必填</span>
              <span v-if="f.hint" class="ed-help" :title="f.hint"><i class="fa-regular fa-circle-question"></i></span>
            </label>

            <textarea
              v-if="f.type === 'textarea'"
              v-model="values[f.name]"
              class="form-control form-control-sm"
              rows="2"
            ></textarea>

            <select v-else-if="f.type === 'select'" v-model="values[f.name]" class="form-select form-select-sm">
              <option v-for="o in f.options" :key="o" :value="o">{{ o }}</option>
            </select>

            <template v-else-if="f.type === 'combo'">
              <input v-model="values[f.name]" class="form-control form-control-sm" :list="`cat-${f.name}`" />
              <datalist :id="`cat-${f.name}`">
                <option v-for="o in categoryOptions" :key="o" :value="o"></option>
              </datalist>
            </template>

            <div v-else-if="f.type === 'icon'" class="input-group input-group-sm">
              <span class="input-group-text"><i :class="values[f.name] || 'fa-solid fa-file'"></i></span>
              <input v-model="values[f.name]" class="form-control" :list="`icon-${f.name}`" />
              <datalist :id="`icon-${f.name}`">
                <option v-for="o in FA_ICONS" :key="o" :value="o"></option>
              </datalist>
            </div>

            <select v-else-if="f.type === 'bool'" v-model="values[f.name]" class="form-select form-select-sm">
              <option value="">默认（不写这个字段）</option>
              <option value="true">true</option>
              <option value="false">false</option>
            </select>

            <input
              v-else-if="f.type === 'number'"
              v-model="values[f.name]"
              type="number"
              class="form-control form-control-sm"
            />
            <input v-else v-model="values[f.name]" class="form-control form-control-sm" />

            <div v-if="f.hint" class="form-text">{{ f.hint }}</div>
          </div>

          <div v-if="extraLines.length" class="ed-extra">
            <i class="fa-solid fa-shield-halved me-1"></i>
            这篇还有 {{ extraLines.length }} 行本类型之外的头部字段（{{
              extraLines
                .map((l) => (l.match(/^([A-Za-z][\w-]*)\s*:/) || [, ''])[1])
                .filter(Boolean)
                .join('、')
            }}），会<strong>原样保留</strong>，不用管。
          </div>

          <details v-if="optionalList.length" class="ed-optional">
            <summary>可选字段（{{ optionalList.map((f) => f.label).join('、') }}）</summary>
            <div class="pt-2">
              <div v-for="f in optionalList" :key="f.name" class="mb-2">
                <label class="form-label mb-1">
                  {{ f.label }}
                  <span v-if="f.hint" class="ed-help" :title="f.hint">
                    <i class="fa-regular fa-circle-question"></i>
                  </span>
                </label>
                <select v-if="f.type === 'bool'" v-model="values[f.name]" class="form-select form-select-sm">
                  <option value="">默认（不写这个字段）</option>
                  <option value="true">true</option>
                  <option value="false">false</option>
                </select>
                <input
                  v-else
                  v-model="values[f.name]"
                  :type="f.type === 'number' ? 'number' : 'text'"
                  class="form-control form-control-sm"
                />
                <div v-if="f.hint" class="form-text">{{ f.hint }}</div>
              </div>
            </div>
          </details>
        </div>
        <footer class="ed-modal-foot">
          <button type="button" class="btn btn-sm btn-outline-secondary me-auto" @click="metaPrev">
            <i class="fa-solid fa-arrow-left me-1"></i>上一步
          </button>
          <button type="button" class="btn btn-sm btn-outline-secondary" @click="openModal('fields')">
            <i class="fa-regular fa-rectangle-list me-1"></i>全部字段说明
          </button>
          <button type="button" class="btn btn-sm btn-primary" @click="metaDone">
            开始写正文<i class="fa-solid fa-arrow-right ms-1"></i>
          </button>
        </footer>
      </div>
    </div>

    <!-- ===== 打开内容：粘贴 / 链接 / 本地文件 ===== -->
    <div v-if="isOpen('open')" class="ed-modal">
      <div class="ed-modal-backdrop" @click="closeModal('open')"></div>
      <div :ref="setPanel('open')" class="ed-modal-panel" role="dialog" aria-modal="true" tabindex="-1">
        <header class="ed-modal-head">
          <strong><i class="fa-regular fa-folder-open me-2"></i>打开内容</strong>
          <button type="button" class="btn-close" aria-label="关闭" @click="closeModal('open')"></button>
        </header>
        <div class="ed-modal-body">
          <div class="ed-tabs mb-3">
            <button type="button" :class="{ active: openMode === 'paste' }" @click="openMode = 'paste'">
              <i class="fa-regular fa-paste me-1"></i>粘贴内容
            </button>
            <button type="button" :class="{ active: openMode === 'url' }" @click="openMode = 'url'">
              <i class="fa-solid fa-link me-1"></i>从链接读取
            </button>
            <button type="button" :class="{ active: openMode === 'file' }" @click="openMode = 'file'">
              <i class="fa-regular fa-file-lines me-1"></i>本地文件
            </button>
          </div>

          <!-- 粘贴 -->
          <div v-if="openMode === 'paste'">
            <p class="form-text mb-2">
              把整段 Markdown 粘进来即可。带 <code>---</code> 头部信息会自动回填表单；
              不带就按你当前选的内容类型推断，文件名随后在「重新设置」里补。
            </p>
            <textarea
              v-model="pasteText"
              class="form-control ed-paste"
              rows="9"
              spellcheck="false"
              placeholder="---&#10;title: 标题&#10;description: 一句话描述&#10;group: 入门&#10;order: 50&#10;icon: fa-solid fa-file-lines&#10;---&#10;&#10;## 第一个小节&#10;&#10;正文…"
            ></textarea>
          </div>

          <!-- 链接 -->
          <div v-else-if="openMode === 'url'">
            <p class="form-text mb-2">
              读取 Markdown 原文地址。目标站点需要允许跨域访问（CORS）——
              例如 <code>raw.githubusercontent.com</code>、<code>cdn.jsdelivr.net</code> 这类是允许的；
              不允许的站点请改用「粘贴内容」。
            </p>
            <input
              v-model="fetchUrl"
              type="url"
              class="form-control"
              placeholder="https://…/xxx.md"
              @keydown.enter="loadFromUrl"
            />
            <div v-if="fetchError" class="ed-warn mt-2">{{ fetchError }}</div>
          </div>

          <!-- 本地文件 -->
          <div v-else>
            <p class="form-text mb-2">
              从本机选一个 <code>.md</code> 文件读进来，文件名会作为 slug，
              头部信息自动识别并回填。
            </p>
            <button type="button" class="btn btn-primary btn-sm" @click="fileInput?.click()">
              <i class="fa-regular fa-folder-open me-1"></i>选择本地文件…
            </button>
          </div>
        </div>
        <footer class="ed-modal-foot">
          <span class="text-secondary small me-auto">打开后仍可点「重新设置」改类型与路径</span>
          <button type="button" class="btn btn-sm btn-outline-secondary" @click="closeModal('open')">取消</button>
          <button v-if="openMode === 'paste'" type="button" class="btn btn-sm btn-primary" @click="loadPasted">
            读取内容
          </button>
          <button
            v-else-if="openMode === 'url'"
            type="button"
            class="btn btn-sm btn-primary"
            :disabled="fetchBusy"
            @click="loadFromUrl"
          >
            {{ fetchBusy ? '读取中…' : '读取链接' }}
          </button>
        </footer>
      </div>
    </div>

    <!-- ===== 输出 ===== -->
    <div v-if="isOpen('output')" class="ed-modal">
      <div class="ed-modal-backdrop" @click="closeModal('output')"></div>
      <div :ref="setPanel('output')" class="ed-modal-panel" role="dialog" aria-modal="true" tabindex="-1">
        <header class="ed-modal-head">
          <strong><i class="fa-solid fa-file-export me-2"></i>输出文件</strong>
          <span class="badge text-bg-light ms-2">{{ fullPath.split('/').pop() }}</span>
          <button type="button" class="btn-close ms-auto" aria-label="关闭" @click="closeModal('output')"></button>
        </header>
        <div class="ed-modal-body">
          <div class="ed-path mb-3">
            <div class="ed-path-row">
              <span class="ed-path-label">保存到</span>
              <code>{{ fullPath }}</code>
              <button type="button" class="ed-copy" title="复制路径" @click="copyField('out', fullPath)">
                <i :class="copiedKey === 'out' ? 'fa-solid fa-check text-success' : 'fa-regular fa-copy'"></i>
              </button>
            </div>
          </div>
          <pre class="ed-output"><code>{{ fullText }}</code></pre>
        </div>
        <footer class="ed-modal-foot flex-wrap">
          <button type="button" class="btn btn-sm btn-primary" @click="saveAs">
            <i class="fa-solid fa-floppy-disk me-1"></i>另存为…
          </button>
          <button type="button" class="btn btn-sm btn-outline-primary" @click="downloadFile">
            <i class="fa-solid fa-download me-1"></i>下载 .md
          </button>
          <button type="button" class="btn btn-sm btn-outline-secondary" @click="copy(fullText, '已复制完整文件')">
            <i class="fa-regular fa-copy me-1"></i>复制全文
          </button>
          <button type="button" class="btn btn-sm btn-outline-secondary" @click="copy(body, '已复制正文')">
            <i class="fa-regular fa-copy me-1"></i>只复制正文
          </button>
          <button
            type="button"
            class="btn btn-sm btn-outline-secondary"
            @click="copy(FOLLOW_UP_COMMAND, '已复制后续命令')"
          >
            <i class="fa-solid fa-terminal me-1"></i>复制后续命令
          </button>
          <button type="button" class="btn btn-sm btn-outline-secondary ms-auto" @click="closeModal('output')">关闭</button>
        </footer>
      </div>
    </div>

    <!-- ===== 引导提示 ===== -->
    <div v-if="isOpen('guide')" class="ed-modal">
      <div class="ed-modal-backdrop" @click="closeModal('guide')"></div>
      <div :ref="setPanel('guide')" class="ed-modal-panel" role="dialog" aria-modal="true" tabindex="-1">
        <header class="ed-modal-head">
          <strong><i class="fa-solid fa-compass me-2"></i>怎么用这个编辑器</strong>
          <button type="button" class="btn-close" aria-label="关闭" @click="closeModal('guide')"></button>
        </header>
        <div class="ed-modal-body">
          <h3 class="ed-modal-sub">三步写完一篇</h3>
          <ol class="ed-guide-steps">
            <li>
              <strong>新建文件</strong> —— 开始页点「新建文件」，依次弹两步：
              <strong>① 内容类型与存放位置</strong>（选类型、填文件名或日期，实时算出存放目录、
              完整路径与访问地址）、<strong>② 头部信息</strong>（按类型给出该填的字段，
              每项下面都有一行说明）。走完点「开始写正文」。中途想改类型或路径，
              点编辑区顶部的「重新设置」回到第 ① 步。
            </li>
            <li>
              <strong>改一篇现成的</strong> —— 左侧「站内内容」抽屉按 <code>content/</code> 的目录
              列出全部内容（默认全部展开，可按标题或路径搜索），点文件即载入：
              头部回填、正文进编辑区，改完用「输出…」覆盖原文件。
              抽屉浮在编辑区上方不占地方，可收起，也能拖右边缘调宽。
            </li>
            <li>
              <strong>写正文</strong> —— 上方工具栏可以插入代码块、提示块、折叠区、表格等站点支持的写法；
              右边就是站点里的实际渲染效果（用的是站点自己的渲染管线）。
            </li>
            <li>
              <strong>输出</strong> —— 正文下方的「输出…」按钮弹出完整文件内容，
              可以复制全文 / 只复制正文、下载 <code>.md</code>，或「另存为」直接存进仓库对应目录
              （Chrome / Edge 可以选目录）。存好后点「复制后续命令」，里面有构建、同步、推送的命令。
            </li>
          </ol>

          <h3 class="ed-modal-sub">还能从这三种来源打开</h3>
          <ul class="ed-guide-steps">
            <li><strong>粘贴内容</strong> —— 整段 Markdown 直接贴进来，适合从网页、聊天记录里复制。</li>
            <li>
              <strong>从链接读取</strong> —— 读 Markdown 原文地址；需要对方允许跨域
              （<code>raw.githubusercontent.com</code>、<code>cdn.jsdelivr.net</code> 这类可以），
              被挡住时会提示改用粘贴。
            </li>
            <li><strong>本地文件</strong> —— 从本机选一个 <code>.md</code>。</li>
          </ul>
          <p class="form-text">
            三种都会解析 frontmatter 回填表单、按 <code>group</code> / <code>category</code> /
            <code>date</code> 自动判定内容类型；本地文件与链接还会拿文件名（或 URL 末段）当文件名，
            粘贴方式没有文件名，会提醒你补。
          </p>

          <h3 class="ed-modal-sub">几个约定</h3>
          <ul class="ed-guide-steps">
            <li>正文从<strong>二级标题</strong>开始；页面标题由 <code>title</code> 自动渲染，不要再写一遍大标题。</li>
            <li>
              命令行一律写成<strong>代码块</strong>（工具栏的「代码块」按钮），不要用 <code>&lt;kbd&gt;</code>，
              代码块会自动带语言标签和复制按钮。
            </li>
            <li>文件名只用<strong>英文小写字母、数字、连字符</strong>，它同时就是 URL 末段。</li>
            <li>
              图片一律自托管：用「图片助手」算出 <code>public/images/&lt;host&gt;/&lt;路径&gt;</code>
              与正文引用路径。
            </li>
            <li>
              载入站内内容再输出<strong>不会丢字段</strong>：<code>_section.md</code>、
              一键安装那两个带 <code>architectures</code> 等自定义字段的数据文件原样保留。
            </li>
          </ul>
        </div>
        <footer class="ed-modal-foot">
          <span class="text-secondary small me-auto">随时可点预览标题右边的「怎么用」重新打开</span>
          <button type="button" class="btn btn-sm btn-primary" @click="closeModal('guide')">知道了</button>
        </footer>
      </div>
    </div>

    <!-- ===== 全部字段说明 ===== -->
    <div v-if="isOpen('fields')" class="ed-modal">
      <div class="ed-modal-backdrop" @click="closeModal('fields')"></div>
      <div :ref="setPanel('fields')" class="ed-modal-panel" role="dialog" aria-modal="true" tabindex="-1">
        <header class="ed-modal-head">
          <strong><i class="fa-regular fa-rectangle-list me-2"></i>frontmatter 字段一览</strong>
          <button type="button" class="btn-close" aria-label="关闭" @click="closeModal('fields')"></button>
        </header>
        <div class="ed-modal-body">
          <table class="table table-sm ed-ref-table mb-0">
            <thead>
              <tr>
                <th>字段</th>
                <th>必填</th>
                <th>作用</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in fieldRef" :key="r.name">
                <td><code>{{ r.name }}</code></td>
                <td>{{ r.required ? '✅' : '' }}</td>
                <td>{{ r.hint }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <footer class="ed-modal-foot">
          <span class="text-secondary small me-auto">必填项没写，页面标题和描述会空着，也会影响搜索收录</span>
          <button type="button" class="btn btn-sm btn-primary" @click="closeModal('fields')">知道了</button>
        </footer>
      </div>
    </div>

    <div v-if="toastMsg" class="ed-toast" :class="{ 'is-error': toastError }" role="status" aria-live="polite">
      {{ toastMsg }}
    </div>
  </div>
</template>

<style scoped>
/* ---------- 页面骨架 ----------
   工具页整页占满「视口高度 - 导航栏」，页面本身不滚动：
   左列（表单 + 正文）与右列（预览）各自在内部滚动，避免出现整页滚动条。 */
.ed-page {
  height: calc(100vh - var(--nav-h, 68px));
  padding: 1.25rem 1.5rem;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.ed-layout {
  flex: 1 1 auto;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 1rem;
}
.ed-col {
  display: flex;
  flex-direction: column;
  min-height: 0;
}
/* 左列里正文卡片吃掉剩余高度，textarea 跟着伸缩 */
.ed-col-main {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.ed-col-main > .card-body {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.ed-col-main .ed-h,
.ed-col-main .ed-toolbar {
  flex: none;
}

/* ---------- 开始页：新建 / 打开 ---------- */
.ed-start {
  flex: 1 1 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}
.ed-start-card {
  width: min(720px, 100%);
  text-align: center;
}
.ed-start-icon {
  font-size: 2.6rem;
  color: var(--bs-primary);
  margin-bottom: 0.6rem;
}
.ed-start-title {
  font-size: 1.5rem;
  font-weight: 800;
  margin-bottom: 0.5rem;
}
.ed-start-desc {
  color: var(--bs-secondary-color);
  line-height: 1.9;
  margin-bottom: 1.75rem;
}
.ed-start-actions {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 1rem;
}
.ed-start-btn {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  padding: 1.1rem 1.25rem;
  border: 1px solid var(--atz-surface-border);
  border-radius: 0.75rem;
  background: var(--atz-surface);
  color: var(--bs-body-color);
  text-align: left;
  transition: border-color 0.15s ease, box-shadow 0.15s ease, transform 0.15s ease;
}
.ed-start-btn > i {
  font-size: 1.4rem;
  color: var(--bs-primary);
}
.ed-start-btn strong {
  font-size: 1rem;
}
.ed-start-btn small {
  color: var(--bs-secondary-color);
  line-height: 1.65;
}
.ed-start-btn:hover {
  border-color: rgba(var(--bs-primary-rgb), 0.5);
  box-shadow: 0 0.5rem 1.4rem rgba(var(--bs-primary-rgb), 0.12);
  transform: translateY(-2px);
}
.ed-start-btn.is-primary {
  border-color: rgba(var(--bs-primary-rgb), 0.45);
  background: rgba(var(--bs-primary-rgb), 0.05);
}
.ed-start-tip {
  margin-top: 1.5rem;
  font-size: 0.82rem;
  color: var(--bs-secondary-color);
}
.ed-link {
  border: 0;
  padding: 0;
  background: transparent;
  color: var(--bs-primary);
  text-decoration: underline;
  text-underline-offset: 2px;
}

/* ---------- 模态框标题里的步骤序号 ---------- */
.ed-step {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.45rem;
  height: 1.45rem;
  margin-right: 0.5rem;
  border-radius: 50%;
  background: var(--bs-primary);
  color: #fff;
  font-size: 0.8rem;
  font-weight: 700;
}

/* ---------- 编辑区顶部的配置摘要 ---------- */
.ed-summary {
  flex: none;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.55rem 0.75rem;
  border: 1px solid var(--atz-surface-border);
  background: var(--bs-tertiary-bg);
  border-radius: 0.55rem;
}
.ed-summary-main {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
  flex: 1 1 auto;
}
.ed-summary-kind {
  flex: none;
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--bs-primary);
  background: rgba(var(--bs-primary-rgb), 0.1);
  border-radius: 999px;
  padding: 0.1rem 0.55rem;
}
.ed-summary code {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.8rem;
}

/* ---------- 路径面板 ---------- */
.ed-path {
  border: 1px solid var(--atz-surface-border);
  background: var(--bs-tertiary-bg);
  border-radius: 0.55rem;
  padding: 0.6rem 0.75rem;
}
.ed-path-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.15rem 0;
  min-width: 0;
}
.ed-path-label {
  flex: none;
  width: 4.5rem;
  font-size: 0.78rem;
  color: var(--bs-secondary-color);
}
.ed-path-row code {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.8rem;
}
.ed-copy {
  flex: none;
  border: 0;
  background: transparent;
  color: var(--bs-secondary-color);
  padding: 0 0.2rem;
  line-height: 1;
  opacity: 0.6;
}
.ed-copy:hover {
  color: var(--bs-primary);
  opacity: 1;
}
.ed-path-hint {
  margin-top: 0.4rem;
  padding-top: 0.4rem;
  border-top: 1px dashed var(--atz-surface-border);
  font-size: 0.8rem;
  color: var(--bs-secondary-color);
  line-height: 1.6;
}
.ed-warn {
  margin-top: 0.4rem;
  font-size: 0.8rem;
  color: #c0392b;
}

/* ---------- 表单 ---------- */
.ed-help {
  color: var(--bs-secondary-color);
  cursor: help;
}
.ed-req {
  font-size: 0.68rem;
  color: var(--bs-primary);
  border: 1px solid currentColor;
  border-radius: 0.25rem;
  padding: 0 0.25rem;
}
.form-text {
  font-size: 0.78rem;
  line-height: 1.55;
}
.ed-optional {
  margin-top: 0.5rem;
  border-top: 1px dashed var(--atz-surface-border);
  padding-top: 0.5rem;
}
.ed-optional > summary {
  cursor: pointer;
  font-size: 0.85rem;
  color: var(--bs-secondary-color);
}
.ed-ref-table {
  font-size: 0.82rem;
}
.ed-ref-table td:first-child {
  white-space: nowrap;
}

/* ---------- 卡片标题 ---------- */
.ed-h {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.95rem;
  font-weight: 700;
  margin-bottom: 0.75rem;
}

/* ---------- 正文编辑器 ---------- */
.ed-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem;
  margin-bottom: 0.5rem;
}
.ed-body {
  flex: 1 1 auto;
  min-height: 7rem;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace;
  font-size: 0.85rem;
  line-height: 1.75;
  resize: none;
}
.ed-count {
  font-variant-numeric: tabular-nums;
}

/* ---------- 输出 ---------- */
.ed-output {
  max-height: 22rem;
  overflow: auto;
  margin: 0;
  background: var(--atz-code-block-bg);
  color: var(--atz-code-block-fg);
  border-radius: 0.5rem;
  padding: 0.75rem 0.9rem;
  font-size: 0.78rem;
  line-height: 1.7;
  white-space: pre-wrap;
  word-break: break-word;
}
.ed-output code {
  color: inherit;
  background: transparent;
  padding: 0;
}

/* ---------- 左侧：站内内容悬浮抽屉 ----------
   侧边栏脱离布局流，浮在编辑区上面：展开时覆盖左侧一部分，
   收起后完全移出画面，只在左边缘留一个把手，编辑区始终占满整宽。 */
.ed-shell {
  position: relative;
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
}
.ed-siderail {
  position: absolute;
  top: 0;
  left: 0;
  bottom: 0;
  z-index: 30;
  width: 20rem; /* 实际宽度由内联 style 控制（可拖拽），这里只是回退值 */
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
  border: 1px solid var(--atz-surface-border);
  border-radius: 0.55rem;
  background: var(--atz-surface);
  box-shadow: 0 0.75rem 2rem rgba(0, 0, 0, 0.18);
  /* 收起：移出画面并置为不可见。
     只写 translate 不够 —— 侧边栏是相对 .ed-shell 定位的，而 .ed-shell 左边
     还有页面内边距，负向平移后右边缘仍会停在视口内，露出一条。 */
  transform: translateX(calc(-100% - 1rem));
  visibility: hidden;
  transition: transform 0.18s ease, visibility 0s linear 0.18s;
}
.ed-siderail.is-open {
  transform: none;
  visibility: visible;
  transition: transform 0.18s ease, visibility 0s;
}
/* 右边缘的拖拽把手 */
.ed-side-resizer {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: 6px;
  cursor: col-resize;
  background: transparent;
  transition: background 0.15s ease;
}
.ed-side-resizer:hover,
.ed-side-resizer:active {
  background: rgba(var(--bs-primary-rgb), 0.45);
}
/* 拖拽时别把文字选起来 */
.ed-siderail:has(.ed-side-resizer:active) {
  user-select: none;
}

/* 收起时贴在窗口左边缘的把手。
   用 fixed 而不是 absolute：.ed-shell 左边还有页面内边距，
   绝对定位会跟着内边距一起缩进去，看着就没贴边。 */
.ed-side-tab {
  position: fixed;
  top: calc(var(--nav-h, 68px) + 0.75rem);
  left: 0;
  z-index: 30;
  display: flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.4rem 0.5rem 0.4rem 0.4rem;
  border: 1px solid var(--atz-surface-border);
  border-left: 0;
  border-radius: 0 0.5rem 0.5rem 0;
  background: var(--bs-tertiary-bg);
  color: var(--bs-secondary-color);
  font-size: 0.78rem;
  writing-mode: vertical-rl;
  line-height: 1;
}
.ed-side-tab:hover {
  color: var(--bs-primary);
  border-color: rgba(var(--bs-primary-rgb), 0.5);
}
.ed-siderail-head {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.4rem 0.55rem;
  background: var(--bs-tertiary-bg);
  border-bottom: 1px solid var(--atz-surface-border);
  font-size: 0.85rem;
  font-weight: 600;
}
.ed-siderail-count {
  font-size: 0.7rem;
  font-weight: 400;
  color: var(--bs-secondary-color);
  background: var(--atz-surface);
  border-radius: 999px;
  padding: 0 0.4rem;
}
.ed-siderail-toggle {
  margin-left: auto;
  border: 0;
  background: transparent;
  color: var(--bs-secondary-color);
  line-height: 1;
}
.ed-siderail-toggle:hover {
  color: var(--bs-primary);
}
.ed-siderail-search {
  flex: none;
  width: auto;
  margin: 0.5rem 0.55rem;
}
.ed-main {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

/* ---------- 右侧：预览独立成一块 ----------
   整列吃满可用高度：预览占满剩余空间并自己滚动（内容再长也只动它），
   下面两个辅助面板收成折叠条，展开时预览自动让出高度。 */
.ed-side {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.ed-side-main {
  flex: 1 1 auto;
  min-height: 0; /* 关键：允许子项收缩，否则内部滚动条不生效 */
}
.ed-side-main > .card-body {
  height: 100%;
  display: flex;
  flex-direction: column;
}
.ed-preview-wrap {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto; /* 预览自己出滚动条 */
  border: 1px solid var(--atz-surface-border);
  border-radius: 0.55rem;
  padding: 0.5rem 1rem;
  background: var(--atz-surface);
  overscroll-behavior: contain;
}
.ed-side-aux {
  flex: none;
}
.ed-side-aux > details > summary {
  cursor: pointer;
  padding: 0.55rem 0.9rem;
  font-size: 0.9rem;
  font-weight: 600;
  list-style: none;
  user-select: none;
}
.ed-side-aux > details > summary::-webkit-details-marker {
  display: none;
}
.ed-side-aux > details > summary::after {
  content: '\f078'; /* fa-chevron-down */
  font-family: 'Font Awesome 6 Free';
  font-weight: 900;
  float: right;
  font-size: 0.75rem;
  color: var(--bs-secondary-color);
  transition: transform 0.15s ease;
}
.ed-side-aux > details[open] > summary::after {
  transform: rotate(180deg);
}
.ed-side-aux > details[open] > summary {
  border-bottom: 1px solid var(--atz-surface-border);
}
.ed-preview-wrap .markdown-body > h1:first-child {
  display: none; /* 页面标题由 title 渲染，正文里的同名大标题不重复显示 */
}

/* ---------- 写法速查 ---------- */
.ed-cheat {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.3rem 0;
  border-top: 1px dashed var(--atz-surface-border);
  font-size: 0.82rem;
}
.ed-cheat:first-child {
  border-top: 0;
}
.ed-cheat > span {
  flex: none;
  width: 5rem;
  color: var(--bs-secondary-color);
}
.ed-cheat code {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* ---------- 「打开内容」的三种方式 ---------- */
.ed-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  border-bottom: 1px solid var(--atz-surface-border);
  padding-bottom: 0.6rem;
}
.ed-tabs button {
  border: 1px solid var(--atz-surface-border);
  background: var(--atz-surface);
  color: var(--bs-body-color);
  border-radius: 999px;
  padding: 0.3rem 0.85rem;
  font-size: 0.85rem;
}
.ed-tabs button:hover {
  border-color: rgba(var(--bs-primary-rgb), 0.5);
}
.ed-tabs button.active {
  background: var(--bs-primary);
  border-color: var(--bs-primary);
  color: #fff;
}
.ed-paste {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace;
  font-size: 0.82rem;
  line-height: 1.7;
}

/* ---------- 原样保留的额外字段提示 ---------- */
.ed-extra {
  margin-top: 0.5rem;
  padding: 0.5rem 0.7rem;
  border: 1px dashed rgba(var(--bs-primary-rgb), 0.45);
  border-radius: 0.5rem;
  background: rgba(var(--bs-primary-rgb), 0.05);
  font-size: 0.8rem;
  line-height: 1.6;
  color: var(--bs-secondary-color);
}
.ed-extra strong {
  color: var(--bs-body-color);
}

/* ---------- 「本站内容」文件树 ---------- */
.ed-tree {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  font-size: 0.85rem;
}
.ed-tree-row {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  width: 100%;
  padding: 0.28rem 0.7rem;
  border: 0;
  background: transparent;
  color: var(--bs-body-color);
  text-align: left;
  font-size: inherit;
}
.ed-tree-row:hover {
  background: rgba(var(--bs-primary-rgb), 0.08);
}
.ed-tree-caret {
  flex: none;
  width: 0.7rem;
  font-size: 0.7rem;
  color: var(--bs-secondary-color);
}
.ed-tree-icon {
  flex: none;
  color: var(--bs-primary);
  opacity: 0.85;
}
.ed-tree-name {
  flex: 0 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ed-tree-count {
  flex: none;
  font-size: 0.7rem;
  color: var(--bs-secondary-color);
  background: var(--bs-tertiary-bg);
  border-radius: 999px;
  padding: 0 0.4rem;
  margin-left: 0.2rem;
}
.ed-tree-row code {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.72rem;
  color: var(--bs-secondary-color);
  background: transparent;
  text-align: right;
}
/* 目录行：中文名 + 目录名并排，目录名紧跟在名字后面 */
.ed-tree-row.is-dir .ed-tree-dirname {
  flex: 0 1 auto;
  text-align: left;
  margin-left: 0.1rem;
}
.ed-tree-row.is-dir .ed-tree-count {
  margin-left: auto;
}
.ed-tree-row.is-dir .ed-tree-name {
  font-weight: 600;
}

/* ---------- 模态框 ---------- */
.ed-modal {
  position: fixed;
  inset: 0;
  z-index: 1090;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}
.ed-modal-backdrop {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.55);
}
.ed-modal-panel {
  position: relative;
  width: min(680px, 100%);
  max-height: calc(100vh - 2rem);
  display: flex;
  flex-direction: column;
  background: var(--atz-surface);
  color: var(--bs-body-color);
  border: 1px solid var(--atz-surface-border);
  border-radius: 0.75rem;
  overflow: hidden;
  box-shadow: 0 1rem 3rem rgba(0, 0, 0, 0.35);
}
.ed-modal-head {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
  background: var(--bs-tertiary-bg);
  border-bottom: 1px solid var(--atz-surface-border);
}
.ed-modal-head strong {
  flex: 1 1 auto;
  min-width: 0;
}
.ed-modal-body {
  padding: 1rem 1.15rem 0.5rem;
  overflow: auto;
}
.ed-modal-sub {
  font-size: 0.85rem;
  font-weight: 700;
  margin: 1.1rem 0 0.3rem;
  color: var(--bs-secondary-color);
}
.ed-modal-foot {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.65rem 1rem;
  background: var(--bs-tertiary-bg);
  border-top: 1px solid var(--atz-surface-border);
}
.ed-guide-steps {
  margin: 0;
  padding-left: 1.2rem;
  font-size: 0.875rem;
  line-height: 1.85;
}
.ed-guide-steps li {
  margin-bottom: 0.35rem;
}
.ed-guide-steps code {
  font-size: 0.85em;
}
.ed-guide-steps .fa-regular {
  color: var(--bs-secondary-color);
}

/* ---------- 提示条 ---------- */
.ed-toast {
  position: fixed;
  left: 50%;
  bottom: 1.5rem;
  transform: translate(-50%, 0);
  z-index: 1080;
  padding: 0.45rem 1rem;
  border-radius: 999px;
  background: var(--bs-primary);
  color: #fff;
  font-size: 0.85rem;
}
.ed-toast.is-error {
  background: #b02a37;
}

/* ---------- 窄屏：两列堆叠，改回自然高度 + 整页滚动 ---------- */
@media (max-width: 1199.98px) {
  .ed-page {
    height: auto;
    padding: 1rem;
    overflow: visible;
  }
  /* 窄屏：抽屉最宽不超过视口的 85% */
  .ed-siderail {
    max-width: 85vw;
  }
  .ed-layout {
    grid-template-columns: minmax(0, 1fr);
  }
  .ed-col-main > .card-body {
    flex: none;
  }
  .ed-body {
    flex: none;
    height: 22rem;
    resize: vertical;
  }
  .ed-side {
    flex: none;
  }
  .ed-preview-wrap {
    max-height: 34rem;
  }
}
</style>
