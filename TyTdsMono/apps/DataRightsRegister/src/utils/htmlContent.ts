/**
 * 富文本 / 协议类内容规范化：纯文本中的 < > 需转义，否则 Quill / v-html 会当标签截断
 */

const HTML_TAG_RE = /<\/?(?:p|div|br|span|strong|em|b|i|u|h[1-6]|ul|ol|li|a|img|pre|code|blockquote)\b/i;

/** 是否为可直接渲染的 HTML */
export const looksLikeHtml = (value: string) => HTML_TAG_RE.test(value);

/** 纯文本转 HTML，转义特殊字符并保留换行 */
export const plainTextToHtml = (value: string) => {
  const escaped = value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
  return `<p>${escaped.replace(/\r\n|\r|\n/g, '<br>')}</p>`;
};

/** 规范化编辑器/页面展示内容 */
export const normalizeHtmlContent = (value?: string) => {
  if (!value) return '<p></p>';
  if (looksLikeHtml(value)) return value;
  return plainTextToHtml(value);
};
