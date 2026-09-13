/**
 * 分类标签配色（软件列表用）。
 *
 * 目标：分类目前有 24 个，要求每个标签颜色都鲜艳、醒目，且彼此不能太相近。
 *
 * 做法：
 *  1. **色相拉开**：从 0° 开始，每次加 105° 取模。gcd(105, 360) = 15，
 *     所以会正好遍历 0/15/30/…/345 这一整圈且不重复；
 *     而列表里相邻的两个分类（分类名排序后挨着）色相相差 105°，绝不会撞色。
 *  2. **够鲜**：饱和度固定 78%、明度 48%，是纯正的高饱和色。
 *  3. **保证可读**：文字颜色在纯黑/纯白里取与背景对比度更高的一个，
 *     两者都不足 4.5:1 时再逐步压低明度，确保任何色相下都清楚。
 *
 * 新增/删除分类不需要改这里：色相只由分类在 sections 中的下标决定。
 */

const SAT = 78;
const START_LIGHTNESS = 48;
const MIN_CONTRAST = 4.5;
/** 黄→青这一段的颜色本身就很亮，配白字会糊，固定用深色字 */
const LIGHT_HUE_FROM = 60;
const LIGHT_HUE_TO = 180;

/** hsl -> rgb（h: 0-360, s/l: 0-100） */
function hslToRgb(h, s, l) {
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const f = (n) => {
    const k = (n + h / 30) % 12;
    return Math.round(255 * (l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return [f(0), f(8), f(4)];
}

function relativeLuminance([r, g, b]) {
  const f = (c) => {
    const x = c / 255;
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

function contrast(a, b) {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** 深色字用的是 #14181d，对比度必须按它的实际亮度算，不能用纯黑 */
const DARK = [20, 24, 29];
const DARK_HEX = '#14181d';
const WHITE = [255, 255, 255];
const WHITE_HEX = '#ffffff';

/**
 * 取第 index 个分类的标签配色。
 * @param {number} index 分类在 sections 中的下标
 * @returns {{ background: string, color: string }} 可直接绑定到 :style
 */
export function categoryColor(index) {
  const hue = (index * 105) % 360;
  const intrinsicallyLight = hue >= LIGHT_HUE_FROM && hue < LIGHT_HUE_TO;
  let light = START_LIGHTNESS;
  let rgb = hslToRgb(hue, SAT, light);

  if (intrinsicallyLight) {
    // 亮色相：保持鲜艳的浅底 + 深色字
    return { background: `hsl(${hue} ${SAT}% ${light}%)`, color: DARK_HEX };
  }

  // 其余色相统一配白字；不够对比就压低明度（颜色反而更沉稳醒目）
  while (light > 26 && contrast(rgb, WHITE) < MIN_CONTRAST) {
    light -= 2;
    rgb = hslToRgb(hue, SAT, light);
  }

  return {
    background: `hsl(${hue} ${SAT}% ${light}%)`,
    color: contrast(rgb, WHITE) >= contrast(rgb, DARK) ? WHITE_HEX : DARK_HEX,
  };
}
