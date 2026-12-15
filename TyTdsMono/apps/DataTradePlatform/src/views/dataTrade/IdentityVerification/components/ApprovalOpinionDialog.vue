<!--
  标题：      ApprovalOpinionDialog.vue
  功能：      身份审核审批意见弹窗
  说明：      通过 v-model 控制显隐，type 区分审批通过/驳回及校验规则
-->
<template>
  <el-dialog
    :model-value="modelValue"
    width="560px"
    class="approval-opinion-dialog"
    append-to-body
    destroy-on-close
    :close-on-click-modal="false"
    @update:model-value="handleVisibleChange"
    @closed="resetForm"
  >
    <template #header>
      <div class="dialog-title">
        <span class="dialog-title__bar"></span>
        <span>{{ dialogTitle }}</span>
      </div>
    </template>

    <el-form ref="formRef" :model="form" :rules="formRules" label-position="top" class="approval-form">
      <el-form-item label="审批意见" prop="opinion">
        <el-input v-model="form.opinion" type="textarea" :rows="5" placeholder="请输入审批意见" />
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button plain type="primary" :disabled="loading" @click="handleCancel">取消</el-button>
        <el-button type="primary" :loading="loading" @click="handleConfirm">确定</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script lang="ts" setup name="ApprovalOpinionDialog">
import { computed, nextTick, reactive, ref, watch } from 'vue';
import type { FormInstance, FormRules } from 'element-plus';

export type ApprovalType = 'pass' | 'reject';

export interface ApprovalConfirmPayload {
  type: ApprovalType;
  opinion: string;
}

const props = withDefaults(
  defineProps<{
    modelValue: boolean;
    type?: ApprovalType;
    loading?: boolean;
  }>(),
  {
    type: 'pass',
    loading: false
  }
);

const emit = defineEmits<{
  'update:modelValue': [value: boolean];
  confirm: [payload: ApprovalConfirmPayload];
  cancel: [];
}>();

const formRef = ref<FormInstance>();
const form = reactive({
  opinion: ''
});

const dialogTitle = computed(() => (props.type === 'reject' ? '审批驳回' : '审批通过'));

const formRules = computed<FormRules>(() => ({
  opinion: props.type === 'reject' ? [{ required: true, message: '请输入审批意见', trigger: 'blur' }] : []
}));

const resetForm = () => {
  form.opinion = '';
  formRef.value?.clearValidate();
};

const handleVisibleChange = (visible: boolean) => {
  emit('update:modelValue', visible);
};

watch(
  () => props.modelValue,
  (visible) => {
    if (visible) {
      form.opinion = '';
      nextTick(() => formRef.value?.clearValidate());
    }
  }
);

const handleCancel = () => {
  emit('cancel');
  emit('update:modelValue', false);
};

const handleConfirm = async () => {
  const valid = await formRef.value?.validate().catch(() => false);
  if (!valid) return;

  emit('confirm', {
    type: props.type,
    opinion: form.opinion
  });
};

defineExpose({
  resetForm
});
</script>

<style lang="scss" scoped>
.dialog-title {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #111827;
  font-size: 16px;
  font-weight: 600;
  line-height: 24px;
}

.dialog-title__bar {
  width: 3px;
  height: 16px;
  background: #177fff;
  border-radius: 1px;
}

.approval-form {
  :deep(.el-form-item__label) {
    color: #303133;
    font-size: 13px;
    font-weight: 600;
  }
}

// .dialog-footer {
//   display: flex;
//   justify-content: center;
//   gap: 72px;

//   .el-button {
//     min-width: 64px;
//     margin-left: 0;
//   }
// }

:deep(.approval-opinion-dialog) {
  --el-dialog-padding-primary: 0;
  border-radius: 2px;
}

:deep(.approval-opinion-dialog .el-dialog__header) {
  position: relative;
  padding: 16px 20px 12px;
  margin-right: 0;
}

:deep(.approval-opinion-dialog .el-dialog__headerbtn) {
  top: 16px;
  right: 16px;
  width: 24px;
  height: 24px;
}

:deep(.approval-opinion-dialog .el-dialog__body) {
  padding: 0 20px 8px;
}

:deep(.approval-opinion-dialog .el-dialog__footer) {
  padding: 0 0 24px;
}

:deep(.approval-opinion-dialog .el-textarea__inner) {
  min-height: 120px !important;
  padding: 10px 12px;
  background: #f7f8fa;
  border-radius: 2px;
  box-shadow: none;
}
</style>
