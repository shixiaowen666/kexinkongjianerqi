<!--
  标题：         index.vue
  功能：         文件在线预览统一入口（图片 / PDF / Excel / Docx / 未知类型）
  说明：         按 fileName 优先、fileUrl 兜底识别后缀，动态渲染 Pdf/Excel/Docx/ImageViewer/Fallback 子查看器；
                 isDialog=true 走 el-dialog，false 则内嵌到业务页面容器。
                 图片类型不再进弹窗，直接使用 el-image 内置的 el-image-viewer 全屏预览。
  当前版本：     1.1
  创建信息：     Created on 2026-07-31
  修改记录：
  修改人：       沈鑫
    -  2026-07-31：创建：按后缀路由子查看器，支持弹窗 / 内嵌两种模式与底部下载
    -  2026-11-10：图片类型跳过预览弹窗，直接使用 el-image 内置 el-image-viewer 全屏预览；地址解析失败回退弹窗模式
-->
<template>
  <!-- 图片类型：跳过弹窗，直接全屏 el-image-viewer 预览 -->
  <el-image-viewer
    v-if="showImageViewer && imagePreviewUrl"
    :url-list="[imagePreviewUrl]"
    :hide-on-click-modal="true"
    teleported
    @close="handleImageViewerClose"
  />

  <!-- 图片地址解析中：全屏 loading 遮罩，避免闪出空查看器 -->
  <div v-else-if="showImageViewer" v-loading="true" class="file-viewer-image-mask" element-loading-background="rgba(0, 0, 0, 0.7)" />

  <!-- 弹窗模式 -->
  <el-dialog
    v-else-if="isDialog"
    v-model="visible"
    title="文件预览"
    width="900px"
    :close-on-click-modal="false"
    destroy-on-close
    @closed="handleClosed"
  >
    <div class="file-review-container">
      <component :is="viewerComponent" v-bind="viewerProps" />
    </div>
    <template #footer>
      <div class="file-viewer-footer">
        <el-button v-if="showDownload && hasDownloadSource" type="primary" :loading="downloading" @click="handleDownload"> 下载 </el-button>
        <el-button @click="visible = false">关闭</el-button>
      </div>
    </template>
  </el-dialog>

  <!-- 直接嵌入模式：容器统一滚动，避免与子 Viewer 叠出双滚动条 -->
  <div v-else class="file-review-container file-review-container--embed">
    <component :is="viewerComponent" v-bind="viewerProps" />
  </div>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, onBeforeUnmount, ref, watch } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { ElImageViewer, ElMessage } from 'element-plus';
import { fetchFilePreviewBuffer } from '@/api/FilePreview';
// 引入子组件
import PdfViewer from './components/PdfViewer.vue';
import ExcelViewer from './components/ExcelViewer.vue';
import DocxViewer from './components/DocxViewer.vue';
import ImageViewer from './components/ImageViewer.vue';
import FallbackViewer from './components/FallbackViewer.vue';

type SupportFileType = 'pdf' | 'xls' | 'xlsx' | 'doc' | 'docx' | 'jpg' | 'jpeg' | 'png' | 'gif' | 'bmp' | 'webp' | 'svg' | 'unknown';

interface Props {
  /** 文件完整线上地址 */
  fileUrl?: string;
  /** 文件名（用于识别后缀 / 无 ossId 时下载命名） */
  fileName?: string;
  /** OSS 文件 ID（优先鉴权下载） */
  ossId?: string | number;
  /** 是否使用 el-dialog 包裹，默认 true；设为 false 则直接内嵌渲染 */
  isDialog?: boolean;
  /** 弹窗显隐（isDialog=true 时生效） */
  modelValue?: boolean;
  /** 弹窗底部是否显示下载按钮，默认展示；传 false 隐藏 */
  showDownload?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  fileUrl: '',
  fileName: '',
  ossId: '',
  isDialog: true,
  modelValue: false,
  showDownload: true
});

const emit = defineEmits<{
  'update:modelValue': [value: boolean];
}>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const downloading = ref(false);

/** 弹窗双向绑定 */
const visible = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
});

const hasDownloadSource = computed(() => !!(props.fileUrl || (props.ossId !== '' && props.ossId != null)));

function handleClosed() {
  emit('update:modelValue', false);
}

/**
 * 下载文件：有 ossId 走公共 $download.oss；有 fileUrl 走 $download.url
 */
async function handleDownload() {
  if (!hasDownloadSource.value) {
    ElMessage.warning('暂无可下载的文件');
    return;
  }

  downloading.value = true;
  try {
    if (props.ossId !== '' && props.ossId != null) {
      await proxy?.$download?.oss?.(props.ossId);
      return;
    }

    if (props.fileUrl) {
      await proxy?.$download?.url?.(props.fileUrl, props.fileName);
      return;
    }

    ElMessage.warning('暂无可下载的文件');
  } catch (err) {
    console.error('下载文件失败：', err);
    ElMessage.error('下载失败，请稍后重试');
  } finally {
    downloading.value = false;
  }
}

// ========== 文件解析工具函数 ==========
/**
 * 提取文件后缀（自动剔除 query）
 * 只取 URL/路径最后一段再匹配，避免 http://x.x.x.72:84/... 这类无后缀地址把 IP 误当扩展名
 */
function getFileExtension(url: string): string {
  if (!url) return '';
  const pureUrl = url.split('?')[0];
  const segment = pureUrl.split('/').pop() || '';
  const match = segment.match(/\.([a-zA-Z0-9]+)$/);
  return match ? match[1].toLowerCase() : '';
}

