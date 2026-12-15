<!--
  标题：      reviewConfirmDialog.vue
  功能：      资源异议审定确认弹窗
  说明：      审定异议有效/无效时二次确认，处理说明必填；字段对齐 HandleBo（handleStatus）
  当前版本：   1.3
  开发信息：   Created by 郭旭东 2026-06-24
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-07-20
  修改内容：      废弃 handleWay，统一使用 handleStatus（字典 data_resource_publicity_objection_status）
-->
<template>
  <!-- 审定确认弹窗 -->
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

    <!-- 处理说明表单 -->
    <el-form ref="formRef" :model="form" :rules="rules" label-position="top" class="review-confirm-form">
      <el-form-item label="处理说明" prop="handleOpinion" required>
        <el-input v-model="form.handleOpinion" type="textarea" :rows="4" resize="none" placeholder="请输入处理说明" />
      </el-form-item>
    </el-form>

    <!-- 底部按钮 -->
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

/** 审定结果：字典 data_resource_publicity_objection_status（1-审定有效，2-审定无效） */
export type ReviewConfirmType = '1' | '2';

export interface ReviewConfirmForm {
  handleStatus: ReviewConfirmType;
  handleOpinion: string;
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

// ========== 审定文案配置 ==========
const reviewConfig: Record<
  ReviewConfirmType,
  {
    title: string;
    tips: string;
  }
> = {
  '1': {
    title: '确认：审定异议有效',
    tips: '审定异议有效后，该数据资源登记将被撤销，异议申请将被认定为有效并通知申请人。'
  },
  '2': {
    title: '确认：审定异议无效',
    tips: '审定异议无效后，原数据资源登记继续有效，异议申请将被驳回并通知申请人。'
  }
};

// ========== 弹窗显隐与表单 ==========
const formRef = ref<FormInstance>();
const reviewType = ref<ReviewConfirmType>('1');
const form = reactive<ReviewConfirmForm>({
  handleStatus: '1',
  handleOpinion: ''
});

const dialogVisible = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value)
});

const dialogTitle = computed(() => reviewConfig[reviewType.value].title);
const tipsText = computed(() => reviewConfig[reviewType.value].tips);

const rules: FormRules<ReviewConfirmForm> = {
  handleOpinion: [{ required: true, message: '请输入处理说明', trigger: 'blur' }]
};

// ========== 打开 / 提交 / 关闭 ==========
const reset = () => {
  form.handleStatus = reviewType.value;
  form.handleOpinion = '';
  nextTick(() => formRef.value?.clearValidate());
};

const open = (type: ReviewConfirmType = '1') => {
  reviewType.value = type;
  form.handleStatus = type;
  form.handleOpinion = '';
  dialogVisible.value = true;
  nextTick(() => formRef.value?.clearValidate());
};

const close = () => {
  dialogVisible.value = false;
};

const handleConfirm = async () => {
  const valid = await formRef.value?.validate().catch(() => false);
  if (!valid) return;
  emit('confirm', { handleStatus: reviewType.value, handleOpinion: form.handleOpinion });
};

const handleCancel = () => {
  emit('cancel');
  close();
};

const handleClosed = () => {
  reset();
  emit('close');
};

// ========== 对外暴露 ==========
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
