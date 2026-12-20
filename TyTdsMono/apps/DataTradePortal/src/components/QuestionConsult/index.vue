<!--
  标题：      index.vue
  功能：      问题咨询弹框
  说明：      悬浮入口通用咨询弹框，按咨询类型切换表单项
  当前版本：   1.0
  开发信息：   Created by 黄斌斌 2026-08-11
  修改记录：
    2026-08-11  按设计稿实现问题咨询弹框
  修改人：       沈鑫
    -  2026-12-15：硬编码蓝色统一替换为门户品牌紫（按钮/链接/边框/阴影/图表等）
-->
<template>
  <div class="question-consult-wrap">
    <el-dialog
      v-model="visible"
      width="640px"
      align-center
      :show-close="true"
      :close-on-click-modal="false"
      class="question-consult-dialog"
      @closed="handleDialogClosed"
    >
      <template #header>
        <div class="dialog-title">
          <span class="dialog-title__bar"></span>
          <span>问题咨询</span>
        </div>
      </template>

      <el-form ref="formRef" label-width="110px" :model="form" :rules="rules" class="question-consult-form">
        <el-form-item label="咨询类型" prop="consultType" required>
          <el-cascader
            v-model="form.consultType"
            :options="consultTypeOptions"
            :props="cascaderProps"
            style="width: 100%"
            placeholder="请选择咨询类型"
            @change="handleTypeChange"
          />
        </el-form-item>

        <template v-if="needProduct">
          <el-form-item label="选择数据产品" prop="productId" required>
            <el-select
              v-model="form.productId"
              filterable
              clearable
              placeholder="请选择数据产品"
              :loading="productLoading"
              @change="handleProductChange"
            >
              <el-option v-for="item in productOptions" :key="item.productId" :label="item.label" :value="item.productId" />
            </el-select>
          </el-form-item>

          <el-form-item label="提供方">
            <el-input v-model="form.provider" placeholder="选择数据产品后自动带出" readonly />
          </el-form-item>
        </template>

        <el-form-item label="问题描述" prop="description" required>
          <el-input v-model="form.description" type="textarea" :rows="6" placeholder="请输入问题描述" maxlength="500" show-word-limit />
        </el-form-item>

        <div class="question-consult-form__actions">
          <button type="button" class="action-btn" :disabled="submitting" @click="handleCancel">取消</button>
          <button type="button" class="action-btn action-btn--primary" :disabled="submitting" @click="handleSubmit">确认</button>
        </div>
      </el-form>
    </el-dialog>
  </div>
</template>

<script setup lang="ts" name="QuestionConsult">
import { computed, reactive, ref } from 'vue';
import type { FormInstance, FormRules } from 'element-plus';
import { ElMessage } from 'element-plus';
import { getDataProductList, preSaleConsult, getConsultList } from '@/api/portal/tradingfloor';
import type { ProductItem } from '@/api/portal/tradingfloor/types';

interface ConsultTypeOption {
  type?: string | number;
  name?: string;
  subTypes?: ConsultTypeOption[];
}

interface ProductOption {
  productId: string | number;
  label: string;
  provider: string;
}

const consultTypeOptions = ref<ConsultTypeOption[]>([]);

const visible = ref(false);
const submitting = ref(false);
const productLoading = ref(false);
const formRef = ref<FormInstance>();
const productOptions = ref<ProductOption[]>([]);

const form = reactive({
  consultType: '' as string | number,
  productId: '' as string | number | '',
  provider: '',
  description: ''
});

/** 售后咨询（type=2 及其子类型）需选择数据产品 */
const needProduct = computed(() =>
  consultTypeOptions.value.some((item) => Number(item.type) === 2 && item.subTypes?.some((sub) => String(sub.type) === String(form.consultType)))
);

const rules = computed<FormRules>(() => {
  const base: FormRules = {
    consultType: [{ required: true, message: '请选择咨询类型', trigger: 'change' }],
    description: [{ required: true, message: '请填写问题描述', trigger: 'blur' }]
  };
  if (needProduct.value) {
    base.productId = [{ required: true, message: '请选择数据产品', trigger: 'change' }];
  }
  return base;
});

/** 级联选择器配置：仅保留最后一级值 */
const cascaderProps = {
  emitPath: false,
  value: 'type',
  label: 'name',
  children: 'subTypes'
};

const resetForm = () => {
  form.consultType = '';
  form.productId = '';
  form.provider = '';
  form.description = '';
  formRef.value?.clearValidate();
};

/** 加载可选数据产品 */
const loadProductOptions = async () => {
  if (productOptions.value.length) return;
  productLoading.value = true;
  try {
    const res = await getDataProductList({ pageNum: 1, pageSize: 100 });
    const rows = ((res as any).rows ?? res.data ?? []) as ProductItem[];
    productOptions.value = rows.map((item) => ({
      productId: item.productId,
      label: `${item.productName || '-'}`,
      provider: item.dataProvider || '-'
    }));
  } finally {
    productLoading.value = false;
  }
};

const handleTypeChange = async () => {
  form.productId = '';
  form.provider = '';
  formRef.value?.clearValidate(['productId']);
  if (needProduct.value) {
    await loadProductOptions();
  }
};

const handleProductChange = (productId: string | number) => {
  const target = productOptions.value.find((item) => String(item.productId) === String(productId));
  form.provider = target?.provider || '';
};

// 获取咨询类型列表（过滤售前咨询 type=1）
const getList = async () => {
  const res = await getConsultList({});
  consultTypeOptions.value = ((res.data ?? []) as ConsultTypeOption[]).filter((item) => Number(item.type) !== 1);
};

/** 打开问题咨询弹框 */
const open = async () => {
  resetForm();
  visible.value = true;
  await getList();
};

const handleDialogClosed = () => {
  submitting.value = false;
  resetForm();
};

const handleCancel = () => {
  if (submitting.value) return;
  visible.value = false;
};

const handleSubmit = async () => {
  if (!formRef.value || submitting.value) return;
  await formRef.value.validate(async (valid) => {
    if (!valid) return;
    submitting.value = true;
    try {
      await preSaleConsult({
        content: form.description,
        type: Number(form.consultType)
      });
      ElMessage.success('提交成功');
      visible.value = false;
    } finally {
      submitting.value = false;
    }
  });
};

defineExpose({ open });
</script>

<style src="./index.scss" scoped></style>

<style lang="scss">
.question-consult-dialog.el-dialog {
  border-radius: 12px;
  overflow: hidden;
  padding: 0;

  .el-dialog__header {
    position: relative;
    min-height: 50px;
    height: auto;
    box-sizing: border-box;
    margin: 0;
    margin-right: 0;
    padding: 14px 24px;
    border-bottom: none;
    background-color: #fafafa;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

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
    flex-shrink: 0;
    display: block;
    width: 3px;
    height: 16px;
    background: #7c32ae;
    border-radius: 1px;
  }

  .el-dialog__body {
    padding: 8px 32px 28px;
  }

  .el-dialog__headerbtn {
    position: static !important;
    top: auto !important;
    right: auto !important;
    width: 24px;
    height: 24px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
}

/**
 * 去除表头下方分隔线
 * 全局 element-ui.scss 的 .el-overlay .el-overlay-dialog .el-dialog .el-dialog__header（0,4,0）
 * 带 border-bottom: 1px solid var(--brder-color)，优先级高于上面的 .question-consult-dialog.el-dialog（0,2,0），
 * 因此需补全相同祖先链、提高一级特异性才能覆盖。
 */
.el-overlay .el-overlay-dialog .question-consult-dialog.el-dialog .el-dialog__header {
  border-bottom: none;
}
</style>
