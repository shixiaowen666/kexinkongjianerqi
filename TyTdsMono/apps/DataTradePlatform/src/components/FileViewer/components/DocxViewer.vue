<!--
  标题：      DocxViewer.vue
  功能：      Word 文档预览（docx / doc）
  说明：
    - 按文件魔数识别真实格式，不盲信扩展名
    - OOXML(.docx / 伪装成 .doc 的 zip)：docx-preview
    - OLE2 老二进制 .doc：@file-viewer/doc
    - HTML/Word HTML、RTF 伪装成 .doc：iframe / 文本兜底
  开发信息：   Created by 郭旭东 2026-07-23
  修改记录：
    - 2026-07-27：接入 @file-viewer/doc
    - 2026-07-27：修复非 CFB 的 .doc（HTML/RTF 等）预览失败
    - 2026-08-27：去掉自身 overflow，滚动交由 FileViewer 容器统一处理（消除双滚动条）
-->
<template>
  <div v-loading="loading" class="docx-viewer">
    <div v-if="error" class="docx-viewer__empty">
      <p>{{ error }}</p>
      <el-button v-if="fileUrl" type="primary" @click="openInNewTab">新窗口打开</el-button>
    </div>

    <iframe
      v-else-if="iframeUrl"
      class="docx-viewer__iframe"
      :src="iframeUrl"
      title="文档预览"
      scrolling="no"
      @load="handleIframeLoad"
    />
    <div v-else ref="docxContainerRef" class="docx-viewer__docx"></div>
  </div>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { renderAsync } from 'docx-preview';
import { mountMsDoc, parseMsDocToHtml } from '@file-viewer/doc';
import { fetchFileBufferByUrl, fetchFilePreviewBuffer } from '@/api/FilePreview';

const props = defineProps<{
  /** 文件完整线上地址 */
  fileUrl?: string;
  /** OSS 文件 ID（优先鉴权下载，避免直连 CORS） */
  ossId?: string | number;
  /** 文件扩展名：doc | docx */
  ext: 'doc' | 'docx';
}>();

type DocKind = 'ooxml' | 'ole' | 'rtf' | 'html' | 'unknown';

const loading = ref(false);
const error = ref('');
const iframeUrl = ref('');
const docxContainerRef = ref<HTMLElement | null>(null);
const objectUrls: string[] = [];

const clearDocxContainer = () => {
  if (docxContainerRef.value) {
    docxContainerRef.value.innerHTML = '';
  }
};

const revokeObjectUrls = () => {
  while (objectUrls.length) {
    const url = objectUrls.pop();
    if (url) URL.revokeObjectURL(url);
  }
  iframeUrl.value = '';
};

const openInNewTab = () => {
  if (props.fileUrl) {
    window.open(props.fileUrl, '_blank', 'noopener,noreferrer');
  }
};

/** iframe 内文档撑开高度，禁止 iframe 自己出滚动条（外层统一滚） */
const handleIframeLoad = (event: Event) => {
  const iframe = event.target as HTMLIFrameElement | null;
  if (!iframe) return;
  try {
    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    const height = doc?.documentElement?.scrollHeight || doc?.body?.scrollHeight || 0;
    if (height > 0) {
      iframe.style.height = `${height}px`;
    }
  } catch {
    // 跨域时无法读内容高度，退回最小高度
    iframe.style.height = '70vh';
  }
};

const ensureContainer = async () => {
  clearDocxContainer();
  await nextTick();
  const container = docxContainerRef.value;
  if (!container) {
    throw new Error('预览容器未就绪');
  }
  return container;
};

/** 读取文件头文本（跳过 UTF-8 / UTF-16 BOM） */
const readHeadText = (buffer: ArrayBuffer, maxLen = 512) => {
  const bytes = new Uint8Array(buffer.slice(0, maxLen));
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    return new TextDecoder('utf-16le', { fatal: false }).decode(bytes.slice(2));
  }
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    return new TextDecoder('utf-16be', { fatal: false }).decode(bytes.slice(2));
  }
  let offset = 0;
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    offset = 3;
  }
  return new TextDecoder('utf-8', { fatal: false }).decode(bytes.slice(offset));
};

/** 按魔数识别真实文档类型（不盲信扩展名） */
const sniffDocKind = (buffer: ArrayBuffer): DocKind => {
  if (!buffer || buffer.byteLength < 4) {
    return 'unknown';
  }
  const bytes = new Uint8Array(buffer.slice(0, 8));

  // ZIP / OOXML：PK\x03\x04 或空 zip PK\x05\x06
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
    return 'ooxml';
  }
  // OLE Compound File：D0 CF 11 E0
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0) {
    return 'ole';
  }

  const head = readHeadText(buffer).trimStart().toLowerCase();
  if (head.startsWith('{\\rtf')) {
    return 'rtf';
  }
  if (
    head.startsWith('<!doctype html') ||
    head.startsWith('<html') ||
    head.startsWith('<head') ||
    head.startsWith('<body') ||
    head.includes('urn:schemas-microsoft-com:office:word') ||
    head.includes('xmlns:w=') ||
    (head.startsWith('<?xml') && (head.includes('word') || head.includes('office:word')))
  ) {
    return 'html';
  }
  return 'unknown';
};

const renderDocx = async (buffer: ArrayBuffer) => {
  revokeObjectUrls();
  const container = await ensureContainer();
  await renderAsync(buffer, container, undefined, {
    className: 'docx-preview-body',
    inWrapper: true,
    ignoreWidth: false,
    breakPages: true
  });
};

