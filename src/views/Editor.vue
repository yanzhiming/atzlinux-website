<script setup>
/**
 * 站点 Markdown 编辑器页面（/editor）。
 *
 * 页面结构：开始页（新建 / 打开）→ 两步引导模态框 → 写正文 + 实时预览 → 输出模态框。
 * 交互逻辑在 src/utils/editor.js（bootEditor），这里只负责视图与样式；
 * 逻辑按 id 取元素，所以模板里的 id 与那份文件里的引用要对应。
 *
 * 注意：这个页面不进主导航、不进 sitemap，robots.txt 里也 Disallow 了；
 * 它只是纯前端工具，写不了服务器上的文件。
 */
import { onMounted } from 'vue';
import { setPageMeta } from '../utils/seo.js';
import { bootEditor } from '../utils/editor.js';

setPageMeta({
  title: 'Markdown 编辑器',
  description: '站点内容维护工具：按引导新建或打开 content/ 下的 Markdown 文章。',
  path: '/editor',
  noindex: true, // 工具页：不进搜索引擎
});

onMounted(() => {
  // 组件是同步引入的，mount 时 DOM 已就绪，直接接线
  bootEditor();
});
</script>

<template>


    <input type="file" id="file-input" accept=".md,.markdown,text/markdown" hidden />

    <div class="container-fluid py-4">
      <!-- 页面工具条：原来在编辑器自己的顶栏上，现在站点导航栏负责导航，这里只留操作 -->
      <div class="ed-actions">
        <button type="button" class="btn btn-sm btn-outline-secondary" id="btn-guide">
          <i class="fa-regular fa-circle-question me-1"></i>怎么用
        </button>
        <button type="button" class="btn btn-sm btn-outline-secondary" id="btn-open-top">
          <i class="fa-regular fa-folder-open me-1"></i>打开
        </button>
        <button type="button" class="btn btn-sm btn-outline-secondary" id="btn-theme" title="切换预览明暗主题">
          <i class="fa-solid fa-circle-half-stroke"></i>
        </button>
      </div>

      <!-- ===== 开始页：新建文件 / 打开文件 ===== -->
      <section class="ed-start" id="start-screen">
        <div class="ed-start-card">
          <i class="fa-solid fa-file-pen ed-start-icon" aria-hidden="true"></i>
          <h1 class="ed-start-title">站点 Markdown 编辑器</h1>
          <p class="ed-start-desc">
            写 <code>content/</code> 下的文章与站点内容。右侧预览用的是站点自己的渲染管线，
            提示块、折叠区、代码块工具条都是线上真实效果。
          </p>

          <div class="ed-start-actions">
            <button type="button" class="ed-start-btn is-primary" id="btn-new">
              <i class="fa-solid fa-plus" aria-hidden="true"></i>
              <strong>新建文件</strong>
              <small>三步引导：① 内容类型与存放位置 → ② 头部信息 → ③ 写正文并输出</small>
            </button>
            <button type="button" class="ed-start-btn" id="btn-open">
              <i class="fa-regular fa-folder-open" aria-hidden="true"></i>
              <strong>打开文件</strong>
              <small>读入一个已有的 <code>.md</code>，自动识别类型并回填头部信息</small>
            </button>
          </div>

          <div class="ed-start-tip">不知道从哪下手？先点右上角「怎么用」看一眼说明</div>
        </div>
      </section>

      <!-- ===== 编辑区：新建走完引导、或打开文件后出现 ===== -->
      <div class="row g-3" id="editor-main" hidden>
        <div class="col-12 col-xl-6">
          <!-- 已选配置摘要，随时可以重新设置 -->
          <div class="ed-summary mb-3">
            <div class="ed-summary-main">
              <span class="ed-summary-kind" id="sum-kind">普通页面</span>
              <code id="sum-path">content/docs/&lt;slug&gt;.md</code>
            </div>
            <button type="button" class="btn btn-sm btn-outline-secondary flex-none" id="btn-resetup">
              <i class="fa-solid fa-sliders me-1"></i>重新设置
            </button>
          </div>

          <section class="card">
            <div class="card-body">
              <h2 class="ed-h">3. 正文</h2>
              <div class="ed-toolbar" id="toolbar"></div>
              <textarea
                class="form-control ed-body"
                id="body"
                rows="20"
                spellcheck="false"
                placeholder="正文从二级标题开始（页面标题由 title 自动渲染，正文不要再写一遍大标题）"
              ></textarea>
              <div class="d-flex align-items-center gap-2 mt-2">
                <span class="ed-count text-secondary small" id="count"></span>
                <button type="button" class="btn btn-sm btn-primary ms-auto" id="btn-output">
                  <i class="fa-solid fa-arrow-right-from-bracket me-1"></i>输出…
                </button>
              </div>
            </div>
          </section>
        </div>

        <!-- 右：预览独立成一块，共用视口高度，内容超出时自己出滚动条 -->
        <div class="col-12 col-xl-6">
          <div class="ed-side">
            <section class="card ed-side-main">
              <div class="card-body">
                <h2 class="ed-h">
                  预览
                  <span class="text-secondary small fw-normal ms-2">与线上渲染一致</span>
                </h2>
                <div class="ed-preview-wrap">
                  <article class="markdown-body" id="preview"></article>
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
                    <input type="url" class="form-control" id="img-url" placeholder="https://cdn.example.com/pics/a.png" />
                    <button class="btn btn-outline-secondary" type="button" id="btn-img">算路径</button>
                  </div>
                  <div class="ed-img-out d-none" id="img-out">
                    <div class="ed-path-row">
                      <span class="ed-path-label">存放位置</span>
                      <code id="img-file"></code>
                      <button type="button" class="ed-copy" data-copy="img-file" title="复制">
                        <i class="fa-regular fa-copy"></i>
                      </button>
                    </div>
                    <div class="ed-path-row">
                      <span class="ed-path-label">正文引用</span>
                      <code id="img-ref"></code>
                      <button type="button" class="ed-copy" data-copy="img-ref" title="复制">
                        <i class="fa-regular fa-copy"></i>
                      </button>
                    </div>
                    <div class="ed-path-row">
                      <span class="ed-path-label">下载命令</span>
                      <code id="img-cmd"></code>
                      <button type="button" class="ed-copy" data-copy="img-cmd" title="复制">
                        <i class="fa-regular fa-copy"></i>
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
                  <div class="ed-cheats" id="cheats"></div>
                </div>
              </details>
            </section>
          </div>
        </div>
      </div>
    </div>

    <!-- ===== 引导第 1 步：内容类型与存放位置 ===== -->
    <div class="ed-modal" id="kind-modal" hidden>
      <div class="ed-modal-backdrop" data-modal-close></div>
      <div class="ed-modal-panel" role="dialog" aria-modal="true" aria-labelledby="kind-title" tabindex="-1">
        <header class="ed-modal-head">
          <strong id="kind-title"><span class="ed-step">1</span>内容类型与存放位置</strong>
          <button type="button" class="btn-close" aria-label="关闭" data-modal-close></button>
        </header>
        <div class="ed-modal-body">
          <div class="row g-2 align-items-end">
            <div class="col-sm-6">
              <label class="form-label" for="kind">内容类型</label>
              <select class="form-select" id="kind"></select>
            </div>
            <div class="col-sm-6" id="slug-wrap">
              <label class="form-label" for="slug">
                文件名（slug）
                <span class="ed-help" title="文件名就是 URL 末段：content/faq/no-wifi.md → /faq/no-wifi。只能用英文小写字母、数字和连字符。">
                  <i class="fa-regular fa-circle-question"></i>
                </span>
              </label>
              <input type="text" class="form-control" id="slug" placeholder="例如 makeusb" autocomplete="off" />
            </div>
            <div class="col-sm-6 d-none" id="date-wrap">
              <label class="form-label" for="date">
                发布日期
                <span class="ed-help" title="新闻文件名必须是 8 位日期：content/news/2026/20260822.md">
                  <i class="fa-regular fa-circle-question"></i>
                </span>
              </label>
              <input type="date" class="form-control" id="date" />
            </div>
          </div>

          <div class="ed-path mt-3" id="path-box">
            <div class="ed-path-row">
              <span class="ed-path-label">存放目录</span>
              <code id="out-dir">content/docs/</code>
              <button type="button" class="ed-copy" data-copy="out-dir" title="复制目录">
                <i class="fa-regular fa-copy"></i>
              </button>
            </div>
            <div class="ed-path-row">
              <span class="ed-path-label">完整路径</span>
              <code id="out-path">content/docs/&lt;slug&gt;.md</code>
              <button type="button" class="ed-copy" data-copy="out-path" title="复制路径">
                <i class="fa-regular fa-copy"></i>
              </button>
            </div>
            <div class="ed-path-row">
              <span class="ed-path-label">访问地址</span>
              <code id="out-route">/&lt;slug&gt;</code>
              <button type="button" class="ed-copy" data-copy="out-route" title="复制地址">
                <i class="fa-regular fa-copy"></i>
              </button>
            </div>
            <div class="ed-path-hint" id="out-hint"></div>
          </div>
        </div>
        <footer class="ed-modal-foot">
          <span class="text-secondary small me-auto">决定文件放哪个目录、需要哪些头部字段</span>
          <button type="button" class="btn btn-sm btn-primary" id="kind-next">
            下一步：头部信息<i class="fa-solid fa-arrow-right ms-1"></i>
          </button>
        </footer>
      </div>
    </div>

    <!-- ===== 引导第 2 步：头部信息 ===== -->
    <div class="ed-modal" id="meta-modal" hidden>
      <div class="ed-modal-backdrop" data-modal-close></div>
      <div class="ed-modal-panel" role="dialog" aria-modal="true" aria-labelledby="meta-title" tabindex="-1">
        <header class="ed-modal-head">
          <strong id="meta-title"><span class="ed-step">2</span>头部信息（frontmatter）</strong>
          <button type="button" class="btn-close" aria-label="关闭" data-modal-close></button>
        </header>
        <div class="ed-modal-body">
          <div id="fields"></div>
        </div>
        <footer class="ed-modal-foot">
          <button type="button" class="btn btn-sm btn-outline-secondary me-auto" id="meta-prev">
            <i class="fa-solid fa-arrow-left me-1"></i>上一步
          </button>
          <button type="button" class="btn btn-sm btn-outline-secondary" id="btn-fields">
            <i class="fa-regular fa-rectangle-list me-1"></i>全部字段说明
          </button>
          <button type="button" class="btn btn-sm btn-primary" id="meta-done">
            开始写正文<i class="fa-solid fa-arrow-right ms-1"></i>
          </button>
        </footer>
      </div>
    </div>

    <!-- ===== 输出：正文编辑区最下方的「输出…」按钮打开 ===== -->
    <div class="ed-modal" id="output-modal" hidden>
      <div class="ed-modal-backdrop" data-modal-close></div>
      <div class="ed-modal-panel" role="dialog" aria-modal="true" aria-labelledby="output-title" tabindex="-1">
        <header class="ed-modal-head">
          <strong id="output-title"><i class="fa-solid fa-file-export me-2"></i>输出文件</strong>
          <span class="badge text-bg-light ms-2" id="out-name">文件.md</span>
          <button type="button" class="btn-close ms-auto" aria-label="关闭" data-modal-close></button>
        </header>
        <div class="ed-modal-body">
          <div class="ed-path mb-3">
            <div class="ed-path-row">
              <span class="ed-path-label">保存到</span>
              <code id="out-path2"></code>
              <button type="button" class="ed-copy" data-copy="out-path2" title="复制路径">
                <i class="fa-regular fa-copy"></i>
              </button>
            </div>
          </div>
          <pre class="ed-output"><code id="output"></code></pre>
        </div>
        <footer class="ed-modal-foot flex-wrap">
          <button type="button" class="btn btn-sm btn-primary" id="btn-saveas">
            <i class="fa-solid fa-floppy-disk me-1"></i>另存为…
          </button>
          <button type="button" class="btn btn-sm btn-outline-primary" id="btn-download">
            <i class="fa-solid fa-download me-1"></i>下载 .md
          </button>
          <button type="button" class="btn btn-sm btn-outline-secondary" id="btn-copy-all">
            <i class="fa-regular fa-copy me-1"></i>复制全文
          </button>
          <button type="button" class="btn btn-sm btn-outline-secondary" id="btn-copy-body">
            <i class="fa-regular fa-copy me-1"></i>只复制正文
          </button>
          <button type="button" class="btn btn-sm btn-outline-secondary" id="btn-copy-cmd">
            <i class="fa-solid fa-terminal me-1"></i>复制后续命令
          </button>
          <button type="button" class="btn btn-sm btn-outline-secondary ms-auto" data-modal-close>关闭</button>
        </footer>
      </div>
    </div>

    <!-- ===== 引导提示 ===== -->
    <div class="ed-modal" id="guide-modal" hidden>
      <div class="ed-modal-backdrop" data-modal-close></div>
      <div class="ed-modal-panel" role="dialog" aria-modal="true" aria-labelledby="guide-title" tabindex="-1">
        <header class="ed-modal-head">
          <strong id="guide-title"><i class="fa-solid fa-compass me-2"></i>怎么用这个编辑器</strong>
          <button type="button" class="btn-close" aria-label="关闭" data-modal-close></button>
        </header>
        <div class="ed-modal-body">
          <ol class="ed-guide-steps">
            <li>
              <strong>新建文件</strong> —— 从开始页点「新建文件」，依次弹两步：
              <strong>① 内容类型与存放位置</strong>（决定文件放哪个目录、需要哪些头部字段）、
              <strong>② 头部信息</strong>。两步都实时算出将要保存到的完整路径与访问地址。
            </li>
            <li>
              <strong>写正文</strong> —— 上方工具栏可以插入代码块、提示块、折叠区、表格等站点支持的写法；
              右边就是站点里的实际渲染效果（用的是站点自己的渲染管线）。
            </li>
            <li>
              <strong>输出</strong> —— 正文下方的「输出…」按钮会弹出完整文件内容，
              可以复制、下载 <code>.md</code>，或「另存为」直接存进仓库对应目录（Chrome / Edge 可以选目录）。
            </li>
            <li>
              <strong>打开文件</strong> —— 开始页的「打开文件」读入一个已有的 <code>.md</code>，
              解析 frontmatter 回填表单，改完直接输出覆盖。编辑中也可以点顶部「重新设置」回到第 ① 步。
            </li>
          </ol>

          <h3 class="ed-modal-sub">几个约定</h3>
          <ul class="ed-guide-steps">
            <li>正文从<strong>二级标题</strong>开始；页面标题由 <code>title</code> 自动渲染，不要再写一遍大标题。</li>
            <li>
              命令行一律写成<strong>代码块</strong>（工具栏的「代码块」按钮），不要用 <code>&lt;kbd&gt;</code>，
              代码块会自动带语言标签和复制按钮。
            </li>
            <li>文件名只用<strong>英文小写字母、数字、连字符</strong>，它同时就是 URL 末段。</li>
            <li>
              图片一律自托管：用右下角「图片助手」算出 <code>public/images/&lt;host&gt;/&lt;路径&gt;</code>
              与正文引用路径。
            </li>
            <li>存好后跑一次 <code>npm run build</code> 看效果；要发布就点「复制后续命令」。</li>
          </ul>
        </div>
        <footer class="ed-modal-foot">
          <span class="text-secondary small me-auto">随时可点顶部「怎么用」重新打开</span>
          <button type="button" class="btn btn-sm btn-primary" data-modal-close>知道了</button>
        </footer>
      </div>
    </div>

    <!-- ===== 全部字段说明 ===== -->
    <div class="ed-modal" id="fields-modal" hidden>
      <div class="ed-modal-backdrop" data-modal-close></div>
      <div class="ed-modal-panel" role="dialog" aria-modal="true" aria-labelledby="fields-title" tabindex="-1">
        <header class="ed-modal-head">
          <strong id="fields-title"><i class="fa-regular fa-rectangle-list me-2"></i>frontmatter 字段一览</strong>
          <button type="button" class="btn-close" aria-label="关闭" data-modal-close></button>
        </header>
        <div class="ed-modal-body">
          <div id="fields-ref"></div>
        </div>
        <footer class="ed-modal-foot">
          <span class="text-secondary small me-auto">必填项没写，页面标题和描述会空着，也会影响搜索收录</span>
          <button type="button" class="btn btn-sm btn-primary" data-modal-close>知道了</button>
        </footer>
      </div>
    </div>

    <div class="ed-toast" id="toast" role="status" aria-live="polite"></div>
