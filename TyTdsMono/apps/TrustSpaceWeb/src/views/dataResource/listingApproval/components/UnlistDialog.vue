<!--
  标题：      UnlistDialog.vue
  功能：      上架审批下架确认弹窗
  说明：      点击下架按钮后弹出，下架原因必填
  当前版本：   1.0
  开发信息：   Created by 郭旭东 2026-06-24
-->
<template>
  <el-dialog
    v-model="dialogVisible"
    width="720px"
    append-to-body
    destroy-on-close
    class="unlist-product-dialog"
    header-class="unlist-product-dialog__header"
    :close-on-click-modal="false"
    @closed="handleClosed"
  >
    <template #header>
      <div class="unlist-dialog-header">
        <span class="unlist-dialog-title">下架产品</span>
      </div>
    </template>

    <el-form ref="formRef" :model="form" :rules="rules" label-position="top" class="unlist-form">
      <el-form-item label="下架原因" prop="reason" required>
        <el-input v-model="form.reason" type="textarea" :rows="4" resize="none" placeholder="请输入下架原因" maxlength="200" />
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
import type { DataProductListingApprovalVo } from '@/api/dataResource/listingApproval/types';

export interface UnlistForm {
  prodId: number;
  productName: string;
  reason: string;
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
  (e: 'confirm', value: UnlistForm): void;
  (e: 'cancel'): void;
  (e: 'close'): void;
}>();

const formRef = ref<FormInstance>();
const currentRecord = ref<DataProductListingApprovalVo | null>(null);
const form = reactive({
  reason: ''
});

const dialogVisible = computed({
  // 通过 v-model 与父组件同步显示状态，保持和其他审批弹窗一致的用法。
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value)
});

const rules: FormRules<typeof form> = {
  reason: [{ required: true, message: '请输入下架原因', trigger: 'blur' }]
};

const reset = () => {
  // currentRecord 与输入内容一起清理，避免上一次下架对象串到下一次操作里。
  form.reason = '';
  currentRecord.value = null;
  nextTick(() => formRef.value?.clearValidate());
};

const open = (row: DataProductListingApprovalVo) => {
  // 弹窗自身不拉详情数据，依赖父组件把当前操作对象完整传入。
  currentRecord.value = row;
  form.reason = '';
  dialogVisible.value = true;
  nextTick(() => formRef.value?.clearValidate());
};

const close = () => {
  dialogVisible.value = false;
};

const handleConfirm = async () => {
  // 对外只暴露下架接口所需字段，减少父组件再次拼装 payload 的重复代码。
  const valid = await formRef.value?.validate().catch(() => false);
  if (!valid || !currentRecord.value) return;
  emit('confirm', {
    prodId: currentRecord.value.prodId!,
    productName: currentRecord.value.productName || '',
    reason: form.reason
  });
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
.unlist-form {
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

<style lang="scss">
.el-dialog.unlist-product-dialog {
  .unlist-product-dialog__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    box-sizing: border-box;
  }

  .unlist-dialog-header {
    display: flex;
    align-items: center;
    gap: 16px;
    flex: 1;
    min-width: 0;
  }

  .unlist-dialog-title {
    display: inline-flex;
    align-items: center;
    flex-shrink: 0;
    color: #000;
    font-size: 16px;
    font-weight: 800;
    line-height: 22px;

    &::before {
      content: '';
      display: inline-block;
      width: 2px;
      height: 16px;
      margin-right: 10px;
      background: #177fff;
      border-radius: 2px;
    }
  }

  .unlist-dialog-warning {
    color: #e33c64;
    font-size: 14px;
    line-height: 22px;
    white-space: nowrap;
  }
}
</style>
