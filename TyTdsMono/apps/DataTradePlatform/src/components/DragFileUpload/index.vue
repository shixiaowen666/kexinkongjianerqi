<!--
  标题：         DragFileUpload 拖拽文件上传
  功能：         拖拽/点击上传文件，支持单文件与多文件；上传后展示文件卡片（名称、大小、进度、删除）
  说明：         v-model 绑定 ossId（多文件为逗号分隔）；默认走 /resource/oss/upload，可通过 action 覆盖
  当前版本：     1.2
  创建信息：     Created by 曹奇虎 on 2026-08-04
  修改记录：
  修改人：        曹奇虎
    - 2026-08-04：由 businessNode 私有组件 BusinessNodeUpload 提升为全局公共组件
  修改人：        黄斌斌
    - 2026-08-04：支持多文件上传（limit），默认 limit=1 保持兼容
  修改人：        XXX
    - 2026-08-05：修复重新上传/删除后再上传误报「超出上传个数限制」，同步清理 el-upload 内部文件列表
  修改人：        曹奇虎
    - 2026-09-14：上传成功后点击文件卡片改用 FileViewer 弹窗预览，替代新窗口打开链接
    - 2026-09-17：空态拖拽区高度由 278px 改为 162px
  修改人：        yaolei
    - 2026-12-04：可选 autoUpload（默认 true，与历史一致）；为 false 时不走 OSS、通过 file-change 回传原始 File
    - 2026-12-11：仅选文件模式下清空内部 ready 列表，重新选择不再误报超出 limit
-->
<template>
  <div class="drag-file-upload">
    <div v-for="item in fileItems" :key="item.uid" class="file-card">
      <div class="file-card-info" :class="{ 'is-clickable': canPreview(item) }" @click="handlePreview(item)">
        <img src="@/assets/images/fileCompile.png" class="file-icon" alt="file" />
        <div class="file-meta">
          <div class="file-name" :title="item.fileName || '已上传文件'">{{ item.fileName || '已上传文件' }}</div>
          <div v-if="formatFileSize(item.size)" class="file-size">{{ formatFileSize(item.size) }}</div>
        </div>
        <el-icon v-if="!disabled && !item.uploading" class="file-remove" title="删除" @click.stop="handleRemove(item.uid)">
          <Delete />
        </el-icon>
      </div>
      <div v-if="autoUpload" class="file-card-progress">
        <el-progress class="file-progress" :percentage="item.uploading ? item.percent : 100" :show-text="false" :stroke-width="6" />
        <span class="file-status">
          <el-icon v-if="!item.uploading" class="file-status-icon">
            <CircleCheckFilled />
          </el-icon>
          {{ item.uploading ? '上传中' : '已完成' }}
        </span>
      </div>
    </div>

    <el-upload
      v-if="showUploader"
      ref="uploadRef"
      class="file-upload"
      :class="{ 'is-uploaded': fileItems.length > 0 }"
      drag
      :multiple="isMultiple"
      :limit="limit"
      :action="uploadFileUrl"
      :headers="headers"
      :accept="fileAccept"
      :disabled="disabled || hasUploading"
      :show-file-list="false"
      :auto-upload="autoUpload"
      :on-change="handleChange"
      :before-upload="handleBeforeUpload"
      :on-progress="handleUploadProgress"
      :on-success="handleUploadSuccess"
      :on-error="handleUploadError"
      :on-exceed="handleExceed"
    >
      <div v-if="fileItems.length" class="reupload-text">{{ uploaderActionText }}</div>
      <div v-else class="upload-drag-content">
        <img src="@/assets/images/upload-folder.png" class="upload-drag-icon" />
        <div class="upload-text">{{ dragText }}</div>
        <div class="upload-tip">{{ uploadTip }}</div>
      </div>
    </el-upload>

    <!-- 文件预览弹窗：统一走 FileViewer（pdf/office/图片在线预览，不支持类型展示占位） -->
    <FileViewer v-model="previewVisible" :file-url="previewFileUrl" :file-name="previewFileName" :oss-id="previewOssId" show-download />
  </div>
</template>

