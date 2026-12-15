<!--
  标题：         DemandFileUpload.vue
  功能：         需求表单文件上传封装组件（单文件，直传 OSS）
  说明：         封装需求表单补充材料上传、失败重试与删除能力
  当前版本：     2.0
  创建信息：     Created by anran on 2026-07-24
  修改记录：
-->
<template>
  <div class="demand-file-upload">
    <el-upload ref="uploadRef" action="#" :auto-upload="false" :show-file-list="false" :disabled="uploading" @change="handleFileChange">
      <el-button type="primary" :loading="uploading">上传文件</el-button>
    </el-upload>
    <span class="upload-tip">上传单个文件，支持pdf/doc/docx/ppt等格式，大小不超过10M</span>
    <div v-if="fileItem" class="upload-file-name">
      <el-link v-if="fileItem.status === 'success' && hasPreviewSource" type="primary" :underline="false" @click="openFilePreview">
        {{ fileItem.name }}
      </el-link>
      <span v-else>{{ fileItem.name }}</span>
      <span v-if="fileItem.status === 'uploading'" class="upload-file-status">{{ fileItem.progress }}%</span>
      <span v-else-if="fileItem.status === 'fail'" class="upload-file-status is-fail">上传失败</span>
      <el-button v-if="fileItem.status === 'fail'" link type="primary" @click="retryUpload">重试</el-button>
      <el-button v-if="fileItem.status !== 'uploading'" link type="danger" @click="removeFile">删除</el-button>
    </div>

    <FileViewer v-model="previewVisible" :file-url="previewFileUrl" :file-name="previewFileName" :oss-id="previewOssId" :show-download="true" />
  </div>
</template>

<script lang="ts" setup>
import axios from 'axios';
import { computed, ref, watch } from 'vue';
import type { UploadFile, UploadInstance } from 'element-plus';
import { ElMessage } from 'element-plus';
import { globalHeaders } from '@/utils/request';
import type { DemandFileInfoDTO } from '@/api/userCenter/demandManage/types';
import FileViewer from '@/components/FileViewer/index.vue';

interface UploadFileItem {
  name: string;
  size: number;
  progress: number;
  status: 'uploading' | 'success' | 'fail';
}

const modelValue = defineModel<DemandFileInfoDTO[]>({ default: [] });

const uploadRef = ref<UploadInstance>();
const fileItem = ref<UploadFileItem | null>(null);
const lastRawFile = ref<File | null>(null);
const uploadAbortController = ref<AbortController | null>(null);
const previewVisible = ref(false);
const previewFileUrl = ref('');
const previewFileName = ref('');
const previewOssId = ref<string | number>('');

const uploading = computed(() => fileItem.value?.status === 'uploading');
const currentFile = computed(() => modelValue.value?.[0]);
const hasPreviewSource = computed(() => !!(currentFile.value?.fileUrl || currentFile.value?.ossId));

// 清理上传状态。
const resetUploadState = () => {
  uploadAbortController.value?.abort();
  uploadAbortController.value = null;
  uploadRef.value?.clearFiles();
};

// 提取文件后缀。
const getFileSuffix = (name = '') => {
  const index = name.lastIndexOf('.');
  return index >= 0 ? name.slice(index + 1).toLowerCase() : '';
};

// 回显已上传文件。
const setExistingFile = (file?: DemandFileInfoDTO | null) => {
  if (!file?.originalName && !file?.fileName) {
    fileItem.value = null;
    return;
  }
  fileItem.value = {
    name: file.originalName || file.fileName || '',
    size: Number(file.fileSize || 0),
    progress: 100,
    status: 'success'
  };
};

// 校验文件格式和大小。
const validateRawFile = (rawFile: File) => {
  const allowSuffixList = ['pdf', 'doc', 'docx', 'ppt', 'pptx'];
  const suffix = getFileSuffix(rawFile.name);
  const isAllowed = allowSuffixList.includes(suffix);
  const isLt10M = rawFile.size / 1024 / 1024 <= 10;

  if (!isAllowed) {
    ElMessage.error('仅支持上传 pdf、doc、docx、ppt、pptx 格式文件');
    return false;
  }
  if (!isLt10M) {
    ElMessage.error('上传文件大小不能超过 10MB');
    return false;
  }
  return true;
};

