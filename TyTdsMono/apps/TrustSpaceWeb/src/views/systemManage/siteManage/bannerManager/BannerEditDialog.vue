<!--
  标题：         Banner 编辑弹窗
  功能：         编辑 Banner 信息,包含标题、图片、跳转链接、排序和状态
  说明：         图片支持 jpg/png/jpeg 格式,最大 10MB;标题和图片必填;跳转链接需要 URL 格式校验
  当前版本：     1.1
  创建信息：     Created by 李杰 on 2026-06-24
  修改记录：
  修改人：        李杰
    - 2026-06-24：新增 Banner 编辑弹窗与表单验证
    - 2026-06-24：优化上传区域,参考数据产权登记系统设计
    - 2026-06-24：新增跳转链接字段和URL格式验证
  修改人：        沈鑫
    - 2026-11-18：弹窗标题区分新增与编辑场景（按 bannerId 动态展示）
    - 2026-11-23：Logo 预览改用 el-image，新增放大镜按钮全屏查看大图（点击图片仍为重新上传）
-->
<template>
  <el-dialog v-model="visible" :title="dialogTitle" width="680px" append-to-body destroy-on-close class="banner-edit-dialog">
    <el-form ref="formRef" :model="form" :rules="rules" class="banner-form">
      <el-form-item label="标题" prop="title" label-width="78px">
        <el-input v-model="form.title" maxlength="100" placeholder="请输入标题" show-word-limit />
      </el-form-item>

      <div class="upload-field">
        <div class="upload-label"><span class="upload-required">*</span>Logo</div>
        <div class="upload-body">
          <el-form-item prop="logoUrl" class="upload-form-item" label-width="0">
            <div class="upload-wrapper">
              <el-upload
                class="logo-upload"
                action="#"
                drag
                :auto-upload="false"
                :show-file-list="false"
                :on-change="handleLogoChange"
                accept=".jpg,.jpeg,.png"
              >
                <div v-if="form.logoUrl" class="upload-preview-box">
                  <el-image :src="previewUrl" alt="logo preview" fit="contain" class="upload-preview" />
                  <span class="upload-preview-zoom" title="查看大图" @click.stop="logoPreviewVisible = true">
                    <el-icon><ZoomIn /></el-icon>
                  </span>
                </div>
                <template v-else>
                  <div class="upload-drag-content">
                    <img src="@/assets/icons/svg/upload-folder.png" class="upload-drag-icon" />
                    <div class="upload-text">点击或将文件拖拽到这里上传</div>
                    <div class="upload-tip">只能上传jpg/png/jpeg文件,且不超过10MB</div>
                  </div>
                </template>
              </el-upload>
            </div>
          </el-form-item>
        </div>
      </div>

      <el-form-item label="跳转链接" prop="jumpUrl" label-width="78px">
        <el-input v-model="form.jumpUrl" maxlength="200" placeholder="请输入跳转链接" />
      </el-form-item>

      <el-form-item label="排序" prop="sortOrder" label-width="78px">
        <el-input-number v-model="form.sortOrder" :min="0" controls-position="right" placeholder="请输入排序" />
      </el-form-item>

      <el-form-item label="状态" prop="status" label-width="78px">
        <el-switch v-model="form.status" active-value="1" inactive-value="0" />
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain @click="close">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="submitForm">确定</el-button>
      </div>
    </template>

    <!-- Logo 大图预览：使用 el-image 内置查看器全屏查看 -->
    <el-image-viewer v-if="logoPreviewVisible" :url-list="[previewUrl]" :hide-on-click-modal="true" teleported @close="logoPreviewVisible = false" />
  </el-dialog>
</template>

<script lang="ts" setup name="BannerEditDialog">
import { reactive, ref, computed } from 'vue';
import { ElMessage, FormInstance, FormRules, ElImageViewer } from 'element-plus';
import { postBannerManage, putBannerManage, getBannerManageDetail } from '@/api/systemManage/bannerManage';
import type { BannerManageForm } from '@/api/systemManage/bannerManage/types';
import { uploadFileToLocal } from '@/api/common/upload';

const emit = defineEmits<{
  success: [];
}>();

// 上传地址(根据实际项目配置)
const uploadAction = import.meta.env.VITE_APP_BASE_API + '/common/upload';

const urlRegExp = /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([/\w .-]*)*\/?$/;

const initForm = (): BannerManageForm => ({
  bannerId: undefined,
  title: '',
  logoUrl: '',
  jumpUrl: '',
  sortOrder: 0,
  status: '1'
});

const visible = ref(false);
const submitLoading = ref(false);
const formRef = ref<FormInstance>();
const uploadRef = ref();
/** Logo 大图预览显隐（el-image-viewer 全屏查看，不影响上传触发区的点击重传） */
const logoPreviewVisible = ref(false);
const form = reactive<BannerManageForm>(initForm());
// ✅ 用于存储上传后的预览URL（区别于logoUrl中的ossId）
const previewImageUrl = ref<string>('');

const validateUrl = (_rule: any, value: string, callback: (error?: Error) => void) => {
  if (!value) {
    callback();
    return;
  }
  if (!urlRegExp.test(value)) {
    callback(new Error('请输入正确的 URL 地址'));
    return;
  }
  callback();
};

// 弹窗标题：有 bannerId 为编辑场景，否则为新增场景
const dialogTitle = computed(() => (form.bannerId ? '编辑Banner' : '新增Banner'));

