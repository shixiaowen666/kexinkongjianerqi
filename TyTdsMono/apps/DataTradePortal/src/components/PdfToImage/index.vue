<!--
  标题：         PdfToImage/index.vue
  功能：         将 PDF 渲染为图片列表展示
  说明：         优先按 ossId 鉴权下载，避免直连 fileUrl 跨域失败
  当前版本：     1.1
  创建信息：     Created by  黄斌斌 on 2026-08-04
  修改记录：
  修改人：        黄斌斌
    -  2026-08-04：改为二进制加载 + 与 FileViewer 一致的 worker 配置
  修改人：        沈鑫
    -  2026-12-16：PDF 图片由 cover 改为 contain，等比例完整展示证书页面
 -->
<template>
  <div class="pdf-to-image">
    <div v-if="loading" class="pdf-to-image__status">加载中...</div>
    <div v-else-if="errorMsg" class="pdf-to-image__status pdf-to-image__status--error">{{ errorMsg }}</div>
    <div v-else class="pdf-to-image__list">
      <img v-for="(imgSrc, idx) in imageList" :key="idx" class="pdf-to-image__img" :src="imgSrc" alt="pdf page" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import * as pdfjsLib from 'pdfjs-dist';
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.js?url';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { fetchFilePreviewBuffer } from '@/api/FilePreview';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;

interface Props {
  /** PDF 在线地址（兼容旧用法） */
  pdfUrl?: string;
  /** 与 pdfUrl 同义，优先使用 */
  fileUrl?: string;
  /** OSS 文件 ID（优先鉴权下载，避免 CORS） */
  ossId?: string | number;
  /** 最多渲染页数，默认全部；证书预览可传 1 */
  maxPages?: number;
  /** 渲染清晰度缩放 */
  scale?: number;
}

const props = withDefaults(defineProps<Props>(), {
  pdfUrl: '',
  fileUrl: '',
  ossId: '',
  maxPages: 0,
  scale: 1.5
});

const imageList = ref<string[]>([]);
const loading = ref(false);
const errorMsg = ref('');

/** 解析实际文件地址 */
const resolveFileUrl = () => props.fileUrl || props.pdfUrl || '';

/** PDF 转图片列表 */
async function renderPdfToImage() {
  const fileUrl = resolveFileUrl();
  const hasOssId = props.ossId !== '' && props.ossId != null;
  if (!hasOssId && !fileUrl) {
    imageList.value = [];
    errorMsg.value = '';
    loading.value = false;
    return;
  }

  loading.value = true;
  errorMsg.value = '';
  imageList.value = [];

  try {
    const buffer = await fetchFilePreviewBuffer({
      ossId: props.ossId,
      fileUrl
    });

    const pdfDoc: PDFDocumentProxy = await pdfjsLib.getDocument({ data: new Uint8Array(buffer) }).promise;
    const totalPage = props.maxPages > 0 ? Math.min(pdfDoc.numPages, props.maxPages) : pdfDoc.numPages;
    const pages: string[] = [];

    for (let pageNum = 1; pageNum <= totalPage; pageNum++) {
      const page = await pdfDoc.getPage(pageNum);
      const viewport = page.getViewport({ scale: props.scale });
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Canvas 初始化失败');
      }

      canvas.height = viewport.height;
      canvas.width = viewport.width;
      await page.render({ canvasContext: ctx, viewport }).promise;
      pages.push(canvas.toDataURL('image/jpeg', 0.9));
    }

    imageList.value = pages;
  } catch (e: any) {
    errorMsg.value = e?.message || 'PDF 加载失败';
    imageList.value = [];
  } finally {
    loading.value = false;
  }
}

watch(
  () => [props.pdfUrl, props.fileUrl, props.ossId, props.maxPages, props.scale] as const,
  () => {
    renderPdfToImage();
  },
  { immediate: true }
);
</script>

<style scoped lang="scss">
.pdf-to-image {
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #fafafa;

  &__list {
    width: 100%;
    height: 100%;
    overflow: hidden;
  }

  &__img {
    display: block;
    width: 100%;
    height: 100%;
    /* 等比例完整展示 PDF 页面，避免 cover 裁掉证书边缘 */
    object-fit: contain;
    object-position: center;
  }

  &__status {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
    min-height: 120px;
    padding: 12px;
    box-sizing: border-box;
    font-size: 12px;
    color: #909399;
    text-align: center;

    &--error {
      color: #f56c6c;
    }
  }
}
</style>
