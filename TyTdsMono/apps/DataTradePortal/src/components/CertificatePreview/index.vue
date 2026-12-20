<!--
  标题：      CertificatePreview/index.vue
  功能：      证书 PDF 预览弹窗
  说明：      完整展示证书 PDF，弹窗尺寸随视口自适应；项目内公共组件
  当前版本：   1.1
  开发信息：   Created by yaolei 2026-08-26
  修改记录：
  -  2026-08-28：从 @trustspace/components 迁入项目 components yaolei
  -  2026-09-14：下载功能完成  yaolei
  修改人：       沈鑫
  -  2026-12-15：硬编码蓝色统一替换为门户品牌紫（按钮/链接/边框/阴影/图表等）
  -  2026-12-17：新增 showFooter 属性控制底部操作栏显隐；隐藏时不再预留底部栏高度，PDF 展示区更高
  -->
<template>
  <el-dialog
    v-model="visible"
    title="文件预览"
    :width="`${dialogWidth}px`"
    append-to-body
    destroy-on-close
    :close-on-click-modal="false"
    class="certificate-preview-dialog"
    @open="handleOpen"
    @closed="handleClose"
  >
    <div
      v-loading="loading"
      element-loading-text="PDF 加载中..."
      element-loading-background="rgba(255, 255, 255, 0.95)"
      class="certificate-preview__body"
      :style="{ height: `${viewportHeight}px` }"
    >
      <div v-if="errorMsg" class="certificate-preview__empty certificate-preview__empty--error">
        <p>{{ errorMsg }}</p>
      </div>
      <div v-else-if="contentReady" class="certificate-preview__pages">
        <canvas
          v-for="pageNum in numPages"
          :key="pageNum"
          :ref="(el) => setCanvasRef(el as HTMLCanvasElement | null, pageNum)"
          class="certificate-preview__canvas"
        />
      </div>
    </div>

    <!-- 底部操作栏：下载 + 关闭；showFooter=false 时不渲染（证书详情预览场景隐藏操作按钮） -->
    <template v-if="showFooter" #footer>
      <div class="certificate-preview__footer-actions">
        <el-button type="primary" :loading="downloading" @click="handleDownload">下载</el-button>
        <el-button type="primary" plain @click="visible = false">关闭</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script lang="ts" setup name="CertificatePreview">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import type { ComponentInternalInstance } from 'vue';
// import * as pdfjsLib from 'pdfjs-dist/build/pdf'
import * as pdfjsLib from 'pdfjs-dist';
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.js?url';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import type { CertificatePreviewProps } from './types';
import { fetchFilePreviewBuffer } from '@/api/FilePreview';
import { ElMessage } from 'element-plus';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;

interface PageSize {
  width: number;
  height: number;
}

interface PreviewLayout {
  dialogWidth: number;
  viewportHeight: number;
  scale: number;
}

const props = withDefaults(defineProps<CertificatePreviewProps>(), {
  modelValue: false,
  fileUrl: '',
  ossId: '',
  fileName: '',
  showFooter: true
});

const emit = defineEmits<{
  'update:modelValue': [value: boolean];
}>();

const PAGE_GAP = 12;
const DIALOG_HEADER_HEIGHT = 50;
/** 底部操作栏高度：内容区据此上缩，尽量少挤压 PDF 展示区域 */
const DIALOG_FOOTER_HEIGHT = 40;
const DIALOG_OUTER_MARGIN = 16;
const DIALOG_MAX_WIDTH_RATIO = 0.94;
const DIALOG_MAX_WIDTH = 920;
const CERT_PLACEHOLDER: PageSize = { width: 595.28, height: 841.89 };

const { proxy } = getCurrentInstance() as ComponentInternalInstance;

const visible = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
});

/** 是否有可下载的 OSS 文件 ID */
const hasOssId = computed(() => !!(props.ossId !== '' && props.ossId != null));

