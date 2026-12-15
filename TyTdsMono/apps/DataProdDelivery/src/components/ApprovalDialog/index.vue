<!--
  标题：         index.vue
  功能：         审批弹窗组件（通过/驳回并填写意见）
  当前版本：     1.1
  创建信息：     历史文件，创建信息不详
  修改记录：
  修改人：       沈鑫
  -  2026-11-20：补录文件头信息块；弹窗取消按钮统一补充 type="primary" plain
-->
<template>
  <el-dialog
    v-model="dialogVisible"
    :title="title"
    :width="width"
    append-to-body
    destroy-on-close
    :close-on-click-modal="false"
    class="approval-dialog"
    @close="handleClose"
  >
    <el-form ref="formRef" :model="form" :rules="rules" label-position="top" hide-required-asterisk class="approval-form">
      <el-form-item :label="resultLabel" prop="result" class="approval-result-item">
        <el-radio-group v-model="form.result" class="approval-radio-group">
          <el-radio :value="agreeValue">同意</el-radio>
          <el-radio :value="rejectValue">驳回</el-radio>
        </el-radio-group>
      </el-form-item>

      <el-form-item :label="opinionLabel" prop="opinion" class="approval-opinion-item">
        <el-input
          v-model="form.opinion"
          type="textarea"
          resize="none"
          :maxlength="maxLength"
          :placeholder="placeholder"
          :autosize="false"
          class="approval-textarea"
        />
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="approval-footer">
        <el-button type="primary" plain class="approval-btn approval-cancel" :disabled="loading" @click="handleCancel">取消</el-button>
        <el-button class="approval-btn approval-confirm" type="primary" :loading="loading" @click="handleConfirm">确认</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus';

export interface ApprovalDialogForm {
  result: string;
  opinion: string;
}

const props = withDefaults(
  defineProps<{
    modelValue?: boolean;
    title?: string;
    width?: string | number;
    loading?: boolean;
    resultLabel?: string;
    opinionLabel?: string;
    placeholder?: string;
    agreeValue?: string;
    rejectValue?: string;
    defaultResult?: string;
    maxLength?: number;
  }>(),
  {
    modelValue: false,
    title: '审批',
    width: '660px',
    loading: false,
    resultLabel: '审批结果',
    opinionLabel: '审批结果',
    placeholder: '请输入审批意见',
    agreeValue: 'agree',
    rejectValue: 'reject',
    defaultResult: 'agree',
    maxLength: 500
  }
);

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void;
  (e: 'confirm', value: ApprovalDialogForm): void;
  (e: 'cancel'): void;
  (e: 'close'): void;
}>();

const formRef = ref<FormInstance>();
const form = reactive<ApprovalDialogForm>({
  result: props.defaultResult,
  opinion: ''
});

const dialogVisible = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value)
});

const rules: FormRules<ApprovalDialogForm> = {
  result: [{ required: true, message: '请选择审批结果', trigger: 'change' }],
  opinion: [{ required: true, message: '请输入审批意见', trigger: 'blur' }]
};

const reset = () => {
  form.result = props.defaultResult;
  form.opinion = '';
  nextTick(() => formRef.value?.clearValidate());
};

const open = (defaultValue?: Partial<ApprovalDialogForm>) => {
  reset();
  Object.assign(form, defaultValue);
  dialogVisible.value = true;
};

const close = () => {
  dialogVisible.value = false;
};

const handleConfirm = async () => {
  const valid = await formRef.value?.validate().catch(() => false);
  if (!valid) return;
  emit('confirm', { ...form });
};

const handleCancel = () => {
  emit('cancel');
  close();
};

const handleClose = () => {
  reset();
  emit('close');
};

defineExpose({
  open,
  close,
  reset,
  form
});
</script>

<style lang="scss" scoped>
:deep(.approval-dialog) {
  border-radius: 0;

  .el-dialog__header {
    position: relative;
    height: 38px;
    padding: 0;
    margin-right: 0;
    line-height: 38px;
    border-bottom: 0;
  }

  .el-dialog__title {
    display: block;
    color: #101010;
    font-size: 18px;
    font-weight: 600;
    line-height: 38px;
    text-align: center;
  }

  .el-dialog__headerbtn {
    top: 8px;
    right: -3px;
    width: 24px;
    height: 24px;

    .el-dialog__close {
      color: #101010;
      font-size: 28px;
      font-weight: 400;
    }
  }

  .el-dialog__body {
    padding: 6px 34px 0;
  }

  .el-dialog__footer {
    padding: 0 0 31px;
  }
}

.approval-form {
  min-height: 269px;
}

.approval-result-item {
  margin-bottom: 20px;
}

.approval-opinion-item {
  margin-bottom: 0;
}

.approval-form :deep(.el-form-item__label) {
  position: relative;
  display: inline-flex;
  align-items: center;
  height: 24px;
  padding: 0 0 8px 20px;
  color: #101010;
  font-size: 14px;
  font-weight: 500;
  line-height: 24px;

  &::before {
    position: absolute;
    left: 0;
    color: #ff4d4f;
    content: '*';
  }
}

.approval-radio-group {
  display: flex;
  gap: 78px;
  padding-left: 6px;

  :deep(.el-radio) {
    height: 24px;
    margin-right: 0;
    color: #333;
  }

  :deep(.el-radio__label) {
    padding-left: 8px;
    font-size: 14px;
  }
}

.approval-textarea {
  width: 586px;

  :deep(.el-textarea__inner) {
    height: 98px;
    min-height: 98px !important;
    padding: 4px 0;
    color: #333;
    font-size: 14px;
    line-height: 22px;
    border-radius: 5px;
    box-shadow: 0 0 0 1px #bbbbbb inset;
  }

  :deep(.el-textarea__inner::placeholder) {
    color: #c0c4cc;
  }
}

.approval-footer {
  display: flex;
  justify-content: center;
  gap: 60px;
}

.approval-btn {
  width: 80px;
  height: 32px;
  margin-left: 0;
  border-radius: 0;
}
</style>
