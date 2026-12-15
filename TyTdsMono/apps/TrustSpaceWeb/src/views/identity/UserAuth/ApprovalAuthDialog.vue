<!--
  标题：      ApprovalAuthDialog.vue
  功能：      用户认证审批弹窗
  说明：      审批通过/驳回时填写审批意见
  当前版本：     1.1
  创建信息：     历史文件，创建信息不详
  修改记录：
  修改人：        李杰
  修改时间：      2026-06-24
  修改内容：      弹窗底部按钮顺序调整
  修改人：       沈鑫
  -  2026-11-20：弹窗取消按钮统一补充 type="primary" plain（沈鑫）
-->
<template>
  <el-dialog
    v-model="dialogVisible"
    :title="dialogTitle"
    width="470px"
    append-to-body
    destroy-on-close
    :close-on-click-modal="false"
    class="approval-auth-dialog"
    @closed="handleClosed"
  >
    <el-form ref="formRef" :model="form" :rules="rules" label-position="top" class="approval-auth-form">
      <el-form-item label="审批意见" prop="opinion" :required="isReject">
        <el-input v-model="form.opinion" type="textarea" resize="none" :maxlength="500" placeholder="请输入审批意见" class="approval-auth-textarea" />
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="approval-auth-footer">
        <el-button type="primary" plain :disabled="loading" @click="handleCancel">取消</el-button>
        <el-button type="primary" :loading="loading" @click="handleConfirm">确认</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus';

type ApprovalStatus = '审批通过' | '审批驳回' | 'approve' | 'reject';

export interface ApprovalAuthForm {
  status: ApprovalStatus;
  opinion: string;
}

const props = withDefaults(
  defineProps<{
    modelValue?: boolean;
    status?: ApprovalStatus;
    loading?: boolean;
  }>(),
  {
    modelValue: false,
    status: '审批通过',
    loading: false
  }
);

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void;
  (e: 'update:status', value: ApprovalStatus): void;
  (e: 'confirm', value: ApprovalAuthForm): void;
  (e: 'cancel'): void;
  (e: 'close'): void;
}>();

const formRef = ref<FormInstance>();
const form = reactive<ApprovalAuthForm>({
  status: props.status,
  opinion: ''
});

const dialogVisible = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value)
});

const isReject = computed(() => form.status === '审批驳回' || form.status === 'reject');

const dialogTitle = computed(() => (isReject.value ? '审批驳回' : '审批通过'));

const rules = computed<FormRules<ApprovalAuthForm>>(() => ({
  opinion: isReject.value ? [{ required: true, message: '请输入审批意见', trigger: 'blur' }] : []
}));

watch(
  () => props.status,
  (value) => {
    form.status = value;
    nextTick(() => formRef.value?.clearValidate('opinion'));
  }
);

const reset = () => {
  form.status = props.status;
  form.opinion = '';
  nextTick(() => formRef.value?.clearValidate());
};

const open = (status: ApprovalStatus = props.status) => {
  form.status = status;
  form.opinion = '';
  emit('update:status', status);
  dialogVisible.value = true;
  nextTick(() => formRef.value?.clearValidate());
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

const handleClosed = () => {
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
:deep(.approval-auth-dialog) {
  border-radius: 0;

  .el-dialog__header {
    position: relative;
    height: 36px;
    padding: 0;
    margin-right: 0;
    line-height: 36px;
  }

  .el-dialog__title {
    display: block;
    color: #101010;
    font-size: 14px;
    font-weight: 600;
    line-height: 36px;
    text-align: center;
  }

  .el-dialog__headerbtn {
    top: 4px;
    right: 0;
    width: 28px;
    height: 28px;

    .el-dialog__close {
      color: #101010;
      font-size: 18px;
      font-weight: 600;
    }
  }

  .el-dialog__body {
    padding: 4px 16px 0;
  }

  .el-dialog__footer {
    padding: 0 0 72px;
  }
}

.approval-auth-form {
  min-height: 168px;

  :deep(.el-form-item) {
    margin-bottom: 0;
  }

  :deep(.el-form-item__label) {
    height: auto;
    padding: 0 0 8px;
    color: #3d3d3d;
    font-size: 16px;
    font-weight: 600;
    line-height: 22px;
  }

  :deep(.el-form-item.is-required:not(.is-no-asterisk).asterisk-left > .el-form-item__label::before) {
    margin-right: 4px;
    color: #ff4d4f;
  }
}

.approval-auth-textarea {
  width: 100%;

  :deep(.el-textarea__inner) {
    height: 73px;
    min-height: 73px !important;
    padding: 4px 2px;
    color: #333333;
    font-size: 12px;
    line-height: 20px;
    border-radius: 2px;
    box-shadow: 0 0 0 1px #dcdfe6 inset;
  }

  :deep(.el-textarea__inner::placeholder) {
    color: #c0c4cc;
  }
}

// .approval-auth-footer {
//   display: flex;
//   justify-content: center;
//   gap: 70px;

//   .el-button {
//     margin-left: 0;
//   }
// }
</style>
