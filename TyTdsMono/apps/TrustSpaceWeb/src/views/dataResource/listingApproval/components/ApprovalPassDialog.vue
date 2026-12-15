<!--
  标题：      ApprovalPassDialog.vue
  功能：      数据产品上架审核通过弹窗
  说明：      仅审核意见（非必填），样式对齐数据产品登记审核通过弹窗（无公示）
  当前版本：   1.0
  开发信息：   Created on 2026-11-27
-->
<template>
  <el-dialog
    v-model="dialogVisible"
    title="审核通过"
    width="470px"
    append-to-body
    destroy-on-close
    :close-on-click-modal="false"
    class="listing-approval-pass-dialog"
    @closed="handleClosed"
  >
    <el-form ref="formRef" :model="form" label-width="100px" class="pass-form no-form-label-tooltip">
      <el-form-item label="审核意见" prop="message" class="approve-opinion-item">
        <el-input v-model="form.message" type="textarea" :rows="4" maxlength="200" show-word-limit placeholder="请输入审核意见" />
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
import { computed, nextTick, reactive, ref } from 'vue';
import type { FormInstance } from 'element-plus';

export interface ApprovalPassForm {
  message: string;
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
  (e: 'confirm', value: ApprovalPassForm): void;
  (e: 'cancel'): void;
  (e: 'close'): void;
}>();

const formRef = ref<FormInstance>();
const form = reactive<ApprovalPassForm>({
  message: ''
});

const dialogVisible = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value)
});

const reset = () => {
  form.message = '';
  nextTick(() => formRef.value?.clearValidate());
};

const open = () => {
  reset();
  dialogVisible.value = true;
};

const close = () => {
  dialogVisible.value = false;
};

const handleConfirm = () => {
  emit('confirm', { message: form.message.trim() });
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
.pass-form {
  :deep(.el-form-item) {
    align-items: center;
    margin-bottom: 24px;
  }

  :deep(.el-form-item__label) {
    color: #3d3d3d;
    font-size: 14px;
    font-weight: 600;
    line-height: 32px;
  }

  :deep(.approve-opinion-item) {
    align-items: flex-start;
  }

  :deep(.approve-opinion-item .el-form-item__label) {
    height: auto;
    line-height: 32px;
    padding-top: 0;
  }
}
</style>