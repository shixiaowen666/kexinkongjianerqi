<!--
  标题：         DragFileUpload 拖拽单文件上传
  功能：         拖拽/点击上传单个文件，上传后展示文件卡片（名称、大小、进度、删除、重新上传）
  说明：         v-model 绑定 ossId；默认走 /resource/oss/upload，可通过 action 指向业务专用上传接口
  当前版本：     1.1
  创建信息：     Created by 曹奇虎 on 2026-08-04
  修改记录：
  修改人：        曹奇虎
    - 2026-08-04：由 businessNode 私有组件 BusinessNodeUpload 提升为全局公共组件
  修改人：        杨一良
    - 2026-08-04：支持 httpRequest 自定义上传、tip 自定义提示（业务 OSS 场景）
  修改人：        曹奇虎
    - 2026-09-14：上传成功后点击文件卡片改用 FileViewer 弹窗预览，替代新窗口打开链接
    - 2026-09-17：空态拖拽区高度由 278px 改为 162px
-->
<template>
  <div class="drag-file-upload">
    <!-- 已选文件卡片：上传中显示实时进度，完成后显示「已完成」；完成后点击卡片弹窗预览 -->
    <div v-if="showFileCard" class="file-card">
      <div class="file-card-info" :class="{ 'is-clickable': canPreview }" @click="handlePreview">
        <img src="@/assets/images/fileCompile.png" class="file-icon" alt="file" />
        <div class="file-meta">
          <div class="file-name" :title="displayFileName">{{ displayFileName }}</div>
          <div v-if="displayFileSize" class="file-size">{{ displayFileSize }}</div>
        </div>
        <el-icon v-if="!disabled" class="file-remove" title="删除" @click.stop="handleRemove">
          <Delete />
        </el-icon>
      </div>
      <div class="file-card-progress">
        <el-progress class="file-progress" :percentage="progressPercent" :show-text="false" :stroke-width="6" />
        <span class="file-status">
          <el-icon v-if="!uploading" class="file-status-icon">
            <CircleCheckFilled />
          </el-icon>
          {{ uploading ? '上传中' : '已完成' }}
        </span>
      </div>
    </div>

    <el-upload
      class="file-upload"
      :class="{ 'is-uploaded': showFileCard }"
      drag
      :action="uploadFileUrl"
      :headers="headers"
      :accept="fileAccept"
      :disabled="disabled || uploading"
      :show-file-list="false"
      v-bind="customUploadBind"
      :before-upload="handleBeforeUpload"
      :on-progress="handleUploadProgress"
      :on-success="handleUploadSuccess"
      :on-error="handleUploadError"
    >
      <div v-if="showFileCard" class="reupload-text">重新上传</div>
      <div v-else class="upload-drag-content">
        <img src="@/assets/images/upload-folder.png" class="upload-drag-icon" />
        <div class="upload-text">{{ dragText }}</div>
        <div class="upload-tip">{{ displayTip }}</div>
      </div>
    </el-upload>

    <!-- 文件预览弹窗：统一走 FileViewer（pdf/office/图片在线预览，不支持类型展示占位） -->
    <FileViewer v-model="previewVisible" :file-url="previewUrl" :file-name="displayFileName" :oss-id="previewOssId" show-download />
  </div>
</template>

<script lang="ts" setup name="DragFileUpload">
import type { UploadProps, UploadRawFile, UploadRequestOptions } from 'element-plus';
import { ElMessage } from 'element-plus';
import { globalHeaders } from '@/utils/request';
import FileViewer from '@/components/FileViewer/index.vue';
import type { DragFileUploadHttpRequest, DragFileUploadResult } from './types';

const props = withDefaults(
  defineProps<{
    /** 允许的文件后缀（不含点） */
    fileType?: string[];
    /** 单文件大小上限，单位 MB */
    fileSize?: number;
    /** 回显文件名（编辑态由后端返回） */
    fileName?: string;
    /** 回显文件预览地址（编辑态由后端返回） */
    fileUrl?: string;
    /** 上传接口地址，默认公共 OSS 上传；传入 httpRequest 时仅作占位 */
    action?: string;
    /** 自定义上传（业务 OSS 等），传入后走此通道而非默认 action */
    httpRequest?: DragFileUploadHttpRequest;
    /** 拖拽区主文案 */
    dragText?: string;
    /** 自定义底部提示；不传则按格式与大小自动生成 */
    tip?: string;
    /** 禁用上传与删除 */
    disabled?: boolean;
  }>(),
  {
    fileType: () => ['doc', 'docx', 'pdf', 'csr'],
    fileSize: 10,
    fileName: '',
    fileUrl: '',
    action: '',
    httpRequest: undefined,
    dragText: '点击或将文件拖拽到这里上传',
    tip: '',
    disabled: false
  }
);

