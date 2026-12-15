<!--
  标题：      CertPdfView.vue
  功能：      证书 PDF 内嵌预览组件（无弹窗，按容器宽度自适应渲染）
  说明：      供证书核验单页在页面内直接展示证书 PDF；渲染方案对齐公共组件
              CertificatePreview（pdfjs-dist + 离屏渲染），差异在于按容器宽度铺满、高度自然伸展
  当前版本：  1.0
  创建人：    沈鑫
  创建信息：  Created on 2026-11-06
  修改记录：
  修改人：        沈鑫
    -  2026-11-06：创建证书 PDF 内嵌预览组件；
               修复首次渲染空白：先置 numPages 并等 DOM 生成后再逐页绘制（原渲染循环执行时 canvas 尚未创建）；
              容器默认按 A4 纸比例（210:297）占位
  -->
<template>
  <div ref="containerRef" v-loading="loading" element-loading-text="证书加载中..." class="cert-pdf-view">
    <!-- 加载失败提示 -->
    <div v-if="errorMsg" class="pdf-error">{{ errorMsg }}</div>
    <!-- 逐页渲染的画布，纵向堆叠 -->
    <template v-else>
      <canvas
        v-for="pageNum in numPages"
        :key="pageNum"
        :ref="(el) => setCanvasRef(el as HTMLCanvasElement | null, pageNum)"
        class="pdf-canvas"
      ></canvas>
    </template>
  </div>
</template>

<script lang="ts" setup name="CertPdfView">
/**
 * 证书 PDF 内嵌预览（免弹窗）
 * 关键状态：loading 加载态；errorMsg 错误信息；numPages 页数
 * 渲染逻辑：拉取文件二进制 → pdfjs 解析 → 按容器宽度计算缩放 → 逐页渲染到 canvas
 * （乘 devicePixelRatio 保证高分屏清晰度）
 */
import { onMounted, onBeforeUnmount, ref, watch, nextTick } from 'vue';
import * as pdfjsLib from 'pdfjs-dist';
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.js?url';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { fetchFilePreviewBuffer } from '@/api/FilePreview';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;

const props = defineProps<{
  /** OSS 文件 ID（优先使用） */
  ossId?: string | number;
  /** 文件访问地址 */
  fileUrl?: string;
}>();

const containerRef = ref<HTMLDivElement>();
const loading = ref(false);
const errorMsg = ref('');
const numPages = ref(0);

const canvasRefs: Record<number, HTMLCanvasElement | null> = {};
let pdfDoc: PDFDocumentProxy | null = null;

const setCanvasRef = (el: HTMLCanvasElement | null, pageNum: number) => {
  canvasRefs[pageNum] = el;
};

const destroyPdfDoc = () => {
  if (pdfDoc) {
    pdfDoc.destroy();
    pdfDoc = null;
  }
};

/**
 * 加载 PDF 并按容器宽度逐页渲染
 * 关键逻辑：fitScale = 容器宽度 / 页面原始宽度；实际渲染再乘 dpr 保证清晰度
 */
const loadAndRender = async () => {
  const hasSource = !!(props.fileUrl || (props.ossId !== '' && props.ossId != null));
  if (!hasSource) {
    errorMsg.value = '暂无证书文件';
    return;
  }

  loading.value = true;
  errorMsg.value = '';
  numPages.value = 0;

  try {
    const buffer = await fetchFilePreviewBuffer({ ossId: props.ossId, fileUrl: props.fileUrl });
    destroyPdfDoc();
    pdfDoc = await pdfjsLib.getDocument({ data: new Uint8Array(buffer) }).promise;

    // 先置页数，让 v-for 生成 canvas 节点并完成 ref 回填，再开始逐页渲染（否则 canvasRefs 取不到节点导致空白）
    numPages.value = pdfDoc.numPages;
    await nextTick();

    const containerWidth = containerRef.value?.clientWidth || 320;
    const dpr = window.devicePixelRatio || 1;

    for (let i = 1; i <= pdfDoc.numPages; i++) {
      const page = await pdfDoc.getPage(i);
      const baseVp = page.getViewport({ scale: 1 });
      const fitScale = containerWidth / baseVp.width;
      const vp = page.getViewport({ scale: fitScale * dpr });

      const canvas = canvasRefs[i];
      if (!canvas) continue;
      canvas.width = vp.width;
      canvas.height = vp.height;
      canvas.style.width = `${containerWidth}px`;
      canvas.style.height = `${Math.round(vp.height / dpr)}px`;

      const ctx = canvas.getContext('2d');
      if (!ctx) continue;
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
    }
  } catch (err: any) {
    errorMsg.value = err?.message || '证书文件加载失败，请稍后重试';
    destroyPdfDoc();
  } finally {
    loading.value = false;
  }
};

watch(() => [props.ossId, props.fileUrl], loadAndRender);
onMounted(loadAndRender);
onBeforeUnmount(destroyPdfDoc);
</script>

<style lang="scss" scoped>
.cert-pdf-view {
  width: 100%;
  /* 默认按 A4 纸比例（210:297）占位，加载中/无内容时不塌陷；canvas 渲染后内容高度自动撑开 */
  aspect-ratio: 210 / 297;

  .pdf-canvas {
    display: block;
    width: 100%;
    margin: 0 auto;
  }

  .pdf-error {
    padding: 24px 0;
    text-align: center;
    font-size: 13px;
    color: #999;
  }
}
</style>