</template>

<style scoped>
/**
 * 编辑器界面样式。预览区域复用站点样式（global.css），这里只写编辑器自身的框架部分，
 * 颜色一律走站点的 CSS 变量，明暗主题切换时跟着变。
 */

/* ---------- 开始页：新建 / 打开 ---------- */
.ed-start {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 3rem 1rem 4rem;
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

/* ---------- 引导提示（模态框） ---------- */
.ed-modal[hidden] {
  display: none;
}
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

/* ---------- 卡片与标题 ---------- */
.ed-h {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.95rem;
  font-weight: 700;
  margin-bottom: 0.75rem;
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

/* ---------- 正文编辑器 ---------- */
.ed-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem;
  margin-bottom: 0.5rem;
}
.ed-body {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace;
  font-size: 0.85rem;
  line-height: 1.75;
  resize: vertical;
}
.ed-count {
  font-variant-numeric: tabular-nums;
}

/* ---------- 输出 ---------- */
.ed-output {
  max-height: 18rem;
  overflow: auto;
  margin: 0;
  background: var(--atz-code-block-bg);
  color: var(--atz-code-block-fg);
  border-radius: 0.5rem;
  padding: 0.75rem 0.9rem;
  font-size: 0.78rem;
  line-height: 1.7;
}
.ed-output code {
  color: inherit;
  background: transparent;
  padding: 0;
}

/* ---------- 右侧：预览独立成一块 ----------
   整列吸附在视口高度内：预览占满剩余空间并自己滚动（内容再长也只动它），
   下面两个辅助面板收成折叠条，展开时预览自动让出高度。 */
.ed-side {
  position: sticky;
  /* 站点导航栏是 fixed 的，吸附位置与高度都要避开它 */
  top: calc(var(--nav-h, 68px) + 1.25rem);
  height: calc(100vh - var(--nav-h, 68px) - 3.5rem);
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

/* ---------- 提示条 ---------- */
.ed-toast {
  position: fixed;
  left: 50%;
  bottom: 1.5rem;
  transform: translate(-50%, 1rem);
  z-index: 1080;
  padding: 0.45rem 1rem;
  border-radius: 999px;
  background: var(--bs-primary);
  color: #fff;
  font-size: 0.85rem;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.15s ease, transform 0.15s ease;
}
.ed-toast.show {
  opacity: 1;
  transform: translate(-50%, 0);
}
.ed-toast.is-error {
  background: #b02a37;
}

/* ---------- 窄屏 ---------- */
/* 窄屏：两列堆叠，取消吸附与固定高度，预览给一个上限 */
@media (max-width: 1199.98px) {
  .ed-side {
    position: static;
    height: auto;
  }
  .ed-preview-wrap {
    max-height: 34rem;
  }
}

/* ---------- 页面工具条 ---------- */
.ed-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  justify-content: flex-end;
  margin-bottom: 0.75rem;
}
</style>
