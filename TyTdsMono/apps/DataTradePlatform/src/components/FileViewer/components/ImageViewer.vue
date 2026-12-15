<!--
  标题：      ImageViewer.vue
  功能：      图片文件在线预览
  说明：      接收 fileUrl / ossId / ext，和 FileViewer 其他预览组件保持一致
-->
<template>
  <div v-loading="loading" class="image-viewer">
    <div v-if="error" class="image-viewer__empty">
      <p>{{ error }}</p>
      <el-button v-if="props.fileUrl" type="primary" @click="openInNewTab">新窗口打开</el-button>
    </div>

    <el-image
      v-else-if="previewUrl"
      class="image-viewer__image"
      :src="previewUrl"
      fit="contain"
      :preview-src-list="[previewUrl]"
      preview-teleported
      hide-on-click-modal
    >
      <template #error>
        <div class="image-viewer__empty">
          <p>图片加载失败，请下载后查看</p>
        </div>
      </template>
    </el-image>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue';
import { fetchFilePreviewBuffer } from '@/api/FilePreview';

type ImageExt = 'jpg' | 'jpeg' | 'png' | 'gif' | 'bmp' | 'webp' | 'svg';

const props = defineProps<{
  /** 图片完整线上地址 */
  fileUrl?: string;
  /** OSS 文件 ID（优先鉴权下载，避免直连 CORS） */
  ossId?: string | number;
  /** 文件扩展名 */
  ext?: ImageExt;
}>();

const loading = ref(false);
const error = ref('');
const previewUrl = ref('');
let objectUrl = '';

const IMAGE_MIME_TYPES: Record<ImageExt, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  bmp: 'image/bmp',
  webp: 'image/webp',
  svg: 'image/svg+xml'
};

const revokeObjectUrl = () => {
  if (objectUrl) {
    URL.revokeObjectURL(objectUrl);
    objectUrl = '';
  }
};

const openInNewTab = () => {
  if (props.fileUrl) {
    window.open(props.fileUrl, '_blank', 'noopener,noreferrer');
  }
};

const loadImage = async () => {
  error.value = '';
  previewUrl.value = '';
  revokeObjectUrl();

  const hasOssId = props.ossId !== '' && props.ossId != null;
  if (!props.fileUrl && !hasOssId) {
    error.value = '暂无可预览的图片地址';
    return;
  }

  if (!hasOssId && props.fileUrl) {
    previewUrl.value = props.fileUrl;
    return;
  }

  loading.value = true;
  try {
    const buffer = await fetchFilePreviewBuffer({
      ossId: props.ossId,
      fileUrl: props.fileUrl
    });
    const mime = props.ext ? IMAGE_MIME_TYPES[props.ext] || 'image/*' : 'image/*';
    const blob = new Blob([buffer], { type: mime });
    objectUrl = URL.createObjectURL(blob);
    previewUrl.value = objectUrl;
  } catch (err: any) {
    console.error('图片预览失败：', err);
    error.value = err?.message || '图片预览失败，请下载后查看';
  } finally {
    loading.value = false;
  }
};

watch(
  () => [props.fileUrl, props.ossId, props.ext] as const,
  () => {
    loadImage();
  },
  { immediate: true }
);

onBeforeUnmount(() => {
  revokeObjectUrl();
});
</script>

<style scoped lang="scss">
.image-viewer {
  width: 100%;
  height: auto;
  min-height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  /* 滚动统一由外层 file-review-container 负责，避免双滚动条 */
  overflow: visible;
  background: #f3f4f5;
  box-sizing: border-box;
  padding: 16px;
}

.image-viewer__image {
  width: 100%;
  height: 100%;
  min-height: 360px;

  :deep(.el-image__inner) {
    width: 100%;
    height: 100%;
    cursor: zoom-in;
  }
}

.image-viewer__empty {
  width: 100%;
  padding: 60px 20px;
  text-align: center;
  color: #909399;
  font-size: 14px;
  box-sizing: border-box;

  p {
    margin: 0 0 16px;
  }
}
</style>
