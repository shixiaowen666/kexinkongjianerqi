<!--
  标题：         SubmitSolution.vue
  功能：         提交解决方案
  说明：         [补充说明（如使用场景、注意事项等）]
  当前版本：     1.0
  创建信息：     Created by  黄斌斌 on 2026-06-24
  修改记录：
  修改人：        黄斌斌
    -  2026-06-24：[修改内容]
    - [可继续添加多条记录]
 -->
<!--
  修改人：        anran
  - 2026-09-14：弃用 el-form-item label，改用自定义 label 节点（14px、不截断），保证内容完整显示
-->
<script setup lang="ts">
import { ref, reactive, defineEmits, defineExpose } from 'vue';
import { ElMessage } from 'element-plus';
import type { FormInstance, FormRules } from 'element-plus';
import { listMerchantSelectableProducts, submitMerchantDemandPlan, type SupplierProductOptionVO } from '@/api/dataTrade/demandManage';

interface SolutionForm {
  prodId: number | string | undefined;
  solutionDesc: string;
}

const form = reactive<SolutionForm>({
  prodId: undefined,
  solutionDesc: ''
});

const rules = reactive<FormRules<SolutionForm>>({
  prodId: [{ required: true, message: '请选择数据产品', trigger: 'change' }],
  solutionDesc: [{ required: true, message: '请输入方案描述', trigger: 'blur' }]
});

const emit = defineEmits<{
  success: [];
}>();

const isLoading = ref(false);
const visible = ref(false);
const formRef = ref<FormInstance>();
const submitContext = reactive<{
  responseId?: number | string;
  flowTaskId?: number | string;
}>({
  responseId: undefined,
  flowTaskId: undefined
});

// 产品列表选项
const productOptions = ref<Array<{ value: number | string; label: string }>>([]);

const loadProductOptions = async () => {
  try {
    const res = await listMerchantSelectableProducts();
    productOptions.value = (res || [])
      .filter((item: SupplierProductOptionVO) => item?.prodId !== undefined && item?.prodId !== null && item?.prodId !== '')
      .map((item: SupplierProductOptionVO) => ({
        value: item.prodId,
        label: item.productName || String(item.prodId)
      }));
  } catch {
    productOptions.value = [];
    ElMessage.error('加载关联数据产品失败');
  }
};

// 关闭
const handleClose = () => {
  visible.value = false;
  resetForm();
};

// 重置表单
const resetForm = () => {
  form.prodId = undefined;
  form.solutionDesc = '';
  submitContext.responseId = undefined;
  submitContext.flowTaskId = undefined;
  formRef.value?.clearValidate();
};

// 打开弹框
const open = async (row: { responseId?: number | string; flowTaskId?: number | string }) => {
  submitContext.responseId = row.responseId;
  submitContext.flowTaskId = row.flowTaskId;
  visible.value = true;
  await loadProductOptions();
};

// 提交表单
const handleSubmit = async () => {
  if (!formRef.value) return;
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;

  isLoading.value = true;
  try {
    await submitMerchantDemandPlan({
      responseId: submitContext.responseId,
      prodId: form.prodId!,
      solutionDesc: form.solutionDesc
    });
    ElMessage.success('提交成功');
    emit('success');
    handleClose();
  } finally {
    isLoading.value = false;
  }
};

defineExpose({ resetForm, open });
</script>

<template>
  <el-dialog
    v-if="visible"
    v-model="visible"
    title="提交响应方案"
    width="500px"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
    @close="handleClose"
  >
    <el-form ref="formRef" :rules="rules" :model="form" class="solution-form" label-position="top">
      <el-form-item prop="prodId">
        <div class="field-label">
          <span class="required-mark">*</span>
          <span>关联数据产品</span>
        </div>
        <el-select v-model="form.prodId" class="form-item-width" placeholder="请选择数据产品" clearable filterable>
          <el-option v-for="item in productOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item prop="solutionDesc">
        <div class="field-label">
          <span class="required-mark">*</span>
          <span>方案描述</span>
        </div>
        <el-input v-model="form.solutionDesc" type="textarea" :rows="4" class="form-item-width" placeholder="请输入方案描述" resize="none" />
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleClose" type="primary" plain>取消</el-button>
        <el-button @click="handleSubmit" type="primary" :loading="isLoading">提交</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<style lang="scss" scoped>
.solution-form {
  :deep(.el-form-item) {
    margin-bottom: 16px;
  }
}

.field-label {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
  color: #303133;
  font-size: 14px;
  line-height: 22px;
  white-space: nowrap;
}

.required-mark {
  margin-right: 4px;
  color: #f56c6c;
}

.form-item-width {
  width: 100% !important;
}

:deep(.el-select__wrapper),
:deep(.el-input__wrapper) {
  border-radius: 4px;
}

:deep(.el-textarea__inner) {
  border-radius: 4px;
  resize: none;
}

.dialog-footer {
  display: flex;
  justify-content: center;
  gap: 12px;

  :deep(.el-button) {
    width: 90px;
    height: 34px;
    border-radius: 2px;
  }
}
</style>