// 上传文件。
const uploadDemandFile = async (rawFile: File) => {
  resetUploadState();
  const formData = new FormData();
  formData.append('file', rawFile);

  fileItem.value = {
    name: rawFile.name,
    size: rawFile.size,
    progress: 0,
    status: 'uploading'
  };
  modelValue.value = [];

  const controller = new AbortController();
  uploadAbortController.value = controller;

  try {
    const res = await axios.post(`${import.meta.env.VITE_APP_BASE_API}/data-trade/trade/demand/flow/upload`, formData, {
      headers: {
        ...globalHeaders(),
        'Content-Type': 'multipart/form-data'
      },
      signal: controller.signal,
      onUploadProgress: (event) => {
        if (!fileItem.value || !event.total) return;
        fileItem.value.progress = Math.min(Math.round((event.loaded / event.total) * 100), 99);
      }
    });

    const payload = res.data;
    if (payload?.code !== 200 || !payload?.data?.ossId) {
      throw new Error(payload?.msg || '上传失败');
    }

    const fileName = payload.data.fileName || rawFile.name;
    const originalName = payload.data.originalName || rawFile.name;
    const fileSuffix = payload.data.fileSuffix || getFileSuffix(originalName);
    const fileUrl = payload.data.url || payload.data.fileUrl || '';

    modelValue.value = [
      {
        ossId: payload.data.ossId,
        fileUrl,
        originalName,
        fileName,
        fileSuffix,
        fileSize: rawFile.size
      }
    ];
    fileItem.value = {
      name: originalName,
      size: rawFile.size,
      progress: 100,
      status: 'success'
    };
  } catch (err: any) {
    if (axios.isCancel(err) || err?.code === 'ERR_CANCELED' || err?.name === 'CanceledError') {
      return;
    }
    if (fileItem.value) {
      fileItem.value.status = 'fail';
      fileItem.value.progress = 100;
    }
    modelValue.value = [];
    ElMessage.error(err?.message || '上传文件失败');
  } finally {
    uploadAbortController.value = null;
  }
};

// 选择文件后开始上传。
const handleFileChange = (uploadFile: UploadFile) => {
  const rawFile = uploadFile.raw;
  if (!rawFile) return;
  if (!validateRawFile(rawFile)) {
    uploadRef.value?.clearFiles();
    return;
  }
  lastRawFile.value = rawFile;
  uploadDemandFile(rawFile);
};

// 重试上传。
const retryUpload = () => {
  if (!lastRawFile.value) return;
  uploadDemandFile(lastRawFile.value);
};

// 删除已选文件。
const removeFile = () => {
  resetUploadState();
  fileItem.value = null;
  lastRawFile.value = null;
  modelValue.value = [];
};

// 预览已上传文件，下载由 FileViewer 弹窗统一处理。
const openFilePreview = () => {
  const file = currentFile.value;
  if (!file?.fileUrl && !file?.ossId) {
    ElMessage.warning('附件地址不存在');
    return;
  }

  const fileName = file.originalName || file.fileName || fileItem.value?.name || '';
  previewFileName.value = fileName;
  previewOssId.value = file.ossId ?? '';
  // 无直链时用文件名辅助 FileViewer 识别后缀，实际预览/下载仍优先走 ossId。
  previewFileUrl.value = file.fileUrl || (fileName ? `/${fileName}` : '');
  previewVisible.value = true;
};

watch(
  () => modelValue.value,
  (value) => {
    setExistingFile(value?.[0]);
  },
  { immediate: true }
);
</script>

<style lang="scss" scoped>
.demand-file-upload {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  width: 100%;
}

.upload-tip {
  color: #999;
  font-size: 12px;
  line-height: 1.5;
}

.upload-file-name {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 8px;
  color: #606266;
  font-size: 14px;
  line-height: 1.5;
  word-break: break-all;
}

.upload-file-status {
  color: #909399;
  font-size: 12px;
}

.upload-file-status.is-fail {
  color: #ef4444;
}
</style>
