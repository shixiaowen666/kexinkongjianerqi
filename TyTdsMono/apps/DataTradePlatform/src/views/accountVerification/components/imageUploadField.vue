<!--
  标题：      imageUploadField.vue
  功能：      证件/证照图片上传
  说明：      个人证件正反面、企业营业执照与法人证件等图片字段共用。
                 对应步骤：个人第 2 步 certFrontUrl/certBackUrl；企业第 2 步 businessLicenseFile/idFrontFile/idBackFile。
                 关键依赖：utils/fileUpload（图片校验、OSS 上传、ossId → 预览 URL）。
                 业务规则：v-model 存 ossId 字符串（兼容历史草稿直接存 url）；variant 控制占位图样式。
  开发信息：   Created by 郭旭东 2026-07-01；注释补充 2026-07-27
  当前版本：   1.1
  修改记录：
  修改人：       沈鑫
    -  2026-11-10：图片预览由 el-dialog 弹窗改为 el-image 内置大图预览（el-image-viewer），移除弹窗逻辑
-->
<template>
  <div v-loading="uploading || resolvingPreview" class="image-upload-field">
    <el-upload
      v-if="!modelValue"
      action="#"
      :auto-upload="false"
      :show-file-list="false"
      :accept="accept"
      :disabled="uploading"
      class="image-upload-field__uploader"
      @change="handleChange"
    >
      <div v-if="variant === 'license'" class="image-upload-field__placeholder image-upload-field__placeholder--license">
        <el-icon class="image-upload-field__plus-icon"><Plus /></el-icon>
        <span>上传图片</span>
      </div>
      <div v-else class="image-upload-field__placeholder" :class="`image-upload-field__placeholder--${variant}`" />
    </el-upload>

    <div v-else class="image-upload-field__preview">
      <!-- 点击放大镜图标触发 el-image 内置大图预览（preview-src-list），替代原弹窗预览 -->
      <el-image
        v-if="previewUrl"
        ref="previewImageRef"
        class="image-upload-field__image"
        :src="previewUrl"
        :alt="previewAlt"
        :preview-src-list="[previewUrl]"
        preview-teleported
        fit="cover"
        hide-on-click-modal
      />
      <div class="image-upload-field__actions">
        <span class="image-upload-field__action" title="预览" @click.stop="handlePreview">
          <el-icon><ZoomIn /></el-icon>
        </span>
        <span class="image-upload-field__action" title="删除" @click.stop="handleRemove">
          <el-icon><Delete /></el-icon>
        </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Delete, Plus, ZoomIn } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';
import type { ElImage, UploadFile } from 'element-plus';
import { isPreviewableFileUrl, resolveOssPreviewUrl, uploadVerificationImageFile, validateImageFile } from '@/utils/accountVerification/fileUpload';

const props = withDefaults(
  defineProps<{
    /** 表单值：OSS 文件 ID；草稿回填可能为完整 http(s) url */
    modelValue: string;
    /** id-front/id-back 用证件示意底图，license 为营业执照上传样式 */
    variant?: 'id-front' | 'id-back' | 'license';
    accept?: string;
    previewAlt?: string;
  }>(),
  {
    variant: 'license',
    accept: '.jpg,.jpeg,.png',
    previewAlt: '图片预览'
  }
);

const emit = defineEmits<{
  'update:modelValue': [value: string];
}>();

const uploading = ref(false);
const resolvingPreview = ref(false);
const previewUrl = ref('');
/** el-image 组件实例，用于放大镜按钮程序化触发内置大图预览 */
const previewImageRef = ref<InstanceType<typeof ElImage>>();

/** value 为 url 则直接预览；为 ossId 则异步 resolveOssPreviewUrl */
const syncPreviewUrl = async (value: string) => {
  if (!value) {
    previewUrl.value = '';
    return;
  }
  if (isPreviewableFileUrl(value)) {
    previewUrl.value = value;
    return;
  }

  resolvingPreview.value = true;
  try {
    previewUrl.value = await resolveOssPreviewUrl(value);
  } catch {
    previewUrl.value = '';
  } finally {
    resolvingPreview.value = false;
  }
};

watch(
  () => props.modelValue,
  (value) => {
    syncPreviewUrl(value);
  },
  { immediate: true }
);

const handleChange = async (uploadFile: UploadFile) => {
  const rawFile = uploadFile.raw;
  if (!rawFile || !validateImageFile(rawFile) || uploading.value) {
    return;
  }

  uploading.value = true;
  try {
    const uploaded = await uploadVerificationImageFile(rawFile);
    previewUrl.value = uploaded.url;
    emit('update:modelValue', uploaded.ossId);
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '图片上传失败');
  } finally {
    uploading.value = false;
  }
};

/** 放大镜按钮：模拟点击 el-image 内部 img 触发其内置 el-image-viewer 大图预览 */
const handlePreview = () => {
  if (!previewUrl.value) {
    return;
  }
  // el-image 未暴露命令式打开预览的 API，且点击监听绑定在内部 <img> 上（根元素无效），故模拟点击内层 img
  const imgEl = (previewImageRef.value?.$el as HTMLElement | undefined)?.querySelector('img');
  imgEl?.click();
};

const handleRemove = () => {
  previewUrl.value = '';
  emit('update:modelValue', '');
};
</script>

<style lang="scss" scoped>
.image-upload-field {
  min-height: 104px;

  &__uploader {
    :deep(.el-upload) {
      display: block;
    }
  }

  &__placeholder,
  &__preview {
    position: relative;
    width: 176px;
    height: 104px;
    border-radius: 6px;
    overflow: hidden;
  }

  &__placeholder {
    cursor: pointer;
    background-color: #f5f7fa;
    background-repeat: no-repeat;
    background-position: center;
    background-size: 100% 100%;

    &--id-front {
      background-image: url('@/assets/images/IDCard1.png');
    }

    &--id-back {
      background-image: url('@/assets/images/IDCard2.png');
    }

    &--license {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      background-image: none;
    }
  }

  &__plus-icon {
    margin-bottom: 8px;
    color: #909399;
    font-size: 24px;
  }

  &__placeholder--license span {
    color: #606266;
    font-size: 12px;
    line-height: 20px;
  }

  &__image {
    width: 176px;
    height: 104px;
    border-radius: 6px;
    overflow: hidden;
    cursor: zoom-in;
  }

  &__actions {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 16px;
    border-radius: 6px;
    background: rgb(0 0 0 / 50%);
    opacity: 0;
    transition: opacity 0.2s;
  }

  &__preview:hover &__actions {
    opacity: 1;
  }

  &__action {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    color: #fff;
    font-size: 16px;
    cursor: pointer;

    &:hover {
      background: rgb(255 255 255 / 20%);
    }
  }
}
</style>
