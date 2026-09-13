/**
 * 站点级常量：站名、SEO、外部链接、备案等。
 *
 * 导航与页脚「站内导航」**不在这里** —— 它们由内容文件派生，见 src/content/nav.js；
 * 新增页面只需在 content/ 下加 markdown 并写 navOrder。
 * 由 Vue 组件渲染的固定页面（首页/下载/…）在 data/routes.json 里维护。
 *
 * 浏览器端与 Node（SSG）端均可安全导入，不访问任何浏览器 API。
 */

export const SITE_NAME = '铜豌豆 Linux';
export const SITE_URL = 'https://www.atzlinux.com';
export const SITE_DESC =
  '铜豌豆 Linux 是基于 Debian 的中文 Linux 开源操作系统，集成 QQ、微信、WPS 等常用中文软件，开箱即用，支持 amd64 与 arm64 架构。';
export const SITE_KEYWORDS =
  '铜豌豆Linux,atzlinux,Debian中文版,中文Linux,国产操作系统,Linux下载,ISO下载,Debian衍生版,一键安装,WPS,微信,QQ,arm64,amd64,实时内核,RT内核';

/** 外部链接（页脚与正文复用） */
export const EXT_LINKS = {
  issues: 'https://gitee.com/atzlinux/debian-cn/issues',
  gitee: 'https://gitee.com/atzlinux',
  giteeOrg: 'https://gitee.com/organizations/atzlinux/projects',
  giteeEvents: 'https://gitee.com/organizations/atzlinux/events',
  giteeWww: 'https://gitee.com/atzlinux/www',
  packagesDebian: 'https://packages.debian.org/stable/',
  debian: 'https://www.debian.org',
  debianSecurity: 'https://www.debian.org/security/',
  debianTrademark: 'https://www.debian.org/trademark',
  cve: 'https://www.cve.org',
  icp: 'https://beian.miit.gov.cn/',
};

/** 页脚相关链接 */
export const FOOTER_RESOURCES = [
  { href: 'https://gitee.com/atzlinux', label: '码云项目主页', icon: 'fa-solid fa-code-branch', ext: true },
  { href: 'https://gitee.com/atzlinux/debian-cn/issues', label: '问题反馈', icon: 'fa-regular fa-comment-dots', ext: true },
  { href: 'https://apt.atzlinux.com/atzlinux', label: '软件源', icon: 'fa-solid fa-server', ext: true },
  { href: 'https://www.debian.org', label: 'Debian 官网', icon: 'fa-solid fa-globe', ext: true },
];

/** 备案信息 */
export const BEIAN = {
  icp: '粤ICP备19157078号-1',
  icpUrl: 'https://beian.miit.gov.cn/',
  police: '44030502004897',
  policeUrl: 'http://www.beian.gov.cn/portal/registerSystemInfo?recordcode=44030502004897',
};

/** 版权协议（deed.zh 是知识共享官方中文说明页） */
export const LICENSE = 'CC BY-NC-ND 4.0';
export const LICENSE_URL = 'https://creativecommons.org/licenses/by-nc-nd/4.0/deed.zh';
