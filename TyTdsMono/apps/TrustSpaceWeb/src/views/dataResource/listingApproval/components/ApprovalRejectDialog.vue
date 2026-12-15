<!--
  标题：      ApprovalRejectDialog.vue
  功能：      数据产品上架审核驳回弹窗
  说明：      样式对齐数据产品登记审核驳回弹窗（620px、7 行、200 字）
  当前版本：   1.2
  开发信息：   Created by 郭旭东 2026-06-24
  修改记录：
  修改人：     yaolei
  修改时间：   2026-11-27
  修改内容：   与产品/资源审核驳回弹窗尺寸样式对齐；仅负责驳回
-->
<template>
  <el-dialog
    v-model="dialogVisible"
    title="驳回"
    width="620px"
    append-to-body
    destroy-on-close
    :close-on-click-modal="false"
    class="listing-approval-reject-dialog"
    @closed="handleClosed"
  >
    <el-form ref="formRef" :model="form" :rules="rules" label-position="top" class="reject-form">
      <el-form-item label="驳回原因" prop="opinion" required>
        <el-input
          v-model="form.opinion"
          type="textarea"
          :rows="7"
          resize="none"
          placeholder="请输入驳回原因"
          show-word-limit
          maxlength="200"
          style="width: 100%"
        />
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer-center">
        <el-button type="primary" plain :disabled="loading" @click="handleCancel">取消</el-button>
        <el-button type="primary" :loading="loading" @click="handleConfirm">确认</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, nextTick, reactive, ref } from 'vue';
import type { FormInstance, FormRules } from 'element-plus';

export interface ApprovalRejectForm {
  opinion: string;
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
  (e: 'confirm', value: ApprovalRejectForm): void;
  (e: 'cancel'): void;
  (e: 'close'): void;
}>();

const formRef = ref<FormInstance>();
const form = reactive<ApprovalRejectForm>({
  opinion: ''
});

const dialogVisible = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value)
});

const rules: FormRules<ApprovalRejectForm> = {
  opinion: [{ required: true, message: '请输入驳回原因', trigger: 'blur' }]
};

const resetForm = () => {
  form.opinion = '';
  nextTick(() => formRef.value?.clearValidate());
};

const open = () => {
  resetForm();
  dialogVisible.value = true;
};

const close = () => {
  dialogVisible.value = false;
};

const handleConfirm = async () => {
  const valid = await formRef.value?.validate().catch(() => false);
  if (!valid) return;
  emit('confirm', { opinion: form.opinion.trim() });
};

const handleCancel = () => {
  emit('cancel');
  close();
};

const handleClosed = () => {
  resetForm();
  emit('close');
};

defineExpose({
  open,
  close,
  resetForm
});
</script>