const emit = defineEmits<{
  uploaded: [data: DragFileUploadResult];
  removed: [];
}>();
/** v-model 绑定 ossId */
const modelValue = defineModel<string>({ default: '' });
const uploadFileUrl = computed(() => props.action || `${import.meta.env.VITE_APP_BASE_API}/resource/oss/upload`);
const headers = globalHeaders();
const uploading = ref(false);
const uploadPercent = ref(0);
const uploadedFileName = ref('');
const uploadedFileUrl = ref('');
// 当前会话选中文件的名称与字节数，回显的历史文件拿不到大小
const selectedFileName = ref('');
const selectedFileBytes = ref(0);
const fileAccept = computed(() => props.fileType.map((type) => `.${type}`).join(','));
// 拖拽区提示文案：优先用 tip，否则按格式与大小自动生成
const displayTip = computed(() => props.tip || `只能上传${props.fileType.join('/')}文件,且不超过${props.fileSize}MB`);
// 上传中或已有文件时展示文件卡片，拖拽区退化为「重新上传」按钮
const showFileCard = computed(() => uploading.value || !!modelValue.value);
// 上传结束后统一展示为满进度，避免回显场景进度条为空
const progressPercent = computed(() => (uploading.value ? uploadPercent.value : 100));
// 仅在传入 httpRequest 时绑定，避免 undefined 覆盖 Element Plus 默认上传
const customUploadBind = computed(() => (props.httpRequest ? { httpRequest: handleCustomHttpRequest } : {}));

