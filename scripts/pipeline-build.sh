#!/usr/bin/env bash
# CNB 流水线构建脚本：安装依赖 → 构建 + SSG 预渲染 → 校验产物
#
# 与本仓库的 npm run build 保持一致，额外做两件事：
#   1. 删掉 SSR 中间产物 dist-ssr，避免它被一起推到 CDN
#   2. 校验产物，不合格直接退出（坏产物不上线）
set -euo pipefail

echo "== 1/5 安装依赖 =="
npm ci

echo
echo "== 2/5 构建 + SSG 预渲染 =="
# package.json 的 build：vite build → vite build --ssr（SSR 产物）→ node scripts/prerender.js
# prerender.js 会为每个规范路由与老站地址产出静态 HTML，并生成 sitemap.xml / robots.txt / 404.html
npm run build

echo
echo "== 3/5 复制 edgeone.json 到产物根目录 =="
# EdgeOne 的配置按「部署根目录」读取，而 deploy 上传的是 dist/，
# 所以必须把配置文件一并放进 dist，否则部署到 EdgeOne 后规则不生效。
cp edgeone.json dist/edgeone.json
node -e 'JSON.parse(require("fs").readFileSync("dist/edgeone.json","utf8"));console.log("edgeone.json 已就位且是合法 JSON")'

echo
echo "== 4/5 清理 SSR 中间产物 =="
rm -rf dist-ssr
echo "已删除 dist-ssr"

echo
echo "== 5/5 校验产物 =="
node -e '
const fs = require("fs");
const path = require("path");

/** 递归统计 dist 下的静态页面：<path>/index.html 与老站 <path>.htm 都算 */
function countPages(dir, acc) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      countPages(p, acc);
    } else if (e.name === "index.html") {
      acc.index++;
    } else if (/\.html?$/.test(e.name) && e.name !== "404.html") {
      acc.file++;
    }
  }
}

const REQUIRED = [
  "index.html", "sitemap.xml", "robots.txt", "404.html", "favicon.png", "logo.png", "edgeone.json",
];
const missing = REQUIRED.filter((f) => !fs.existsSync(path.join("dist", f)));
if (missing.length) {
  console.error("❌ 缺少产物文件：" + missing.join("、"));
  process.exit(1);
}
console.log("产物文件齐全：" + REQUIRED.join("、"));

const acc = { index: 0, file: 0 };
countPages("dist", acc);
const pages = acc.index + acc.file;
console.log(`预渲染页面数：${pages}（目录页 ${acc.index} + 老站 .htm ${acc.file}）`);
if (pages < 200) {
  console.error("❌ 预渲染页面数异常（预期 200 以上）");
  process.exit(1);
}

const sitemap = fs.readFileSync("dist/sitemap.xml", "utf8");
const locs = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
console.log("sitemap 条目数：" + locs.length);
if (locs.length < 100) {
  console.error("❌ sitemap 条目数异常（预期 100 以上）");
  process.exit(1);
}

// 抽查关键页面：必须含自身 canonical，且正文已经预渲染进 HTML（不是空壳）
const SAMPLES = ["/", "/download", "/software", "/yjaz", "/iso-install", "/first-run", "/faq", "/news"];
let ok = 0;
for (const p of SAMPLES) {
  const file = p === "/" ? "dist/index.html" : path.join("dist", p, "index.html");
  if (!fs.existsSync(file)) {
    console.error(`❌ 缺少页面 ${p}`);
    continue;
  }
  const html = fs.readFileSync(file, "utf8");
  const canonical = `https://www.atzlinux.com${p === "/" ? "/" : p}"`;
  const hasBody = html.includes("atz-navbar") && html.includes("atz-footer");
  if (html.includes(canonical) && hasBody) ok++;
  else console.error(`❌ ${p} 校验未通过（canonical 或页壳缺失）`);
}
console.log(`抽查关键页面：${ok}/${SAMPLES.length} 通过`);
if (ok < SAMPLES.length) {
  console.error("❌ 预渲染未生效");
  process.exit(1);
}

// 目录请求映射（伪静态）：edgeone.json 的 rewrites 必须覆盖产物里所有一级目录路由
const conf = JSON.parse(fs.readFileSync("dist/edgeone.json", "utf8"));
const mapped = new Set(
  conf.rewrites
    .filter((r) => r.source !== "/*/" && !r.source.includes("*"))
    .map((r) => r.source.replace(/^\//, "")),
);
const topDirs = fs
  .readdirSync("dist", { withFileTypes: true })
  .filter((e) => e.isDirectory() && !["assets", "images", "atzlinux", "doc", "mirror"].includes(e.name))
  .filter((e) => fs.existsSync(path.join("dist", e.name, "index.html")))
  .map((e) => e.name);
const unmapped = topDirs.filter((d) => !mapped.has(d));
console.log(`一级目录路由：${topDirs.length} 个，rewrites 已映射 ${topDirs.length - unmapped.length} 个`);
if (unmapped.length) {
  console.error("❌ 以下一级路由没有目录映射规则：" + unmapped.join("、"));
  process.exit(1);
}

console.log("\n✅ 产物校验全部通过");
'

echo
echo "构建完成，产物位于 dist/"
du -sh dist
