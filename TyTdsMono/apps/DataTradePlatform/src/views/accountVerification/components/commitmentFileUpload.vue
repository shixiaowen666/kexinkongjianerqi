<!--
  标题：      commitmentFileUpload.vue
  功能：      承诺函/证明文件上传（Word、PDF 等）
  说明：      内部复用公共组件 DragFileUpload；对外仍暴露 UploadedDocFileValue（ossId + name + url），
                 兼容主体认证各步骤及连接器 CSR 等既有表单/校验。
  当前版本：     1.1
  开发信息：   Created by 郭旭东 2026-07-01
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-08-05
  修改内容：      底层上传改用公共 DragFileUpload，保留 UploadedDocFileValue 对外协议
-->
<template>
  <div
    class="commitment-upload-field"
    :style="{
      '--upload-box-width': `${boxWidth}px`
    }"
  >
    <drag-file-upload
      v-model="ossIdModel"
      :file-type="fileTypeList"
      :file-size="fileSize"
      :file-name="echoFileName"
      :file-url="echoFileUrl"
      :action="resolvedAction"
      :drag-text="dragText"
      @uploaded="handleUploaded"
      @removed="handleRemoved"
    />
  </div>
</template>

<script setup lang="ts" name="CommitmentFileUpload">
import { computed } from 'vue';
import type { DragFileUploadResult } from '@/components/DragFileUpload/types';
import type { UploadedDocFileValue } from '@/api/accountVerification/sharedFormTypes';
import { isUploadedDocFile } from '@/api/accountVerification/sharedFormTypes';

/** 对外仍绑定 UploadedDocFileValue，供 createUploadedDocRule / 提交逻辑使用 */
const modelValue = defineModel<UploadedDocFileValue>({ default: '' });

const props = withDefaults(
  defineProps<{
    /** 上传区最大宽度（覆盖 DragFileUpload 默认 632） */
    boxWidth?: number;
    /** 上传地址，不传默认公共 OSS；可传相对路径如 /data-trade/... */
    uploadUrl?: string;
    /** 允许后缀，默认 .doc,.docx,.pdf */
    accept?: string;
    /** 单文件大小上限 MB */
    fileSize?: number;
    /** 拖拽区主文案 */
    dragText?: string;
  }>(),
  {
    boxWidth: 632,
    accept: '.doc,.docx,.pdf',
    fileSize: 10,
    dragText: '点击或将文件拖拽到这里上传'
  }
);

/** accept → DragFileUpload.fileType（不含点） */
const fileTypeList = computed(() =>
  props.accept
    .split(',')
    .map((item) => item.trim().replace(/^\./, '').toLowerCase())
    .filter(Boolean)
);

/** 自定义上传地址：相对路径补上 BASE_API */
const resolvedAction = computed(() => {
  const url = props.uploadUrl?.trim();
  if (!url) {
    return '';
  }
  if (/^https?:\/\//i.test(url)) {
    return url;
  }
  const base = import.meta.env.VITE_APP_BASE_API || '';
  return `${base}${url.startsWith('/') ? url : `/${url}`}`;
});

/** 编辑/草稿回显文件名 */
const echoFileName = computed(() => (isUploadedDocFile(modelValue.value) ? modelValue.value.name || '' : ''));

/** 编辑/草稿回显预览地址 */
const echoFileUrl = computed(() => (isUploadedDocFile(modelValue.value) ? modelValue.value.url || '' : ''));

/**
 * 与 DragFileUpload 的 ossId 字符串双向同步。
 * 历史回填仅有 url 时，用 url 作为 model，便于组件预览链接生效。
 */
const ossIdModel = computed({
  get: () => {
    if (!isUploadedDocFile(modelValue.value)) {
      return '';
    }
    if (modelValue.value.ossId != null && modelValue.value.ossId !== '') {
      return String(modelValue.value.ossId);
    }
    return modelValue.value.url || '';
  },
  set: (ossId: string) => {
    if (!ossId) {
      modelValue.value = '';
      return;
    }
    if (isUploadedDocFile(modelValue.value) && String(modelValue.value.ossId ?? '') === ossId) {
      return;
    }
    // syncModelValue 可能早于 uploaded 事件；uploaded 回调会补全 name/url
    modelValue.value = {
      name: '已上传文件',
      url: '',
      ossId
    };
  }
});

/** 上传成功：回写完整 UploadedDocFile */
const handleUploaded = (data: DragFileUploadResult) => {
  modelValue.value = {
    name: data.fileName || '已上传文件',
    url: data.url || '',
    ossId: String(data.ossId ?? '')
  };
};

/** 删除：清空对外 model */
const handleRemoved = () => {
  modelValue.value = '';
};
</script>

<style lang="scss" scoped>
.commitment-upload-field {
  width: 100%;
  max-width: var(--upload-box-width, 632px);

  :deep(.drag-file-upload) {
    max-width: 100%;
  }
}
</style>