const previewUrl = computed(() => {
  if (uploadedFileUrl.value) return uploadedFileUrl.value;
  if (props.fileUrl) return props.fileUrl;
  if (/^https?:\/\//i.test(modelValue.value)) return modelValue.value;
  if (modelValue.value) return `${import.meta.env.VITE_APP_BASE_API}/resource/oss/download/${modelValue.value}`;
  return '';
});

// 预览弹窗显隐
const previewVisible = ref(false);
// FileViewer 优先用 ossId 鉴权拉流；modelValue 为直链时不作为 ossId 使用
const previewOssId = computed(() => (/^https?:\/\//i.test(modelValue.value) ? '' : modelValue.value));
// 仅上传完成且存在可用地址时允许点击预览，上传中点击不响应
const canPreview = computed(() => !uploading.value && !!previewUrl.value);

const handlePreview = () => {
  if (!canPreview.value) return;
  previewVisible.value = true;
};

const displayFileName = computed(() => {
  if (uploadedFileName.value) return uploadedFileName.value;
  if (selectedFileName.value) return selectedFileName.value;
  if (props.fileName) return props.fileName;
  if (props.fileUrl) return getFileName(props.fileUrl);
  if (/^https?:\/\//i.test(modelValue.value)) return getFileName(modelValue.value);
  return '已上传文件';
});

const displayFileSize = computed(() => {
  if (!selectedFileBytes.value) return '';
  const kbSize = selectedFileBytes.value / 1024;
  return kbSize < 1024 ? `${Math.ceil(kbSize)}KB` : `${(kbSize / 1024).toFixed(1)}MB`;
});

const getFileName = (url: string) => {
  const name = url.split('/').pop()?.split('?')[0];
  return name ? decodeURIComponent(name) : '已上传文件';
};

const handleBeforeUpload = (file: UploadRawFile) => {
  const fileExtension = file.name.split('.').pop()?.toLowerCase() || '';
  if (!props.fileType.includes(fileExtension)) {
    ElMessage.error(`文件格式不正确，请上传${props.fileType.join('/')}格式文件`);
    return false;
  }
  if (file.size / 1024 / 1024 >= props.fileSize) {
    ElMessage.error(`上传文件大小不能超过 ${props.fileSize} MB`);
    return false;
  }
  selectedFileName.value = file.name;
  selectedFileBytes.value = file.size;
  uploadPercent.value = 0;
  uploading.value = true;
  return true;
};

const handleUploadProgress: UploadProps['onProgress'] = (event) => {
  uploadPercent.value = Math.round(event.percent || 0);
};

/** 写入上传成功结果并回传业务侧 */
const applyUploadSuccess = (data: DragFileUploadResult) => {
  const fileName = data.fileName || (data as any).name || selectedFileName.value || '已上传文件';
  const url = data.url || '';
  const ossId = String(data.ossId ?? '');
  uploadPercent.value = 100;
  uploadedFileName.value = fileName;
  uploadedFileUrl.value = url;
  selectedFileBytes.value = Number(data.fileSize ?? data.size ?? selectedFileBytes.value) || 0;
  modelValue.value = ossId;
  uploading.value = false;
  emit('uploaded', { ...data, fileName, url, ossId });
};

/** 自定义上传：适配业务 OSS 等非标准接口 */
const handleCustomHttpRequest = async (options: UploadRequestOptions) => {
  if (!props.httpRequest) return;
  try {
    const data = await props.httpRequest({
      file: options.file as File,
      onProgress: (percent) => {
        uploadPercent.value = Math.min(99, Math.max(0, Math.round(percent)));
      }
    });
    if (!data?.ossId) {
      throw new Error('上传文件失败');
    }
    applyUploadSuccess(data);
    options.onSuccess?.(data as any);
  } catch (err: any) {
    uploading.value = false;
    uploadPercent.value = 0;
    selectedFileName.value = '';
    selectedFileBytes.value = 0;
    ElMessage.error(err?.message || '上传文件失败');
    options.onError?.(err);
  }
};

const handleUploadSuccess: UploadProps['onSuccess'] = (res) => {
  // 自定义上传已在 httpRequest 内处理成功态
  if (props.httpRequest) return;
  uploading.value = false;
  if (res.code !== 200) {
    selectedFileName.value = '';
    selectedFileBytes.value = 0;
    ElMessage.error(res.msg || '上传文件失败');
    return;
  }
  applyUploadSuccess(res.data);
};

const handleUploadError: UploadProps['onError'] = () => {
  if (props.httpRequest) return;
  uploading.value = false;
  uploadPercent.value = 0;
  selectedFileName.value = '';
  selectedFileBytes.value = 0;
  ElMessage.error('上传文件失败');
};

// 删除已上传文件：只清空表单引用，不调用 OSS 删除接口，避免表单未保存就销毁线上文件
const handleRemove = () => {
  uploadedFileName.value = '';
  uploadedFileUrl.value = '';
  selectedFileName.value = '';
  selectedFileBytes.value = 0;
  uploadPercent.value = 0;
  modelValue.value = '';
  emit('removed');
};
</script>

<style lang="scss" scoped>
.drag-file-upload {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
  width: 100%;
  max-width: 632px;
}

.file-card {
  width: 100%;
  padding: 12px 16px;
  border-radius: 8px;
  background: #fafafa;
}

.file-card-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

// 上传完成后卡片可点击预览，悬停时文件名高亮提示
.file-card-info.is-clickable {
  cursor: pointer;

  &:hover .file-name {
    color: var(--el-color-primary);
  }
}

.file-icon {
  width: 36px;
  height: 36px;
  flex: none;
  object-fit: contain;
}

.file-meta {
  flex: 1;
  min-width: 0;
}

.file-name {
  display: block;
  max-width: 100%;
  overflow: hidden;
  color: #111;
  font-size: 14px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.file-size {
  margin-top: 2px;
  color: #999;
  font-size: 12px;
  line-height: 17px;
}

.file-remove {
  flex: none;
  color: #606266;
  cursor: pointer;

  &:hover {
    color: var(--el-color-danger);
  }
}

.file-card-progress {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
}

.file-progress {
  flex: 1;
  min-width: 0;
}

.file-status {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex: none;
  color: #606266;
  font-size: 12px;
  white-space: nowrap;
}

.file-status-icon {
  color: #52c41a;
}

.file-upload {
  width: 100%;

  :deep(.el-upload) {
    width: 100%;
  }

  :deep(.el-upload-dragger) {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 162px;
    border: 1px dashed #d8d8d8;
    border-radius: 8px;
    background-color: #fafafa;
  }

  :deep(.el-upload-dragger:hover) {
    border-color: var(--el-color-primary);
    background-color: color-mix(in srgb, var(--el-color-primary) 5%, transparent);
  }
}

// 已有文件时拖拽区收成一条「重新上传」按钮，仍支持点击与拖拽替换
.file-upload.is-uploaded {
  :deep(.el-upload-dragger) {
    box-sizing: border-box;
    height: 40px;
    padding: 0;
    border: 1px solid #d8d8d8;
  }
}

.reupload-text {
  color: #333;
  font-size: 14px;
  line-height: 20px;
}

.upload-drag-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.upload-drag-icon {
  width: 48px;
  height: 48px;
  margin-bottom: 12px;
  object-fit: contain;
}

.upload-text {
  color: #111;
  font-size: 16px;
  line-height: 22px;
}

.upload-tip {
  margin-top: 8px;
  color: #999;
  font-size: 12px;
  line-height: 1.4;
}
</style>
