<!--
  标题：      ReviewConfirmDialog.vue
  功能：      产品异议审定确认弹窗
  说明：      审定异议有效/无效时二次确认，处理说明必填
  当前版本：   1.0
  开发信息：   Created by 郭旭东 2026-06-24
-->
<template>
  <el-dialog
    v-model="dialogVisible"
    :title="dialogTitle"
    width="720px"
    append-to-body
    destroy-on-close
    :close-on-click-modal="false"
    class="review-confirm-dialog"
    @closed="handleClosed"
  >
    <p class="review-tips">{{ tipsText }}</p>

    <el-form ref="formRef" :model="form" :rules="rules" label-position="top" class="review-confirm-form">
      <el-form-item label="处理说明" prop="remark" required>
        <el-input v-model="form.remark" type="textarea" :rows="4" resize="none" placeholder="请输入处理说明" />
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer-center">
        <el-button type="primary" plain :disabled="loading" @click="handleCancel">取消</el-button>
        <el-button type="primary" :loading="loading" @click="handleConfirm">确定</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus';

export type ReviewConfirmType = 'valid' | 'invalid';

export interface ReviewConfirmForm {
  type: ReviewConfirmType;
  remark: string;
}

const props = withDefaults(
  defineProps<{
    modelValue?: boolean;
    loading?: boolean;
  }>(),
  {
    modelValue: false,
    loading: false
  }
);

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void;
  (e: 'confirm', value: ReviewConfirmForm): void;
  (e: 'cancel'): void;
  (e: 'close'): void;
}>();

const reviewConfig: Record<
  ReviewConfirmType,
  {
    title: string;
    tips: string;
  }
> = {
  valid: {
    title: '确认：审定异议有效',
    tips: '审定异议有效后，该数据资源登记将被撤销，异议申请将被认定为有效并通知申请人。'
  },
  invalid: {
    title: '确认：审定异议无效',
    tips: '审定异议无效后，原数据资源登记继续有效，异议申请将被驳回并通知申请人。'
  }
};

const formRef = ref<FormInstance>();
const reviewType = ref<ReviewConfirmType>('valid');
const form = reactive<ReviewConfirmForm>({
  type: 'valid',
  remark: ''
});

const dialogVisible = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value)
});

const dialogTitle = computed(() => reviewConfig[reviewType.value].title);
const tipsText = computed(() => reviewConfig[reviewType.value].tips);

const rules: FormRules<ReviewConfirmForm> = {
  remark: [{ required: true, message: '请输入处理说明', trigger: 'blur' }]
};

const reset = () => {
  form.type = reviewType.value;
  form.remark = '';
  nextTick(() => formRef.value?.clearValidate());
};

const open = (type: ReviewConfirmType = 'valid') => {
  reviewType.value = type;
  form.type = type;
  form.remark = '';
  dialogVisible.value = true;
  nextTick(() => formRef.value?.clearValidate());
};

const close = () => {
  dialogVisible.value = false;
};

const handleConfirm = async () => {
  const valid = await formRef.value?.validate().catch(() => false);
  if (!valid) return;
  emit('confirm', { ...form, type: reviewType.value });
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
  reset
});
</script>

<style lang="scss" scoped>
.review-tips {
  margin: 0 0 16px;
  color: #e33c64;
  font-size: 14px;
  line-height: 22px;
  white-space: nowrap;
}

.review-confirm-form {
  :deep(.el-form-item__label) {
    color: #3d3d3d;
    font-size: 16px;
    font-weight: 600;
  }

  :deep(.el-textarea__inner) {
    background: #fafafa;
  }
}
</style>
