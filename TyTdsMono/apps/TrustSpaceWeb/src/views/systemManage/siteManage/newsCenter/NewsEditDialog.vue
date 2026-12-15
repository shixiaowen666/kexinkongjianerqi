<!--
  标题：         新闻中心编辑弹窗
  功能：         编辑新闻中心信息,包含名称、Logo、链接、排序和状态
  说明：         Logo 支持 png/jpg/jpeg 格式,最大 10MB;名称必填;链接需要 URL 格式校验
  当前版本：     1.1
  创建信息：     Created by 李杰 on 2026-06-24
  修改记录：
  修改人：        李杰
    - 2026-06-24：新增新闻中心编辑弹窗与表单验证
    - 2026-06-24：优化上传区域,参考数据产权登记系统设计
    - 2026-07-03：对接真实 API 接口（新增、修改、详情查询）
  修改人：        沈鑫
    - 2026-11-23：Logo 预览改用 el-image，新增放大镜按钮全屏查看大图（点击图片仍为重新上传）
-->
<template>
  <el-dialog v-model="visible" :title="dialogTitle" width="680px" append-to-body destroy-on-close class="news-edit-dialog">
    <el-form ref="formRef" :model="form" :rules="rules" class="news-form">
      <el-form-item label="新闻标题" prop="centerTitle" label-width="78px">
        <el-input v-model="form.centerTitle" maxlength="100" placeholder="请输入新闻标题" show-word-limit />
      </el-form-item>

      <el-form-item label="名称" prop="centerName" label-width="78px">
        <el-input v-model="form.centerName" maxlength="50" placeholder="请输入名称" show-word-limit />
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
                  <el-image :src="previewUrl" alt="logo preview" fit="contain" class="upload-preview" @error="handleImageError" />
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
        <el-input-number v-model="form.sortOrder" :min="0" controls-position="right" placeholder="请输入排序号" />
      </el-form-item>

      <el-form-item label="状态" prop="status" label-width="78px">
        <el-switch v-model="form.status" active-value="1" inactive-value="0" />
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain @click="close">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="submitForm">保存</el-button>
      </div>
    </template>

    <!-- Logo 大图预览：使用 el-image 内置查看器全屏查看 -->
    <el-image-viewer v-if="logoPreviewVisible" :url-list="[previewUrl]" :hide-on-click-modal="true" teleported @close="logoPreviewVisible = false" />
  </el-dialog>
</template>

<script lang="ts" setup name="NewsEditDialog">
import { reactive, ref, computed } from 'vue';
import { ElMessage, FormInstance, FormRules, ElImageViewer } from 'element-plus';
import { getNewsCenterDetail, postNewsCenter, putNewsCenter } from '@/api/systemManage/newsCenter';
import type { NewsCenterForm } from '@/api/systemManage/newsCenter/types';
import { uploadFileToLocal } from '@/api/common/upload';

interface NewsForm extends NewsCenterForm {}

const emit = defineEmits<{
  success: [];
}>();

const urlRegExp = /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([/\w .-]*)*\/?$/;

const initForm = (): NewsForm => ({
  centerId: undefined,
  centerTitle: '',
  centerName: '',
  logoUrl: '',
  jumpUrl: '',
  sortOrder: 0,
  status: '1'
});

const visible = ref(false);
const submitLoading = ref(false);
const formRef = ref<FormInstance>();
const form = reactive<NewsForm>(initForm());
const isEdit = ref(false);
// ✅ 用于存储上传后的预览URL（区别于logoUrl中的ossId）
const previewImageUrl = ref<string>('');
/** Logo 大图预览显隐（el-image-viewer 全屏查看，不影响上传触发区的点击重传） */
const logoPreviewVisible = ref(false);

const dialogTitle = computed(() => (isEdit.value ? '编辑新闻' : '新增新闻'));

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
  centerTitle: [{ required: true, message: '请输入新闻标题', trigger: 'blur' }],
  centerName: [{ required: true, message: '请输入名称', trigger: 'blur' }],
  logoUrl: [{ required: true, message: '请上传 Logo', trigger: 'change' }],
  jumpUrl: [{ validator: validateUrl, trigger: 'blur' }]
};

// 打开弹窗
const open = async (row?: Record<string, any>) => {
  isEdit.value = !!row?.centerId;
  previewImageUrl.value = ''; // 清空预览URL

  if (isEdit.value && row?.centerId) {
    // 编辑模式：查询详情
    try {
      const result = await getNewsCenterDetail(row.centerId);

      if (result.data) {
        Object.assign(form, initForm(), result.data);
      } else {
        // 兼容直接返回数据的情况
        Object.assign(form, initForm(), result);
      }
    } catch (error) {
      console.error('查询详情失败:', error);
      ElMessage.error('查询详情失败');
      return;
    }
  } else {
    // 新增模式：初始化表单
    Object.assign(form, initForm());
  }

  visible.value = true;
  formRef.value?.clearValidate();
};

// 关闭弹窗
const close = () => {
  visible.value = false;
};

// Logo 上传处理(真实上传到服务器)
const handleLogoChange = async (uploadFile: any) => {
  const file = uploadFile.raw;
  if (!file) return;

  // 前端校验
  const isValidType = ['image/png', 'image/jpeg', 'image/jpg'].includes(file.type);
  const isLt10M = file.size / 1024 / 1024 < 10;

  if (!isValidType) {
    ElMessage.error('Logo 只支持 png/jpg/jpeg 格式');
    return;
  }
  if (!isLt10M) {
    ElMessage.error('Logo 大小不能超过 10MB');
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

// 图片加载失败处理
const handleImageError = (err: unknown) => {
  console.error('图片加载失败:', err);
};

// 保存表单
const submitForm = () => {
  formRef.value?.validate(async (valid) => {
    if (!valid) return;

    submitLoading.value = true;
    try {
      if (isEdit.value) {
        // 编辑模式：调用修改接口
        await putNewsCenter(form);
        ElMessage.success('修改成功');
      } else {
        // 新增模式：调用新增接口
        await postNewsCenter(form);
        ElMessage.success('新增成功');
      }
      emit('success');
      visible.value = false;
    } catch (error) {
      console.error('保存失败:', error);
      ElMessage.error('保存失败');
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
.news-edit-dialog {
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

.news-form {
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
