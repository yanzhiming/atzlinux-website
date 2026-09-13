/**
 * 复制文本到剪贴板。
 *
 * 优先用 Clipboard API（需要安全上下文，即 https 或 localhost）；
 * 非安全上下文、被拒绝、或 API 一直不 settle（文档失焦时会出现）时，
 * 退回 textarea + execCommand。
 *
 * @param {string} text
 * @returns {Promise<boolean>} 是否复制成功
 */
export function copyText(text) {
  if (!navigator.clipboard || !window.isSecureContext) {
    return Promise.resolve(legacyCopy(text));
  }
  return Promise.race([
    navigator.clipboard.writeText(text).then(
      () => true,
      () => legacyCopy(text),
    ),
    new Promise((resolve) => setTimeout(() => resolve(legacyCopy(text)), 900)),
  ]);
}

function legacyCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.cssText = 'position:fixed;top:-1000px;left:0;opacity:0;';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  ta.remove();
  return ok;
}
