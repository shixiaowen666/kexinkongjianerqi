<!--
  标题：         index.vue
  功能：         文件上传列表展示与下载组件
  说明：         本次改动：硬编码蓝色统一替换为门户品牌紫（按钮/链接/边框/阴影/图表等）
  当前版本：     1.0
  创建人：       原作者未标注
  创建信息：     Created on 未知
  修改记录：
  修改人：       沈鑫
    -  2026-12-15：创建：文件信息块；硬编码蓝色统一替换为门户品牌紫（按钮/链接/边框/阴影/图表等）
-->
<template>
  <div v-if="fileList.length > 0" class="upload-list">
    <div v-for="file in fileList" :key="file.uid" class="upload-item-wrap">
      <div class="upload-item">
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
              <el-icon v-if="file.status === 'fail'" class="action-icon" @click="handleRetry(file)">
                <Refresh />
              </el-icon>
              <el-icon class="action-icon" @click="handleRemove(file)">
                <Close />
              </el-icon>
            </div>
          </div>
        </div>
      </div>
      <div class="progress-row">
        <el-progress
          v-if="file.status === 'uploading' || file.status === 'success' || file.status === 'fail'"
          :percentage="file.status === 'uploading' ? (file.percent || 0) : 100"
          :show-text="false"
          :stroke-width="6"
          :color="file.status === 'fail' ? '#F74040' : '#7c32ae'"
        />
        <span class="progress-text">
          <template v-if="file.status === 'uploading'">上传中 {{ file.percent || 0 }}%</template>
          <template v-else-if="file.status === 'success'">上传成功</template>
          <template v-else-if="file.status === 'fail'">上传失败</template>
        </span>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { Refresh, Close } from '@element-plus/icons-vue';

export interface FileListItem {
  uid: number;
  name: string;
  size?: number;
  percent?: number;
  status: 'pending' | 'uploading' | 'success' | 'fail';
  raw?: File;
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
  color: #7c32ae;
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