<script lang="ts" setup name="DragFileUpload">
import type { UploadFile, UploadInstance, UploadProps, UploadRawFile } from 'element-plus';
import { ElMessage } from 'element-plus';
import { computed, nextTick, ref, watch } from 'vue';
import { globalHeaders } from '@/utils/request';
import FileViewer from '@/components/FileViewer/index.vue';
import type { DragFileUploadItem, DragFileUploadResult } from './types';

const props = withDefaults(
  defineProps<{
    /** 允许的文件后缀（不含点） */
    fileType?: string[];
    /** 单文件大小上限，单位 MB */
    fileSize?: number;
    /** 最多上传个数，默认 1（单文件兼容） */
    limit?: number;
    /** 回显文件名（多文件用逗号分隔） */
    fileName?: string;
    /** 回显文件预览地址（多文件用逗号分隔） */
    fileUrl?: string;
    /** 上传接口地址，默认公共 OSS 上传 */
    action?: string;
    /** 拖拽区主文案 */
    dragText?: string;
    /** 禁用上传与删除 */
    disabled?: boolean;
    /**
     * 选择后是否自动上传 OSS，默认 true（与历史行为一致）。
     * 为 false 时不请求上传接口，仅展示文件卡片并通过 file-change 回传原始 File。
     */
    autoUpload?: boolean;
  }>(),
  {
    fileType: () => ['doc', 'docx', 'pdf', 'csr'],
    fileSize: 10,
    limit: 1,
    fileName: '',
    fileUrl: '',
    action: '',
    dragText: '点击或将文件拖拽到这里上传',
    disabled: false,
    autoUpload: true
  }
);

const emit = defineEmits<{
  uploaded: [data: DragFileUploadResult];
  /** 删除单个文件时回传被删文件信息；清空时无参数 */
  removed: [data?: DragFileUploadResult];
  /** autoUpload=false 时，选择文件后回传原始 File（业务自行提交） */
  'file-change': [file: UploadRawFile];
}>();

/** v-model 绑定 ossId；多文件为逗号分隔 */
const modelValue = defineModel<string>({ default: '' });

const uploadFileUrl = computed(() => props.action || `${import.meta.env.VITE_APP_BASE_API}/resource/oss/upload`);
const headers = globalHeaders();
const uploadRef = ref<UploadInstance>();
const fileItems = ref<DragFileUploadItem[]>([]);
const isSyncingFromModel = ref(false);

/**
 * 清空 el-upload 内部已结束的文件记录
 * 组件用自维护的 fileItems 渲染卡片（show-file-list=false），
 * 内部列表只增不减会把 limit 名额占满，导致重新上传/删除后再上传误触发 on-exceed。
 * 注意：必须显式传入 status 为 ['success','fail']，只清理已结束的记录。
 * el-upload 的 clearFiles() 默认会连同 status='uploading' 一起清空，
 * 而成功后其内部 handleSuccess 会按 uid 在列表中查找文件，查不到就不再回调 onSuccess，
 * 导致并发上传时后续文件永远停留在「上传中」，整个上传区被禁用（卡住）。
 */
const clearInnerFiles = () => {
  if (!props.autoUpload) {
    // 仅选文件时内部状态是 ready，不能只清 success/fail，否则「重新选择」会触发 on-exceed
    uploadRef.value?.clearFiles();
    nextTick(() => uploadRef.value?.clearFiles());
    return;
  }
  // 自动上传路径保持原逻辑：只清已结束项，且放到 nextTick，避免并发上传卡住
  nextTick(() => uploadRef.value?.clearFiles(['success', 'fail']));
};

const isMultiple = computed(() => props.limit > 1);
const hasUploading = computed(() => fileItems.value.some((item) => item.uploading));
const doneCount = computed(() => fileItems.value.filter((item) => item.ossId && !item.uploading).length);
const isLimitReached = computed(() => doneCount.value >= props.limit && !hasUploading.value);
const showUploader = computed(() => !props.disabled && (props.limit === 1 || !isLimitReached.value));
const uploaderActionText = computed(() => {
  if (props.limit !== 1) return '继续添加';
  return props.autoUpload ? '重新上传' : '重新选择';
});
const fileAccept = computed(() => props.fileType.map((type) => `.${type}`).join(','));
const uploadTip = computed(() => {
  const typeText = `只能上传${props.fileType.join('/')}文件,且不超过${props.fileSize}MB`;
  return props.limit > 1 ? `${typeText}，最多${props.limit}个` : typeText;
});

