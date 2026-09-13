/**
 * 明暗主题：auto / light / dark 三态循环，localStorage 持久化。
 * Node（SSG 预渲染）环境没有 window/localStorage，统一降级为默认值。
 */
import { ref, computed } from 'vue';

const MODES = ['auto', 'light', 'dark'];
const LABELS = { auto: '自动', light: '明亮', dark: '暗色' };
const ICONS = { auto: 'fa-circle-half-stroke', light: 'fa-sun', dark: 'fa-moon' };

const isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined';

function readStored() {
  if (!isBrowser) return 'auto';
  try {
    return localStorage.getItem('theme') || 'auto';
  } catch {
    return 'auto';
  }
}

const theme = ref(readStored());

function resolveDark() {
  if (!isBrowser) return false;
  if (theme.value === 'dark') return true;
  if (theme.value === 'light') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function apply() {
  if (!isBrowser) return;
  document.documentElement.setAttribute('data-bs-theme', resolveDark() ? 'dark' : 'light');
}

if (isBrowser) {
  // 自动模式下跟随系统明暗实时切换（固定明亮/暗色不受影响）
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', apply);
}

export function useTheme() {
  apply();
  const label = computed(() => LABELS[theme.value] || LABELS.auto);
  const icon = computed(() => ICONS[theme.value] || ICONS.auto);

  function cycle() {
    theme.value = MODES[(MODES.indexOf(theme.value) + 1) % MODES.length];
    if (isBrowser) {
      try {
        localStorage.setItem('theme', theme.value);
      } catch {
        /* 忽略隐私模式写入失败 */
      }
    }
    apply();
  }

  return { theme, label, icon, cycle };
}
