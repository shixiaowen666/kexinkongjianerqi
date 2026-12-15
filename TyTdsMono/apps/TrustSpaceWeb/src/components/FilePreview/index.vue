<!--
  标题：      FilePreview/index.vue
  功能：      通用文件预览组件（PDF / DOCX / 图片）
  说明：      优先按 OSS ID 鉴权下载后本地预览，支持标题、下载、高度、背景等配置
  当前版本：   1.3
  开发信息：   Created by 郭旭东 2026-07-15
  修改记录：
  修改人：        沈鑫
    -  2026-07-20：支持 png/jpg/gif/webp 等图片预览；types/utils 迁入子目录并语义化命名；补充功能注释（郭旭东）
    -  2026-11-23：图片预览由原生 img 改为 el-image，支持点击内置大图预览（对齐交易平台）
-->
<template>
  <div class="file-preview" :class="{ 'file-preview--card': card }">
    <!-- 标题栏：左侧标题 + 右侧下载 -->
    <div v-if="showTitle" class="file-preview__header">
      <div class="file-preview__title">{{ title }}</div>
      <el-button
        v-if="showDownload && hasFile"
        type="primary"
        link
        :loading="downloading"
        @click="handleDownload"
      >
        下载
      </el-button>
    </div>

    <!-- 预览主体：按 previewMode 分支渲染 -->
    <div
      v-loading="previewLoading"
      class="file-preview__body"
      :style="bodyStyle"
    >
      <!-- PDF：Blob URL + iframe -->
      <iframe
        v-if="previewMode === 'pdf' && pdfBlobUrl"
        :src="pdfBlobUrl"
        class="file-preview__frame"
        :style="frameStyle"
        :title="title"
      />
      <!-- 图片：Blob URL + el-image，点击走内置 el-image-viewer 全屏预览 -->
      <div
        v-else-if="previewMode === 'image' && imageBlobUrl"
        class="file-preview__image"
        :style="imageWrapStyle"
      >
        <el-image
          class="file-preview__image-el"
          :src="imageBlobUrl"
          :alt="fileName || title"
          fit="contain"
          :preview-src-list="[imageBlobUrl]"
          preview-teleported
          hide-on-click-modal
        >
          <template #error>
            <div class="file-preview__empty">图片加载失败，请下载后查看</div>
          </template>
        </el-image>
      </div>
      <!-- DOCX：docx-preview 写入容器 -->
      <div
        v-else-if="previewMode === 'docx'"
        ref="docxContainerRef"
        class="file-preview__docx"
        :style="docxStyle"
      ></div>
      <!-- 不支持的格式 -->
      <div v-else-if="previewMode === 'unsupported'" class="file-preview__empty">
        <p>{{ unsupportedText }}</p>
        <el-button v-if="showDownload && hasFile" type="primary" :loading="downloading" @click="handleDownload">
          下载文件
        </el-button>
      </div>
      <!-- 加载失败 -->
      <div v-else-if="previewError" class="file-preview__empty">
        <p>{{ previewError }}</p>
        <el-button v-if="showDownload && hasFile" type="primary" :loading="downloading" @click="handleDownload">
          下载文件
        </el-button>
      </div>
      <!-- 无文件 -->
      <div v-else-if="!hasFile" class="file-preview__empty">{{ emptyText }}</div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import axios from 'axios';
import { ElMessage } from 'element-plus';
import { globalHeaders } from '@/utils/request';
import { blobValidate } from '@/utils/ruoyi';
import { normalizeCssSize, resolveFilePreviewMode, resolveImageMimeType } from './utils/filePreviewHelper';
import type { FilePreviewMode } from './types/filePreviewTypes';

const props = withDefaults(
  defineProps<{
    /** 区域标题 */
    title?: string;
    /** 是否展示标题栏 */
    showTitle?: boolean;
    /** 是否展示下载按钮 */
    showDownload?: boolean;
    /** 文件名（用于判断类型与下载命名） */
    fileName?: string;
    /** 文件访问地址 */
    fileUrl?: string;
    /** OSS ID（优先鉴权下载） */
    ossId?: string | number;
    /** 预览高度 */
    height?: number | string;
    /** 预览最小高度 */
    minHeight?: number | string;
    /** 预览背景色 */
    background?: string;
    /** 空态文案 */
    emptyText?: string;
    /** 不支持预览文案 */
    unsupportedText?: string;
    /** 是否自动加载 */
    autoLoad?: boolean;
    /** 是否使用卡片外壳 */
    card?: boolean;
  }>(),
  {
    title: '文件预览',
    showTitle: true,
    showDownload: true,
    fileName: '',
    fileUrl: '',
    ossId: '',
    height: 720,
    minHeight: 640,
    background: '#f3f4f5',
    emptyText: '暂无文件预览',
    unsupportedText: '当前文件格式暂不支持在线预览，请下载后查看',
    autoLoad: true,
    card: true
  }
);

