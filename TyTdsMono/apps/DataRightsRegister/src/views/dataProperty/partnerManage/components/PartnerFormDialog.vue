<!--
  标题：      PartnerFormDialog.vue
  功能：      合作伙伴新增编辑弹窗
  说明：      封装合作伙伴表单、校验和 logo 上传展示
  当前版本：   1.2
  开发信息：   Created by anran 2026-06-12
  修改记录：
  修改人：        anran
    -  2026-06-12：从合作伙伴管理页中抽离新增编辑弹窗组件
  修改人：        杨一良
    -  2026-07-21：合作伙伴管理接口联调（列表/新增/编辑/启停/删除）；页面逻辑合并至主文件
    -  2026-07-31：Logo 上传按文件名去重
    -  2026-08-04：Logo 上传改为 DragFileUpload 组件
    -  2026-08-27：按 OSS 类型 data_property_partner 限制可上传文件格式
    -  2026-09-14：跳转链接增加网址格式校验
  修改人：       沈鑫
  -  2026-11-20：弹窗取消按钮统一补充 type="primary" plain（沈鑫）
-->
<template>
  <el-dialog v-model="dialogVisible" :title="title" width="680px" append-to-body>
    <el-form ref="partnerFormRef" :model="formModel" :rules="rules" label-width="80px" class="partner-form">
      <el-form-item label="名称" prop="parterTitle">
        <el-input v-model="formModel.parterTitle" maxlength="50" placeholder="请输入名称" />
      </el-form-item>

      <el-form-item label="Logo" prop="ossId" class="upload-form-item">
        <drag-file-upload
          v-model="formModel.ossId"
          :file-type="fileTypes"
          :file-size="0.5"
          :file-name="formModel.logoFileName"
          :file-url="formModel.logoUrl"
          tip="只能上传jpg/png文件，且不超过500kb"
          :http-request="handleOssUpload"
          @uploaded="handleUploaded"
          @removed="handleRemoved"
        />
      </el-form-item>

      <el-form-item label="跳转链接" prop="jumpLink">
        <el-input v-model="formModel.jumpLink" maxlength="200" placeholder="请输入网址，如 https://example.com" />
      </el-form-item>

      <el-form-item label="排序" prop="sort">
        <el-input-number v-model="formModel.sort" :min="0" controls-position="right" placeholder="请输入排序" />
      </el-form-item>

      <el-form-item label="状态" prop="status">
        <el-switch v-model="formModel.status" active-value="1" inactive-value="0" />
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain @click="handleCancel">取消</el-button>
        <el-button type="primary" @click="handleSubmit">提交</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup name="PartnerFormDialog" lang="ts">
import { computed, ref } from 'vue';
import type { FormRules } from 'element-plus';
import { uploadDataPropertyOssFile, DATA_PROPERTY_OSS_FILE_TYPES } from '@/api/dataProperty/oss';
import type { DragFileUploadHttpRequest, DragFileUploadResult } from '@/components/DragFileUpload/types';
import { validURL } from '@/utils/validate';

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  title: {
    type: String,
    default: ''
  }
});

const emit = defineEmits(['cancel', 'submit']);
const formModel = defineModel<Record<string, any>>('form', { required: true });
const partnerFormRef = ref();
const fileTypes = [...DATA_PROPERTY_OSS_FILE_TYPES.data_property_partner];

/** 跳转链接：必填且须为合法网址 */
const validateJumpLink = (_rule: unknown, value: string, callback: (error?: Error) => void) => {
  const link = String(value || '').trim();
  if (!link) {
    callback(new Error('请输入跳转链接'));
    return;
  }
  if (!validURL(link)) {
    callback(new Error('请输入正确的网址，需以 http:// 或 https:// 开头'));
    return;
  }
  callback();
};

const rules: FormRules = {
  parterTitle: [{ required: true, message: '请输入名称', trigger: 'blur' }],
  ossId: [{ required: true, message: '请上传Logo', trigger: 'change' }],
  jumpLink: [{ required: true, validator: validateJumpLink, trigger: 'blur' }]
};

const dialogVisible = computed({
  get: () => props.visible,
  set: (value) => {
    if (!value) {
      emit('cancel');
    }
  }
});

/** 业务 OSS 上传 */
const handleOssUpload: DragFileUploadHttpRequest = async ({ file, onProgress }) => {
  const res = await uploadDataPropertyOssFile('data_property_partner', file, { onProgress });
  return {
    ossId: res.ossId,
    fileName: res.originalName || res.name || file.name,
    url: res.url
  };
};

/** 上传成功同步 logoUrl / 文件名 */
const handleUploaded = (data: DragFileUploadResult) => {
  formModel.value.logoUrl = data.url || '';
  formModel.value.logoFileName = data.fileName || '';
  partnerFormRef.value?.validateField('ossId');
};

/** 删除清空 Logo 字段 */
const handleRemoved = () => {
  formModel.value.logoUrl = '';
  formModel.value.logoFileName = '';
  partnerFormRef.value?.validateField('ossId');
};

/** 取消 */
const handleCancel = () => {
  emit('cancel');
};

/** 触发提交 */
const handleSubmit = () => {
  emit('submit');
};

/** 校验表单 */
const validateForm = async () => {
  const valid = await partnerFormRef.value?.validate().catch(() => false);
  return Boolean(valid);
};

/** 清除校验状态 */
const clearFormValidate = () => {
  partnerFormRef.value?.clearValidate();
};

defineExpose({
  clearFormValidate,
  validateForm
});
</script>

<style scoped lang="scss">
:deep(.el-dialog__header) {
  background-color: #fafafa;
}

.partner-form {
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

  :deep(.el-input-number) {
    width: 100%;
  }

  :deep(.el-input-number__decrease),
  :deep(.el-input-number__increase) {
    border: none;
  }
}

.upload-form-item {
  align-items: flex-start;

  :deep(.el-form-item__content) {
    line-height: normal;
  }

  :deep(.el-form-item__label) {
    align-items: flex-start;
    height: auto;
    padding-top: 0;
  }

  :deep(.drag-file-upload) {
    max-width: 100%;
  }
}
</style>