// ✅ 计算属性：根据ossId生成图片预览URL
const previewUrl = computed(() => {
  // 优先使用上传后的预览URL
  if (previewImageUrl.value) return previewImageUrl.value;

  if (!form.logoUrl) return '';
  // 如果已经是完整URL,直接返回
  if (form.logoUrl.startsWith('http://') || form.logoUrl.startsWith('https://')) {
    return form.logoUrl;
  }
  // 拼接OSS预览URL
  return `${import.meta.env.VITE_APP_BASE_API}/resource/oss/preview/local/${form.logoUrl}`;
});

const rules: FormRules = {
  title: [{ required: true, message: '请输入标题', trigger: 'blur' }],
  logoUrl: [{ required: true, message: '请上传Logo', trigger: 'change' }],
  jumpUrl: [{ validator: validateUrl, trigger: 'blur' }]
};

// 打开弹窗
const open = async (row?: { bannerId: number }) => {
  Object.assign(form, initForm());
  previewImageUrl.value = ''; // 清空预览URL

  if (row?.bannerId) {
    try {
      const result = await getBannerManageDetail(row.bannerId);

      if (result.data) {
        Object.assign(form, result.data);
      } else {
        // 兼容直接返回数据的情况
        Object.assign(form, result);
      }
    } catch (error) {
      console.error('获取Banner详情失败:', error);
      ElMessage.error('获取Banner详情失败');
    }
  }

  visible.value = true;
  formRef.value?.clearValidate();
};

// 关闭弹窗
const close = () => {
  visible.value = false;
};

// 图片上传处理(真实上传到服务器)
const handleLogoChange = async (uploadFile: any) => {
  const file = uploadFile.raw;
  if (!file) return;

  // 前端校验
  const isValidType = ['image/jpeg', 'image/jpg', 'image/png'].includes(file.type);
  const isLt10M = file.size / 1024 / 1024 < 10;

  if (!isValidType) {
    ElMessage.error('Logo只支持 jpg/png/jpeg 格式');
    return;
  }
  if (!isLt10M) {
    ElMessage.error('Logo大小不能超过 10MB');
    return;
  }

  // 上传到服务器
  try {
    const loadingMsg = ElMessage({
      message: '正在上传图片...',
      type: 'info',
      duration: 0
    });

    const result = await uploadFileToLocal(file);
    loadingMsg.close();

    // 根据返回结构取值
    const uploadData = result.data || result;

    if (uploadData.ossId && uploadData.url) {
      // 保存ossId到logoUrl字段（用于提交给后端）
      form.logoUrl = uploadData.ossId;
      // 保存url到previewImageUrl（用于即时预览）
      previewImageUrl.value = uploadData.url;
      formRef.value?.validateField('logoUrl');
      ElMessage.success('图片上传成功');
    } else {
      ElMessage.error('图片上传失败:未返回完整数据');
    }
  } catch (error) {
    console.error('图片上传失败:', error);
    ElMessage.error('图片上传失败');
  }
};

// 保存表单
const submitForm = () => {
  formRef.value?.validate(async (valid) => {
    if (!valid) return;

    submitLoading.value = true;
    try {
      if (form.bannerId) {
        await putBannerManage(form);
      } else {
        await postBannerManage(form);
      }
      ElMessage.success('保存成功');
      emit('success');
      visible.value = false;
    } catch (error) {
      console.error('保存失败:', error);
    } finally {
      submitLoading.value = false;
    }
  });
};

defineExpose({
  open,
  close
});
</script>

<style lang="scss" scoped>
.banner-edit-dialog {
  :deep(.el-dialog__header) {
    padding: 16px 20px;
    background-color: #fafafa;
  }

  :deep(.el-dialog__body) {
    padding: 24px 20px;
  }

  :deep(.el-dialog__footer) {
    padding: 16px 20px;
    border-top: 1px solid #e5e7eb;
  }
}

.banner-form {
  :deep(.el-form-item) {
    margin-bottom: 16px;
  }

  :deep(.el-form-item__label) {
    text-align: left;
    justify-content: flex-start;
  }

  :deep(.el-input__inner) {
    text-align: left;
  }

  :deep(.el-form-item__content) {
    margin-left: 0 !important;
  }

  :deep(.el-input-number) {
    width: 100%;
  }

  :deep(.el-input-number__decrease),
  :deep(.el-input-number__increase) {
    border: none;
  }
}

.upload-field {
  margin-bottom: 16px;
}

.upload-body {
  margin-left: 0;
}

.upload-label {
  margin-bottom: 8px;
  color: #606266;
  font-size: 14px;
  line-height: 32px;
}

.upload-required {
  color: #f56c6c;
  margin-right: 4px;
}

.upload-form-item {
  margin-bottom: 0;

  :deep(.el-form-item__content) {
    line-height: normal;
  }
}

.upload-wrapper {
  width: 100%;
}

.logo-upload {
  width: 100%;

  :deep(.el-upload) {
    width: 100%;
  }

  :deep(.el-upload-dragger) {
    width: 632px;
    height: 162px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    border: 1px dashed #d8d8d8;
    border-radius: 8px;
    background-color: #fafafa;
  }

  :deep(.el-upload-dragger:hover) {
    background-color: color-mix(in srgb, var(--el-color-primary) 5%, transparent);
    border-color: var(--el-color-primary);
  }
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

/* 已上传 Logo 预览区：el-image 展示 + 右上角放大镜全屏查看 */
.upload-preview-box {
  position: relative;
  width: 100%;
  height: 100%;
}

.upload-preview {
  width: 100%;
  height: 100%;
  border-radius: 8px;
}

.upload-preview-zoom {
  position: absolute;
  top: 8px;
  right: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  color: #fff;
  cursor: pointer;
  background: rgb(0 0 0 / 45%);
  border-radius: 50%;

  &:hover {
    background: rgb(0 0 0 / 65%);
  }
}

.dialog-footer {
  display: flex;
  justify-content: center;
  gap: 16px;
}
</style>