const emit = defineEmits<{
  /** 预览加载成功 */
  loaded: [];
  /** 预览加载失败 */
  error: [message: string];
}>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;

/** 下载按钮 loading */
const downloading = ref(false);
/** 预览区域 loading */
const previewLoading = ref(false);
/** 预览失败文案 */
const previewError = ref('');
/** PDF 本地 Blob URL（卸载时需 revoke） */
const pdfBlobUrl = ref('');
/** 图片本地 Blob URL（卸载时需 revoke） */
const imageBlobUrl = ref('');
/** DOCX 渲染容器 */
const docxContainerRef = ref<HTMLElement | null>(null);

/** 是否存在可预览 / 可下载的文件来源 */
const hasFile = computed(() => !!(props.fileUrl || props.ossId));

/** 当前预览模式（由文件名 / URL 后缀推断） */
const previewMode = computed<FilePreviewMode>(() =>
  resolveFilePreviewMode(props.fileName, props.fileUrl)
);

/** 预览主体样式 */
const bodyStyle = computed(() => ({
  minHeight: normalizeCssSize(props.minHeight, '640px'),
  background: props.background
}));

/** DOCX 容器样式 */
const docxStyle = computed(() => ({
  minHeight: normalizeCssSize(props.minHeight, '640px'),
  background: props.background
}));

/** PDF iframe 样式 */
const frameStyle = computed(() => ({
  height: normalizeCssSize(props.height, '720px'),
  background: '#fff'
}));

/** 图片预览区域样式 */
const imageWrapStyle = computed(() => ({
  minHeight: normalizeCssSize(props.minHeight, '640px'),
  maxHeight: normalizeCssSize(props.height, '720px')
}));

/** 释放 PDF Blob URL，避免内存泄漏 */
const revokePdfBlobUrl = () => {
  if (pdfBlobUrl.value) {
    URL.revokeObjectURL(pdfBlobUrl.value);
    pdfBlobUrl.value = '';
  }
};

/** 释放图片 Blob URL，避免内存泄漏 */
const revokeImageBlobUrl = () => {
  if (imageBlobUrl.value) {
    URL.revokeObjectURL(imageBlobUrl.value);
    imageBlobUrl.value = '';
  }
};

/**
 * 拉取文件二进制内容
 * 优先走 OSS 鉴权下载；无 ossId 时回退 fileUrl
 */
const fetchFileBuffer = async (): Promise<ArrayBuffer> => {
  if (props.ossId !== '' && props.ossId != null) {
    const res = await axios.get(`${import.meta.env.VITE_APP_BASE_API}/resource/oss/download/${props.ossId}`, {
      responseType: 'blob',
      headers: globalHeaders()
    });
    const isBlob = blobValidate(res.data);
    if (!isBlob) {
      throw new Error('文件下载失败');
    }
    return await (res.data as Blob).arrayBuffer();
  }

  if (props.fileUrl) {
    const res = await axios.get(props.fileUrl, {
      responseType: 'arraybuffer'
    });
    return res.data as ArrayBuffer;
  }

  throw new Error('暂无可预览的文件');
};

/**
 * 使用 docx-preview 将 DOCX 渲染到容器
 * 依赖 CDN 动态加载，需保证运行环境可访问 esm.sh
 */
const renderDocxPreview = async (buffer: ArrayBuffer) => {
  await nextTick();
  const container = docxContainerRef.value;
  if (!container) {
    throw new Error('预览容器未就绪');
  }
  container.innerHTML = '';

  const docxPreviewModule = 'https://esm.sh/docx-preview@0.3.6';
  const docxPreview = (await import(/* @vite-ignore */ docxPreviewModule)) as {
    renderAsync: (
      data: ArrayBuffer,
      container: HTMLElement,
      styleContainer?: HTMLElement,
      options?: Record<string, unknown>
    ) => Promise<void>;
  };
  await docxPreview.renderAsync(buffer, container, undefined, {
    className: 'docx-preview-body',
    inWrapper: true,
    ignoreWidth: false,
    breakPages: true
  });
};