/** 根据后缀识别类型，只匹配指定类型 */
function getFileType(suffix: string): SupportFileType {
  const allowList: SupportFileType[] = ['pdf', 'xls', 'xlsx', 'doc', 'docx', 'jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg'];
  if (allowList.includes(suffix as SupportFileType)) {
    return suffix as SupportFileType;
  }
  return 'unknown';
}

// ========== 计算属性 ==========
/** 优先用 fileName 识别类型：fileUrl 常为 /resource/oss/preview/{ossId} 无真实后缀 */
const suffix = computed(() => getFileExtension(props.fileName) || getFileExtension(props.fileUrl));
const fileType = computed(() => getFileType(suffix.value));

/** 根据文件类型返回对应的查看器组件 */
const viewerComponent = computed(() => {
  switch (fileType.value) {
    case 'pdf':
      return PdfViewer;
    case 'xls':
    case 'xlsx':
      return ExcelViewer;
    case 'doc':
    case 'docx':
      return DocxViewer;
    case 'jpg':
    case 'jpeg':
    case 'png':
    case 'gif':
    case 'bmp':
    case 'webp':
    case 'svg':
      return ImageViewer;
    default:
      return FallbackViewer;
  }
});

/** 根据文件类型组装组件 props */
const viewerProps = computed(() => {
  if (fileType.value === 'unknown') {
    return { suffix: suffix.value };
  }
  return { fileUrl: props.fileUrl, ossId: props.ossId, ext: fileType.value };
});

// ========== 图片类型：直接走 el-image 内置查看器，不走弹窗 ==========
/** 图片类型后缀集合 */
const IMAGE_TYPES: SupportFileType[] = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg'];
/** 后缀 → MIME，用于 ossId 拉回二进制后构造 Blob URL */
const IMAGE_MIME_TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  bmp: 'image/bmp',
  webp: 'image/webp',
  svg: 'image/svg+xml'
};

const isImageType = computed(() => IMAGE_TYPES.includes(fileType.value));
/** 图片地址（fileUrl 或 ossId 鉴权拉取的 Blob URL） */
const imagePreviewUrl = ref('');
/** 图片解析失败时回退到原弹窗模式（弹窗内 ImageViewer 有错误态与下载入口） */
const imageFallbackToDialog = ref(false);
/** 是否以「直出全屏预览」方式打开：仅弹窗模式 + 图片类型 + 未回退 */
const showImageViewer = computed(() => props.isDialog && visible.value && isImageType.value && !imageFallbackToDialog.value);

let imageObjectUrl = '';

/** 释放 ossId 拉取的 Blob URL，避免内存泄漏 */
function revokeImageObjectUrl() {
  if (imageObjectUrl) {
    URL.revokeObjectURL(imageObjectUrl);
    imageObjectUrl = '';
  }
}

/** 解析图片可预览地址：有 ossId 走鉴权预览接口（避免直连 CORS），否则用 fileUrl */
async function resolveImagePreviewUrl() {
  imagePreviewUrl.value = '';
  revokeImageObjectUrl();

  const hasOssId = props.ossId !== '' && props.ossId != null;
  if (!hasOssId && !props.fileUrl) {
    ElMessage.warning('暂无可预览的图片');
    imageFallbackToDialog.value = true;
    return;
  }

  if (!hasOssId) {
    imagePreviewUrl.value = props.fileUrl;
    return;
  }

  try {
    const buffer = await fetchFilePreviewBuffer({ ossId: props.ossId, fileUrl: props.fileUrl });
    const mime = IMAGE_MIME_TYPES[suffix.value] || 'image/*';
    imageObjectUrl = URL.createObjectURL(new Blob([buffer], { type: mime }));
    imagePreviewUrl.value = imageObjectUrl;
  } catch (err) {
    console.error('图片预览失败：', err);
    ElMessage.error(err instanceof Error ? err.message : '图片预览失败，请下载后查看');
    imageFallbackToDialog.value = true;
  }
}

/** 关闭全屏查看器：同步关闭外层 v-model */
function handleImageViewerClose() {
  visible.value = false;
}

// 打开 / 关闭时解析或清理图片地址（监听 visible 而非 showImageViewer，避免回退时互相触发死循环）
watch([visible, () => props.fileUrl, () => props.ossId], ([opened]) => {
  if (!opened) {
    imagePreviewUrl.value = '';
    revokeImageObjectUrl();
    imageFallbackToDialog.value = false;
    return;
  }
  if (props.isDialog && isImageType.value) {
    imageFallbackToDialog.value = false;
    resolveImagePreviewUrl();
  }
});

onBeforeUnmount(() => {
  revokeImageObjectUrl();
});
</script>

<style scoped>
.file-review-container {
  min-height: 400px;
  box-sizing: border-box;
}

/* 图片类型全屏解析中的遮罩 */
.file-viewer-image-mask {
  position: fixed;
  inset: 0;
  z-index: 2000;
  background: rgb(0 0 0 / 70%);
}

/* 嵌入模式：自身不滚动，由业务页预览容器统一滚动（避免双滚动条） */
.file-review-container--embed {
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: visible;
}

/* Excel 依赖固定高度渲染表格区，保持撑满且内部自管滚动 */
.file-review-container--embed :deep(.excel-viewer),
.file-review-container--embed :deep(.excel-viewer__container) {
  height: 100%;
  min-height: 0;
  overflow: hidden;
}

.file-viewer-footer {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 26px;
}

/* 弹窗模式：固定视口高度，由本容器单独滚动 */
.el-dialog :deep(.file-review-container) {
  height: 70vh;
  min-height: 500px;
  overflow: auto;
}
</style>