const renderLegacyDoc = async (buffer: ArrayBuffer) => {
  revokeObjectUrls();
  const container = await ensureContainer();
  const rendered = await parseMsDocToHtml(buffer);
  mountMsDoc(container, rendered);
};

const renderRtf = async (buffer: ArrayBuffer) => {
  // 浏览器无法高还原 RTF，退化为可读文本预览
  clearDocxContainer();
  revokeObjectUrls();
  const text = new TextDecoder('utf-8', { fatal: false }).decode(buffer);
  const plain = text
    .replace(/\\'[0-9a-fA-F]{2}/g, ' ')
    .replace(/\\[a-z]+\d* ?/gi, '')
    .replace(/[{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const escaped = plain.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c] || c);
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;padding:24px;line-height:1.7;color:#303133;white-space:pre-wrap;word-break:break-word;}
  </style></head><body>${escaped}</body></html>`;
  await renderHtmlLike(html, 'text/html');
};

const renderHtmlLike = async (input: ArrayBuffer | string, mime = 'text/html') => {
  clearDocxContainer();
  revokeObjectUrls();
  const blob = new Blob([input], { type: mime });
  const url = URL.createObjectURL(blob);
  objectUrls.push(url);
  iframeUrl.value = url;
};

/** 拉取预览二进制：oss 结果不像 Office 时，再尝试 fileUrl */
const loadPreviewBuffer = async (): Promise<ArrayBuffer> => {
  let buffer: ArrayBuffer | null = null;

  if (props.ossId !== '' && props.ossId != null) {
    try {
      buffer = await fetchFilePreviewBuffer({ ossId: props.ossId });
      if (sniffDocKind(buffer) !== 'unknown') {
        return buffer;
      }
    } catch (err) {
      console.warn('按 ossId 下载预览失败，尝试 fileUrl：', err);
    }
  }

  if (props.fileUrl) {
    try {
      return await fetchFileBufferByUrl(props.fileUrl);
    } catch (err) {
      console.warn('按 fileUrl 下载预览失败：', err);
      if (buffer) {
        return buffer;
      }
      throw err;
    }
  }

  if (buffer) {
    return buffer;
  }
  throw new Error('暂无可预览的文件');
};

const loadPreview = async () => {
  error.value = '';
  clearDocxContainer();
  revokeObjectUrls();

  const hasSource = !!(props.fileUrl || (props.ossId !== '' && props.ossId != null));
  if (!hasSource) {
    error.value = '暂无可预览的文件地址';
    return;
  }

  loading.value = true;
  try {
    const buffer = await loadPreviewBuffer();
    const kind = sniffDocKind(buffer);

    if (kind === 'ooxml') {
      await renderDocx(buffer);
      return;
    }
    if (kind === 'ole') {
      await renderLegacyDoc(buffer);
      return;
    }
    if (kind === 'html') {
      await renderHtmlLike(buffer, 'text/html');
      return;
    }
    if (kind === 'rtf') {
      await renderRtf(buffer);
      return;
    }

    // 扩展名是 docx 但内容不对
    if (props.ext === 'docx') {
      throw new Error('文件不是有效的 .docx 格式，请下载后查看');
    }
    const magic = [...new Uint8Array(buffer.slice(0, 8))].map((b) => b.toString(16).padStart(2, '0')).join(' ');
    throw new Error(`当前 .doc 不是可识别的 Word 格式（文件头: ${magic}），请下载后查看`);
  } catch (err: any) {
    console.error('Word 文档预览失败：', err);
    const raw = err?.message || '';
    if (/network error/i.test(raw)) {
      error.value = '文件下载失败（网络或跨域），请确认 ossId 可用或下载后查看';
    } else if (/not a compound file binary/i.test(raw)) {
      error.value = '当前文件不是标准二进制 .doc，无法解析，请下载后查看';
    } else {
      error.value = raw || '文档预览失败，请下载后查看';
    }
  } finally {
    loading.value = false;
  }
};

watch(
  () => [props.fileUrl, props.ossId, props.ext] as const,
  () => {
    loadPreview();
  },
  { immediate: true }
);

onBeforeUnmount(() => {
  clearDocxContainer();
  revokeObjectUrls();
});
</script>

<style scoped lang="scss">
.docx-viewer {
  width: 100%;
  height: auto;
  min-height: 100%;
  background: #f3f4f5;
  /* 滚动统一由外层 file-review-container 负责，避免双滚动条 */
  overflow: visible;
}

.docx-viewer__empty {
  padding: 60px 20px;
  text-align: center;
  color: #909399;
  font-size: 14px;

  p {
    margin: 0 0 16px;
  }
}

.docx-viewer__iframe {
  width: 100%;
  height: auto;
  min-height: 480px;
  border: 0;
  background: #fff;
  display: block;
  overflow: hidden;
}

.docx-viewer__docx {
  padding: 16px 0;
  box-sizing: border-box;
  min-height: 400px;

  :deep(.docx-wrapper) {
    background: transparent !important;
    padding: 16px 0 !important;
  }

  :deep(.docx-wrapper > section),
  :deep(section.docx),
  :deep(.docx-preview-body),
  :deep(.docx article) {
    background: #fff !important;
    box-shadow: 0 0 8px rgba(0, 0, 0, 0.06);
  }

  :deep(.msdoc-root),
  :deep(.msdoc-viewer) {
    background: #fff;
    margin: 0 auto;
    max-width: 920px;
    padding: 24px 32px;
    box-shadow: 0 0 8px rgba(0, 0, 0, 0.06);
    box-sizing: border-box;
  }
}
</style>