/** 将 PDF 转为 Blob URL 供 iframe 预览 */
const renderPdfPreview = (buffer: ArrayBuffer) => {
  revokePdfBlobUrl();
  const blob = new Blob([buffer], { type: 'application/pdf' });
  pdfBlobUrl.value = URL.createObjectURL(blob);
};

/** 将图片转为 Blob URL 供 img 预览 */
const renderImagePreview = (buffer: ArrayBuffer) => {
  revokeImageBlobUrl();
  const mime = resolveImageMimeType(props.fileName, props.fileUrl);
  const blob = new Blob([buffer], { type: mime });
  imageBlobUrl.value = URL.createObjectURL(blob);
};

/**
 * 加载并渲染预览
 * 按 previewMode 分发到 PDF / 图片 / DOCX 渲染逻辑
 */
const loadPreview = async () => {
  previewError.value = '';
  revokePdfBlobUrl();
  revokeImageBlobUrl();

  if (!hasFile.value || previewMode.value === 'none') {
    return;
  }
  if (previewMode.value === 'unsupported') {
    return;
  }

  previewLoading.value = true;
  try {
    const buffer = await fetchFileBuffer();
    if (previewMode.value === 'pdf') {
      renderPdfPreview(buffer);
    } else if (previewMode.value === 'image') {
      renderImagePreview(buffer);
    } else if (previewMode.value === 'docx') {
      await renderDocxPreview(buffer);
    }
    emit('loaded');
  } catch (err: any) {
    const message = err?.message || '文件预览失败，请下载后查看';
    console.error('文件预览失败：', err);
    previewError.value = message;
    emit('error', message);
  } finally {
    previewLoading.value = false;
  }
};

/**
 * 下载文件
 * 有 ossId 时走全局 $download.oss；否则用 a 标签打开 fileUrl
 */
const handleDownload = async () => {
  if (!hasFile.value) {
    ElMessage.warning('暂无可下载的文件');
    return;
  }

  downloading.value = true;
  try {
    if (props.ossId !== '' && props.ossId != null) {
      await (proxy as any)?.$download?.oss?.(props.ossId);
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
};

/** 文件来源或 autoLoad 变化时自动加载预览 */
watch(
  () => [props.fileUrl, props.ossId, props.fileName, props.autoLoad] as const,
  ([, , , autoLoad]) => {
    if (autoLoad) {
      loadPreview();
    }
  },
  { immediate: true }
);

onBeforeUnmount(() => {
  revokePdfBlobUrl();
  revokeImageBlobUrl();
});

defineExpose({
  /** 重新加载预览 */
  reload: loadPreview,
  /** 触发下载 */
  download: handleDownload
});
</script>

<style lang="scss" scoped>
.file-preview {
  width: 100%;
  :deep(.docx-preview-body-wrapper) {
    background: #f3f4f5;
  }
  &--card {
    background: #fff;
    border-radius: 4px;
    padding: 20px;
  }

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 20px;
  }

  &__title {
    position: relative;
    padding-left: 12px;
    font-size: 14px;
    font-weight: 600;
    color: #333;
    line-height: 20px;

    &::before {
      content: '';
      position: absolute;
      left: 0;
      top: 3px;
      width: 3px;
      height: 14px;
      background: #409eff;
      border-radius: 2px;
    }
  }

  &__body {
    width: 100%;
    border-radius: 4px;
    overflow: auto;
  }

  &__frame {
    display: block;
    width: 100%;
    border: 0;
    background: #fff;
  }

  &__image {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    box-sizing: border-box;
    overflow: auto;
  }

  /* el-image 外层保持原有图片卡片外观，内层 img 等比缩放并展示放大手型 */
  &__image-el {
    max-width: 100%;
    background: #fff;
    box-shadow: 0 0 8px rgba(0, 0, 0, 0.06);

    :deep(.el-image__inner) {
      width: 100%;
      height: auto;
      object-fit: contain;
      cursor: zoom-in;
    }
  }

  &__docx {
    padding: 16px 0;
    box-sizing: border-box;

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
  }

  &__empty {
    padding: 48px 16px;
    color: #909399;
    font-size: 13px;
    text-align: center;

    p {
      margin: 0 0 16px;
    }
  }
}
</style>
