<!--
  标题：      HelpCenterFormDialog.vue
  功能：      帮助中心新增编辑弹窗
  说明：      封装文档标题、文件上传、排序和状态表单
  当前版本：   1.2
  开发信息：   Created by 杨一良 2026-06-12
  修改记录：
  修改人：        杨一良
    -  2026-06-12：初版
    -  2026-07-21：帮助中心接口联调（列表/新增/编辑/启停/删除）；页面逻辑合并至主文件
    -  2026-07-31：文档上传按文件名去重
    -  2026-08-04：文档上传改为 DragFileUpload 组件
    -  2026-08-27：按 OSS 类型 data_property_help_center 限制可上传文件格式
    -  2026-08-28：样式内联至组件，删除独立 scss 文件
  修改人：       沈鑫
  -  2026-11-20：弹窗取消按钮统一补充 type="primary" plain（沈鑫）
-->
<template>
  <el-dialog v-model="dialogVisible" :title="title" width="680px" append-to-body @close="handleClose">
    <el-form ref="formRef" :model="formModel" :rules="rules" label-width="80px" class="help-center-form">
      <el-form-item label="文档标题" prop="centerTitle">
        <el-input v-model="formModel.centerTitle" maxlength="100" placeholder="请输入文档标题" />
      </el-form-item>

      <el-form-item label="文档文件" prop="ossId" class="upload-form-item">
        <drag-file-upload
          v-model="formModel.ossId"
          :file-type="fileTypes"
          :file-size="10"
          :file-name="formModel.fileName"
          :file-url="formModel.fileUrl"
          :tip="uploadTip"
          :http-request="handleOssUpload"
          @uploaded="handleUploaded"
          @removed="handleRemoved"
        />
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

<script setup name="HelpCenterFormDialog" lang="ts">
import { computed, ref } from 'vue';
import { uploadDataPropertyOssFile, DATA_PROPERTY_OSS_FILE_TYPES } from '@/api/dataProperty/oss';
import type { DragFileUploadHttpRequest, DragFileUploadResult } from '@/components/DragFileUpload/types';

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
const formRef = ref();

const fileTypes = [...DATA_PROPERTY_OSS_FILE_TYPES.data_property_help_center];
const uploadTip = `支持 ${fileTypes.join('、')} 格式文件`;

const rules = {
  centerTitle: [{ required: true, message: '请输入文档标题', trigger: 'blur' }],
  ossId: [{ required: true, message: '请上传文档文件', trigger: 'change' }],
  sort: [{ required: true, message: '请输入排序', trigger: 'change' }]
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
  const res = await uploadDataPropertyOssFile('data_property_help_center', file, { onProgress });
  return {
    ossId: res.ossId,
    fileName: res.originalName || res.name || file.name,
    url: res.url
  };
};

/** 上传成功同步回显字段 */
const handleUploaded = (data: DragFileUploadResult) => {
  formModel.value.fileName = data.fileName || '';
  formModel.value.fileUrl = data.url || '';
  formRef.value?.validateField('ossId');
};

/** 删除文件清空回显 */
const handleRemoved = () => {
  formModel.value.fileName = '';
  formModel.value.fileUrl = '';
  formRef.value?.validateField('ossId');
};

/** 弹窗关闭 */
const handleClose = () => undefined;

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
  const valid = await formRef.value?.validate().catch(() => false);
  return Boolean(valid);
};

/** 清除校验状态 */
const clearFormValidate = () => {
  formRef.value?.clearValidate();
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

.help-center-form {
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

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}
</style>