/** 弹窗固定 chrome 高度：隐藏底部操作栏时不再预留其高度，让 PDF 展示区更高 */
const dialogChromeHeight = computed(() => DIALOG_HEADER_HEIGHT + (props.showFooter ? DIALOG_FOOTER_HEIGHT : 0));

const loading = ref(false);
const contentReady = ref(false);
const errorMsg = ref('');
const numPages = ref(0);
const dialogWidth = ref(580);
const viewportHeight = ref(820);
const downloading = ref(false);

const canvasRefs: Record<number, HTMLCanvasElement | null> = {};
let pdfDoc: PDFDocumentProxy | null = null;
let pageSizesCache: PageSize[] = [];
let renderTaskId = 0;
let resizeTimer: ReturnType<typeof setTimeout> | null = null;

const setCanvasRef = (el: HTMLCanvasElement | null, pageNum: number) => {
  canvasRefs[pageNum] = el;
};

const clearCanvasRefs = () => {
  Object.keys(canvasRefs).forEach((key) => {
    delete canvasRefs[Number(key)];
  });
};

const getScreenSize = () => {
  const vv = window.visualViewport;
  if (vv) {
    return { width: vv.width, height: vv.height };
  }
  return {
    width: document.documentElement.clientWidth,
    height: document.documentElement.clientHeight
  };
};

/** 按当前视口计算弹窗尺寸 */
const calcLayout = (sizes: PageSize[]): PreviewLayout => {
  const maxW = Math.max(...sizes.map((s) => s.width));
  const totalH = sizes.reduce((sum, s) => sum + s.height, 0);
  const gap = Math.max(sizes.length - 1, 0) * PAGE_GAP;

  const { width: sw, height: sh } = getScreenSize();
  const maxDialogW = Math.min(sw * DIALOG_MAX_WIDTH_RATIO, DIALOG_MAX_WIDTH);
  const maxContentH = Math.max(sh - DIALOG_OUTER_MARGIN * 2 - dialogChromeHeight.value, 200);

  const scale = Math.min(maxDialogW / maxW, (maxContentH - gap) / totalH, 3);
  const viewportH = Math.min(Math.ceil(totalH * scale + gap), maxContentH);

  return {
    dialogWidth: Math.ceil(maxW * scale),
    viewportHeight: viewportH,
    scale
  };
};

const applyLayout = (layout: PreviewLayout) => {
  dialogWidth.value = layout.dialogWidth;
  viewportHeight.value = layout.viewportHeight;
};

const resetState = () => {
  contentReady.value = false;
  errorMsg.value = '';
  numPages.value = 0;
  clearCanvasRefs();
  pageSizesCache = [];
};

const destroyPdfDoc = () => {
  if (pdfDoc) {
    pdfDoc.destroy();
    pdfDoc = null;
  }
};

const readPageSizes = async (doc: PDFDocumentProxy): Promise<PageSize[]> => {
  const sizes: PageSize[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const vp = page.getViewport({ scale: 1 });
    sizes.push({ width: vp.width, height: vp.height });
  }
  return sizes;
};

const renderToOffscreen = async (scale: number): Promise<HTMLCanvasElement[]> => {
  if (!pdfDoc) {
    return [];
  }

  const taskId = ++renderTaskId;
  const canvases: HTMLCanvasElement[] = [];

  for (let i = 1; i <= pdfDoc.numPages; i++) {
    const page = await pdfDoc.getPage(i);
    const vp = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = vp.width;
    canvas.height = vp.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      continue;
    }
    await page.render({ canvasContext: ctx, viewport: vp }).promise;
    if (taskId !== renderTaskId) {
      return [];
    }
    canvases.push(canvas);
  }
  return canvases;
};

const mountRenderedPages = (offscreenCanvases: HTMLCanvasElement[]) => {
  offscreenCanvases.forEach((src, idx) => {
    const target = canvasRefs[idx + 1];
    if (!target) {
      return;
    }
    target.width = src.width;
    target.height = src.height;
    target.getContext('2d')?.drawImage(src, 0, 0);
  });
};

