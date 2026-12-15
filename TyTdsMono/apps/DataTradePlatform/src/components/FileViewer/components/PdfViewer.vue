<template>
  <div ref="containerRef" class="pdf-viewer">
    <!-- 加载状态 -->
    <div v-if="loading" class="pdf-status">
      <span>PDF 加载中...</span>
    </div>

    <!-- 错误状态 -->
    <div v-else-if="errorMsg" class="pdf-status pdf-error">
      <span>{{ errorMsg }}</span>
    </div>

    <!-- PDF 页面渲染 -->
    <div v-show="!loading && !errorMsg" class="pdf-pages">
      <canvas v-for="pageNum in numPages" :key="pageNum" :ref="(el) => setCanvasRef(el as HTMLCanvasElement, pageNum)" class="pdf-page-canvas" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch, nextTick } from 'vue';
import * as pdfjsLib from 'pdfjs-dist';
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.js?url';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { fetchFilePreviewBuffer } from '@/api/FilePreview';

// 配置 PDF.js Worker
pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;

interface Props {
  /** PDF 文件完整线上地址 */
  fileUrl?: string;
  /** OSS 文件 ID（优先鉴权下载，避免直连 CORS） */
  ossId?: string | number;
  /** 文件扩展名（由父组件传入，此处仅做兼容） */
  ext?: string;
}

const props = withDefaults(defineProps<Props>(), {
  ossId: ''
});

// ========== 响应式状态 ==========
const loading = ref(true);
const errorMsg = ref('');
const numPages = ref(0);
const containerRef = ref<HTMLElement | null>(null);

// 存储各页 canvas 引用
const canvasRefs: Record<number, HTMLCanvasElement | null> = {};

function setCanvasRef(el: HTMLCanvasElement | null, pageNum: number) {
  canvasRefs[pageNum] = el;
}

// ========== 核心渲染逻辑 ==========
async function renderPdf() {
  const hasSource = !!(props.fileUrl || (props.ossId !== '' && props.ossId != null));
  if (!hasSource) {
    errorMsg.value = '无效的文件地址';
    loading.value = false;
    return;
  }

  loading.value = true;
  errorMsg.value = '';
  numPages.value = 0;

  try {
    const buffer = await fetchFilePreviewBuffer({
      ossId: props.ossId,
      fileUrl: props.fileUrl
    });

    // 通过二进制渲染，避免有 ossId 时直接访问文件地址产生跨域问题
    const pdf: PDFDocumentProxy = await pdfjsLib.getDocument({ data: new Uint8Array(buffer) }).promise;
    numPages.value = pdf.numPages;

    // 等待 Vue 渲染完所有 canvas 占位元素
    await nextTick();

    // 逐页渲染
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const canvas = canvasRefs[pageNum];
      if (!canvas) continue;

      const page = await pdf.getPage(pageNum);

      // 根据容器宽度自适应缩放
      const containerWidth = containerRef.value?.clientWidth ?? canvas.parentElement?.clientWidth ?? 800;
      const baseViewport = page.getViewport({ scale: 1 });
      const scale = (containerWidth - 32) / baseViewport.width;

      const viewport = page.getViewport({ scale });
      canvas.height = viewport.height;
      canvas.width = viewport.width;

      const ctx = canvas.getContext('2d')!;
      await page.render({
        canvasContext: ctx,
        viewport
      }).promise;
    }
  } catch (e: any) {
    errorMsg.value = e?.message || 'PDF 加载失败，请稍后重试';
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  renderPdf();
});

// 监听 fileUrl / ossId 变化，重新渲染
watch(
  () => [props.fileUrl, props.ossId] as const,
  () => {
    renderPdf();
  }
);
</script>

<style scoped lang="scss">
.pdf-viewer {
  width: 100%;
  height: auto;
  min-height: 100%;
  /* 滚动统一由外层 file-review-container 负责，避免双滚动条 */
  overflow: visible;
  background: #525659;
  padding: 16px;
  box-sizing: border-box;
}

.pdf-status {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 400px;
  color: #ccc;
  font-size: 14px;
}

.pdf-error {
  color: #f56c6c;
}

.pdf-pages {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.pdf-page-canvas {
  display: block;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.3);
  background: #fff;
  max-width: 100%;
  height: auto;
}
</style>