const parseCsv = (value?: string) =>
  (value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

const formatFileSize = (bytes?: number) => {
  if (!bytes) return '';
  const kbSize = bytes / 1024;
  return kbSize < 1024 ? `${Math.ceil(kbSize)}KB` : `${(kbSize / 1024).toFixed(1)}MB`;
};

const getPreviewUrl = (item: DragFileUploadItem) => {
  if (item.url) return item.url;
  if (/^https?:\/\//i.test(item.ossId)) return item.ossId;
  if (item.ossId) return `${import.meta.env.VITE_APP_BASE_API}/resource/oss/download/${item.ossId}`;
  return '';
};

// 预览弹窗显隐与当前预览文件信息
const previewVisible = ref(false);
const previewFileUrl = ref('');
const previewFileName = ref('');
const previewOssId = ref<string>('');

// 仅上传完成且存在可用地址的条目允许点击预览，上传中点击不响应
const canPreview = (item: DragFileUploadItem) => !item.uploading && !!getPreviewUrl(item);

const handlePreview = (item: DragFileUploadItem) => {
  if (!canPreview(item)) return;
  previewFileUrl.value = getPreviewUrl(item);
  previewFileName.value = item.fileName || '已上传文件';
  // FileViewer 优先用 ossId 鉴权拉流；ossId 为直链时不作为 ossId 使用
  previewOssId.value = /^https?:\/\//i.test(item.ossId) ? '' : item.ossId;
  previewVisible.value = true;
};

const syncModelValue = () => {
  isSyncingFromModel.value = true;
  modelValue.value = fileItems.value
    .filter((item) => item.ossId && !item.uploading)
    .map((item) => item.ossId)
    .join(',');
  nextTick(() => {
    isSyncingFromModel.value = false;
  });
};

/** 根据外部 v-model / 回显 props 重建列表（上传中不覆盖） */
const rebuildFromModel = () => {
  if (hasUploading.value || isSyncingFromModel.value) return;
  const ids = parseCsv(modelValue.value);
  const names = parseCsv(props.fileName);
  const urls = parseCsv(props.fileUrl);
  const currentIds = fileItems.value
    .filter((item) => item.ossId && !item.uploading)
    .map((item) => item.ossId)
    .join(',');
  if (currentIds === ids.join(',')) {
    return;
  }
  fileItems.value = ids.map((ossId, index) => ({
    uid: `echo-${ossId}-${index}`,
    ossId,
    fileName: names[index] || (urls[index] ? urls[index].split('/').pop()?.split('?')[0] || '已上传文件' : '已上传文件'),
    url: urls[index] || '',
    size: 0,
    uploading: false,
    percent: 100
  }));
};

watch([modelValue, () => props.fileName, () => props.fileUrl], rebuildFromModel, { immediate: true });

/** 校验类型、大小、个数（自动上传与仅选文件共用） */
const validateUploadRawFile = (file: UploadRawFile) => {
  const fileExtension = file.name.split('.').pop()?.toLowerCase() || '';
  if (!props.fileType.includes(fileExtension)) {
    ElMessage.error(`文件格式不正确，请上传${props.fileType.join('/')}格式文件`);
    return false;
  }
  if (file.size / 1024 / 1024 >= props.fileSize) {
    ElMessage.error(`上传文件大小不能超过 ${props.fileSize} MB`);
    return false;
  }
  const pendingCount = fileItems.value.filter((item) => item.uploading).length;
  const localCount = props.autoUpload ? 0 : fileItems.value.filter((item) => !item.ossId).length;
  if (props.limit > 1 && doneCount.value + pendingCount + localCount >= props.limit) {
    ElMessage.error(`最多上传 ${props.limit} 个文件`);
    return false;
  }
  return true;
};

/** autoUpload=false：只选文件、不上传 OSS */
const handleChange: UploadProps['onChange'] = (uploadFile) => {
  if (props.autoUpload) return;
  const raw = uploadFile.raw;
  if (!raw) return;
  if (!validateUploadRawFile(raw)) {
    clearInnerFiles();
    return;
  }
  if (props.limit === 1) {
    fileItems.value = [];
  }
  fileItems.value.push({
    uid: String(uploadFile.uid),
    ossId: '',
    fileName: raw.name,
    url: '',
    size: raw.size,
    uploading: false,
    percent: 0
  });
  clearInnerFiles();
  emit('file-change', raw);
};

const handleBeforeUpload = (file: UploadRawFile) => {
  if (!props.autoUpload) {
    return false;
  }
  if (!validateUploadRawFile(file)) {
    return false;
  }

  // 单文件重新上传：先移除已完成项，避免短暂出现两张卡片
  if (props.limit === 1) {
    fileItems.value = fileItems.value.filter((item) => item.uploading);
  }

  fileItems.value.push({
    uid: String(file.uid),
    ossId: '',
    fileName: file.name,
    url: '',
    size: file.size,
    uploading: true,
    percent: 0
  });
  return true;
};

const handleUploadProgress: UploadProps['onProgress'] = (event, uploadFile) => {
  const target = fileItems.value.find((item) => item.uid === String(uploadFile.uid));
  if (target) {
    target.percent = Math.round(event.percent || 0);
  }
};

const handleUploadSuccess: UploadProps['onSuccess'] = (res, uploadFile) => {
  const uid = String(uploadFile.uid);
  const index = fileItems.value.findIndex((item) => item.uid === uid);
  if (res.code !== 200) {
    if (index >= 0) {
      fileItems.value.splice(index, 1);
    }
    clearInnerFiles();
    ElMessage.error(res.msg || '上传文件失败');
    return;
  }

  // 单文件模式：成功后替换旧文件
  if (props.limit === 1) {
    fileItems.value = fileItems.value.filter((item) => item.uid === uid || item.uploading);
  }

  const nextIndex = fileItems.value.findIndex((item) => item.uid === uid);
  if (nextIndex >= 0) {
    const prev = fileItems.value[nextIndex];
    fileItems.value[nextIndex] = {
      ...prev,
      ossId: String(res.data.ossId ?? ''),
      fileName: res.data.fileName || prev.fileName,
      url: res.data.url || '',
      size: Number(res.data.fileSize ?? res.data.size ?? prev.size) || 0,
      uploading: false,
      percent: 100
    };
  }
  syncModelValue();
  clearInnerFiles();
  emit('uploaded', res.data);
};

const handleUploadError: UploadProps['onError'] = (_error, uploadFile) => {
  const uid = String((uploadFile as UploadFile).uid);
  fileItems.value = fileItems.value.filter((item) => item.uid !== uid);
  clearInnerFiles();
  ElMessage.error('上传文件失败');
};

const handleExceed: UploadProps['onExceed'] = (files) => {
  if (props.limit === 1 && !props.autoUpload) {
    const raw = files[0] as UploadRawFile | undefined;
    if (!raw) return;
    if (!validateUploadRawFile(raw)) {
      clearInnerFiles();
      return;
    }
    fileItems.value = [
      {
        uid: String(raw.uid ?? Date.now()),
        ossId: '',
        fileName: raw.name,
        url: '',
        size: raw.size,
        uploading: false,
        percent: 0
      }
    ];
    emit('file-change', raw);
    clearInnerFiles();
    return;
  }
  ElMessage.error(`最多上传 ${props.limit} 个文件`);
};

/** 删除已上传文件：只清空表单引用，不调用 OSS 删除接口 */
const handleRemove = (uid: string) => {
  const target = fileItems.value.find((item) => item.uid === uid);
  fileItems.value = fileItems.value.filter((item) => item.uid !== uid);
  syncModelValue();
  clearInnerFiles();
  if (target?.ossId) {
    emit('removed', {
      fileName: target.fileName,
      url: target.url,
      ossId: target.ossId
    });
    return;
  }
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
