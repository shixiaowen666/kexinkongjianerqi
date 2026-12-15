<!--
  标题：         OfflineProductDialog.vue
  功能：         下架数据产品弹窗
  说明：         填写下架说明后提交下架申请
  当前版本：     1.0
  创建信息：     Created by 黄斌斌
 -->
<template>
  <el-dialog
    v-model="visible"
    width="680px"
    class="offline-product-dialog"
    append-to-body
    destroy-on-close
    :close-on-click-modal="false"
    @closed="resetForm"
  >
    <template #header>
      <div class="dialog-title">
        <span class="dialog-title__bar"></span>
        <span>下架数据产品</span>
      </div>
    </template>

    <el-form ref="formRef" :model="form" :rules="formRules" label-width="85px" class="offline-form">
      <el-form-item label="产品标识码">
        <div class="readonly-field">{{ form.prodNo }}</div>
      </el-form-item>

      <el-form-item label="产品名称">
        <div class="readonly-field">{{ form.productName }}</div>
      </el-form-item>

      <el-form-item label="下架说明" prop="message" class="is-required-field">
        <el-input v-model="form.message" type="textarea" :rows="4" placeholder="请输入下架原因" maxlength="500" show-word-limit />
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain :disabled="submitLoading" @click="handleClose">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="handleSubmit">提交</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script lang="ts" setup name="OfflineProductDialog">
import { nextTick, reactive, ref } from 'vue';
import { ElMessage, type FormInstance, type FormRules } from 'element-plus';
import type { TableRow } from '@/api/dataManagement/listingManagement/types';
import { offlineProductListing } from '@/api/dataManagement/listingManagement';

export interface OfflineFormPayload {
  prodId: number;
  message: string;
}

interface OfflineForm {
  prodId: number;
  prodNo: string;
  productName: string;
  message: string;
}

const emit = defineEmits<{ submit }>();

const visible = ref(false);
const submitLoading = ref(false);
const formRef = ref<FormInstance>();

const createForm = (): OfflineForm => ({
  prodId: 0,
  prodNo: '',
  productName: '',
  message: ''
});

const form = reactive<OfflineForm>(createForm());

const formRules: FormRules<OfflineForm> = {
  message: [{ required: true, message: '请输入下架原因', trigger: 'blur' }]
};

// 重置表单
const resetForm = () => {
  Object.assign(form, createForm());
  nextTick(() => formRef.value?.clearValidate());
};

// 打开弹窗
const open = (row: TableRow) => {
  resetForm();
  form.prodId = row.prodId;
  form.prodNo = row.prodNo;
  form.productName = row.productName;
  visible.value = true;
};

// 关闭弹窗
const handleClose = () => {
  visible.value = false;
};

// 提交
const handleSubmit = async () => {
  if (!formRef.value) return;
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;

  submitLoading.value = true;
  try {
    await offlineProductListing({ prodId: form.prodId, message: form.message });
    emit('submit');
    ElMessage.success('已提交下架申请');
    visible.value = false;
  } finally {
    submitLoading.value = false;
  }
};

defineExpose({ open });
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

.offline-form {
  :deep(.el-form-item) {
    margin-bottom: 18px;
    align-items: flex-start;
  }

  :deep(.el-form-item__label) {
    color: #303133;
    font-size: 14px;
    // font-weight: 500;
    line-height: 32px;
    padding-right: 12px;
  }

  :deep(.el-form-item__content) {
    line-height: 32px;
  }

  :deep(.el-form-item.is-required-field > .el-form-item__label::before) {
    content: '*';
    color: #f56c6c;
    margin-right: 4px;
  }
}

.readonly-field {
  width: 100%;
  min-height: 32px;
  line-height: 32px;
  padding: 0 12px;
  background: #f5f7fa;
  border-radius: 4px;
  font-size: 14px;
  color: #606266;
  box-sizing: border-box;
  word-break: break-all;
}

.dialog-footer {
  display: flex;
  justify-content: center;
  gap: 16px;

  :deep(.el-button) {
    min-width: 76px;
    height: 36px;
    margin-left: 0;
  }
}
</style>
