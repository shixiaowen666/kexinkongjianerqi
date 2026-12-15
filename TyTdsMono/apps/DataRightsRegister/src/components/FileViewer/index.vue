<template>
  <!-- 弹窗模式 -->
  <el-dialog v-if="isDialog" v-model="visible" title="文件预览" width="900px" :close-on-click-modal="false" destroy-on-close @closed="handleClosed">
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

  <!-- 直接嵌入模式 -->
  <div v-else class="file-review-container" style="width: 100%; height: 100%">
    <component :is="viewerComponent" v-bind="viewerProps" />
  </div>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, ref } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { ElMessage } from 'element-plus';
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
 * 下载文件：有 ossId 走公共 $download.oss；否则用 a 标签打开 fileUrl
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

    const link = document.createElement('a');
    link.href = props.fileUrl;
    link.download = props.fileName || 'download';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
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
 * 只取 URL/路径最后一段再匹配，避免无后缀地址把 IP 等误当扩展名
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
/** 优先用 fileName 识别类型：fileUrl 常为 blob / oss 预览地址，无真实后缀 */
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
</script>

<style scoped>
.file-review-container {
  min-height: 400px;
}

.file-viewer-footer {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 26px;
}

/* 弹窗模式下内容区高度 */
.el-dialog :deep(.file-review-container) {
  height: 70vh;
  min-height: 500px;
  overflow: hidden;
}
</style>