/** 加载 PDF 并渲染到 canvas */
const loadAndRender = async () => {
  const hasSource = !!(props.fileUrl || (props.ossId !== '' && props.ossId != null));
  if (!hasSource) {
    errorMsg.value = '无效的文件地址';
    return;
  }

  resetState();
  applyLayout(calcLayout([CERT_PLACEHOLDER]));
  loading.value = true;

  try {
    const buffer = await fetchFilePreviewBuffer({
      ossId: props.ossId,
      fileUrl: props.fileUrl
    });

    pdfDoc = await pdfjsLib.getDocument({ data: new Uint8Array(buffer) }).promise;
    pageSizesCache = await readPageSizes(pdfDoc);

    const layout = calcLayout(pageSizesCache);
    applyLayout(layout);

    const offscreen = await renderToOffscreen(layout.scale);
    if (!offscreen.length) {
      return;
    }

    numPages.value = offscreen.length;
    contentReady.value = true;
    await nextTick();
    mountRenderedPages(offscreen);
  } catch (err: any) {
    errorMsg.value = err?.message || 'PDF 加载失败，请稍后重试';
    destroyPdfDoc();
  } finally {
    loading.value = false;
  }
};

/** 视口尺寸变化后，按新尺寸重绘 */
const relayoutAndRender = async () => {
  if (!pdfDoc || !pageSizesCache.length || loading.value) {
    return;
  }

  contentReady.value = false;
  const layout = calcLayout(pageSizesCache);
  applyLayout(layout);

  const offscreen = await renderToOffscreen(layout.scale);
  if (!offscreen.length) {
    return;
  }

  numPages.value = offscreen.length;
  contentReady.value = true;
  await nextTick();
  mountRenderedPages(offscreen);
};

/** 视口/窗口缩放（防抖重算布局） */
const handleViewportChange = () => {
  if (resizeTimer) {
    clearTimeout(resizeTimer);
  }
  resizeTimer = setTimeout(() => {
    const sizes = pageSizesCache.length ? pageSizesCache : [CERT_PLACEHOLDER];
    if (loading.value) {
      applyLayout(calcLayout(sizes));
      return;
    }
    if (contentReady.value) {
      relayoutAndRender();
    }
  }, 150);
};

/** 注册 resize / visualViewport 监听 */
const bindViewportListeners = () => {
  unbindViewportListeners();
  window.addEventListener('resize', handleViewportChange);
  window.visualViewport?.addEventListener('resize', handleViewportChange);
};

/** 移除视口监听 */
const unbindViewportListeners = () => {
  window.removeEventListener('resize', handleViewportChange);
  window.visualViewport?.removeEventListener('resize', handleViewportChange);
};

/** @open 打开弹窗：定尺寸、绑监听、加载 PDF */
const handleOpen = () => {
  applyLayout(calcLayout([CERT_PLACEHOLDER]));
  bindViewportListeners();
  loadAndRender();
};

/** @closed 关闭弹窗：解绑、销毁、重置 */
const handleClose = () => {
  unbindViewportListeners();
  destroyPdfDoc();
  resetState();
  loading.value = false;
  emit('update:modelValue', false);
};

/** fileUrl / ossId 变化且弹窗打开时重载 */
watch(
  () => [props.fileUrl, props.ossId] as const,
  () => {
    if (props.modelValue) {
      loadAndRender();
    }
  }
);

/** 卸载时清理定时器、监听与 PDF 实例 */
onBeforeUnmount(() => {
  if (resizeTimer) {
    clearTimeout(resizeTimer);
  }
  unbindViewportListeners();
  destroyPdfDoc();
});

/**
 * 下载证书文件：仅用 ossId 走公共 $download.oss
 */
const handleDownload = async () => {
  if (!hasOssId.value) {
    ElMessage.warning('缺少文件ID，无法下载');
    return;
  }

  downloading.value = true;
  try {
    await (proxy as any)?.$download?.oss?.(props.ossId);
  } finally {
    downloading.value = false;
  }
};

