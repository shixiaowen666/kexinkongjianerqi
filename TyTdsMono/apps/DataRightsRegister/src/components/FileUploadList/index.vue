<!--
  标题：         上传文件列表
  功能：         展示多文件上传进度；上传成功后点击文件卡片，用 FileViewer 预览
  说明：         预览方式与首次登记 DragFileUpload 一致：优先 ossId 鉴权拉流
  当前版本：     1.1
  修改记录：
  修改人：        杨一良
    -  2026-10-10：上传成功后点击文件卡片预览，对齐 DragFileUpload
-->
<template>
  <div v-if="fileList.length > 0" class="upload-list">
    <div v-for="file in fileList" :key="file.uid" class="upload-item-wrap">
      <div class="upload-item" :class="{ 'is-clickable': canPreview(file) }" @click="handlePreview(file)">
        <div class="file-info">
          <img src="@/assets/icons/svg/documentation.svg" class="file-icon" alt="" />
        </div>
        <div class="file-progress">
          <div class="file-name-row">
            <div class="file-name-wrap">
              <div class="file-name">{{ file.name }}</div>
              <span class="file-size">{{ formatFileSize(file.size || 0) }}</span>
            </div>
            <div class="file-actions">
              <el-icon v-if="file.status === 'fail'" class="action-icon" @click.stop="handleRetry(file)">
                <Refresh />
              </el-icon>
              <el-icon class="action-icon" @click.stop="handleRemove(file)">
                <Close />
              </el-icon>
            </div>
          </div>
        </div>
      </div>
      <div v-if="file.status === 'uploading' || file.status === 'fail'" class="progress-row">
        <el-progress
          :percentage="file.status === 'uploading' ? (file.percent || 0) : 100"
          :show-text="false"
          :stroke-width="6"
          :color="file.status === 'fail' ? '#F74040' : '#177FFF'"
        />
        <span class="progress-text">
          <template v-if="file.status === 'uploading'">上传中 {{ file.percent || 0 }}%</template>
          <template v-else-if="file.status === 'fail'">上传失败</template>
        </span>
      </div>
    </div>

    <FileViewer v-model="previewVisible" :file-url="previewUrl" :file-name="previewName" :oss-id="previewOssId" show-download />
  </div>
</template>

<script lang="ts" setup name="FileUploadList">
import { ref } from 'vue';
import { Refresh, Close } from '@element-plus/icons-vue';
import FileViewer from '@/components/FileViewer/index.vue';

export interface FileListItem {
  uid: number;
  name: string;
  size?: number;
  percent?: number;
  status: 'pending' | 'uploading' | 'success' | 'fail';
  raw?: File;
  url?: string;
  ossId?: string;
}

defineProps<{
  fileList: FileListItem[];
}>();

const emit = defineEmits<{
  retry: [file: FileListItem];
  remove: [file: FileListItem];
}>();

const formatFileSize = (bytes: number) => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

const handleRetry = (file: FileListItem) => {
  emit('retry', file);
};

const handleRemove = (file: FileListItem) => {
  emit('remove', file);
};

const previewVisible = ref(false);
const previewUrl = ref('');
const previewName = ref('');
const previewOssId = ref<string | number>('');

/** 上传完成且有 ossId 或地址时才允许点击预览 */
const canPreview = (file: FileListItem) => file.status === 'success' && !!(file.ossId || file.url);

/** 点击文件卡片打开预览，删除和重试不触发 */
const handlePreview = (file: FileListItem) => {
  if (!canPreview(file)) return;
  previewName.value = file.name;
  previewOssId.value = file.ossId || '';
  previewUrl.value = file.url || '';
  previewVisible.value = true;
};
</script>

<style lang="scss" scoped>
.upload-list {
  margin-top: 12px;
  max-height: 200px;
  overflow-y: auto;
}

.upload-item-wrap {
  background-color: #f5f7fa;
  border-radius: 8px;
  padding: 10px 12px 8px;
  margin-bottom: 8px;
}

.upload-item {
  display: flex;
  align-items: center;
  gap: 12px;

  &.is-clickable {
    cursor: pointer;

    &:hover .file-name {
      color: var(--el-color-primary);
    }
  }
}

.file-info {
  display: flex;
  align-items: center;
  flex-shrink: 0;
}

.file-icon {
  width: 24px;
  height: 24px;
  object-fit: contain;
  opacity: 0.7;
  color: #177fff;
  filter: brightness(0) saturate(100%) invert(34%) sepia(99%) saturate(4632%) hue-rotate(205deg) brightness(103%)
    contrast(105%);
}

.file-name-wrap {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.file-size {
  font-size: 12px;
  color: #999;
}

.file-progress {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.file-name-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.file-name {
  font-size: 14px;
  color: #333;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
}

.progress-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-left: 36px;

  .el-progress {
    flex: 1;
  }
}

.progress-text {
  font-size: 12px;
  color: #999;
  white-space: nowrap;
  flex-shrink: 0;
}

.file-actions {
  display: flex;
  gap: 8px;
  flex-shrink: 0;

  .action-icon {
    cursor: pointer;
    color: #909399;
    font-size: 16px;

    &:hover {
      color: #144f87;
    }
  }
}
</style>