defineExpose({ reload: loadAndRender, download: handleDownload });
</script>

<style lang="scss" scoped>
.certificate-preview__footer-actions {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
}

.certificate-preview__body {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  overflow: hidden;
  background: #fff;
  box-sizing: border-box;

  :deep(.el-loading-mask) {
    background-color: rgba(255, 255, 255, 0.95);
  }
}

.certificate-preview__pages {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  overflow: hidden;
  gap: 12px;
}

.certificate-preview__canvas {
  display: block;
  flex: 0 0 auto;
}

.certificate-preview__empty {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  padding: 48px 16px;
  box-sizing: border-box;
  color: #909399;
  font-size: 13px;
  text-align: center;

  p {
    margin: 0;
  }

  &--error {
    color: #f56c6c;
  }
}

/* 弹窗样式自包含，避免被各应用全局 .el-dialog 覆盖 */
:global(.el-overlay .el-overlay-dialog .certificate-preview-dialog.el-dialog) {
  display: flex;
  flex-direction: column;
  max-height: calc(100dvh - 32px);
  margin: 16px auto !important;
  overflow: hidden;
  padding: 0 !important;
}

:global(.el-overlay .el-overlay-dialog .certificate-preview-dialog.el-dialog .el-dialog__header) {
  flex: 0 0 50px;
  width: 100%;
  height: 50px !important;
  min-height: 50px !important;
  box-sizing: border-box;
  display: flex !important;
  align-items: center;
  justify-content: space-between;
  padding: 14px 24px !important;
  margin: 0 !important;
  border-bottom: 1px solid var(--border-color, #ebeef5);
  background-color: #fafafa;
}

:global(.el-overlay .el-overlay-dialog .certificate-preview-dialog.el-dialog .el-dialog__title) {
  flex: 0 0 auto;
  margin: 0;
  padding: 0;
  font-size: 16px;
  font-weight: 800;
  color: #000000;
  line-height: 22px;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  background: transparent !important;
}

/* 标题左侧蓝色短竖线（2px × 16px），勿拉伸 */
:global(.el-overlay .el-overlay-dialog .certificate-preview-dialog.el-dialog .el-dialog__title::before) {
  content: '';
  display: inline-block;
  flex: none !important;
  width: 2px !important;
  min-width: 2px !important;
  max-width: 2px !important;
  height: 16px !important;
  background: #7c32ae;
  border-radius: 2px;
  margin-right: 10px;
}

:global(.el-overlay .el-overlay-dialog .certificate-preview-dialog.el-dialog .el-dialog__headerbtn) {
  position: static !important;
  flex-shrink: 0;
  width: 24px;
  height: 24px;
  margin: 0 !important;
  top: auto !important;
  right: auto !important;
  transform: none !important;
}

:global(.el-overlay .el-overlay-dialog .certificate-preview-dialog.el-dialog .el-dialog__headerbtn .el-dialog__close) {
  font-size: 18px;
  color: #909399;
}

:global(.el-overlay .el-overlay-dialog .certificate-preview-dialog.el-dialog .el-dialog__body) {
  flex: 1 1 auto;
  min-height: 0;
  max-height: none !important;
  height: auto !important;
  overflow: hidden !important;
  padding: 0 !important;
  margin: 0 !important;
}

::global(.el-overlay .el-overlay-dialog .certificate-preview-dialog.el-dialog .el-dialog__footer) {
  flex: 0 0 40px;
  width: 100%;
  height: 40px !important;
  min-height: 40px !important;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding: 0 16px !important;
  margin: 0 !important;
  border-top: 1px solid var(--border-color, #ebeef5);
  background-color: #fafafa;
}

/** 按钮间距统一交给 footer 的 gap */
::global(.el-overlay .el-overlay-dialog .certificate-preview-dialog.el-dialog .el-dialog__footer .el-button + .el-button) {
  margin-left: 0 !important;
}
</style>
