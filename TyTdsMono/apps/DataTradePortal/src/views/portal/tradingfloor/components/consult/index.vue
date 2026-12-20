<!--
  标题：         consult.vue
  功能：         售前咨询弹框
  说明：         创建售前服务咨询，通过 open 方法打开
  当前版本：     1.1
  创建信息：     Created by  黄斌斌 on 2026-07-09
  修改记录：
  修改人：        黄斌斌
    -  2026-08-03：由独立页面改为弹框形式
    -  2026-10-15：售前咨询入口只保留咨询类型「售前咨询」
  修改人：       沈鑫
    -  2026-12-15：硬编码蓝色统一替换为门户品牌紫（按钮/链接/边框/阴影/图表等）
 -->
<template>
  <el-dialog
    v-model="visible"
    width="720px"
    align-center
    :show-close="true"
    :close-on-click-modal="false"
    class="consult-dialog"
    @closed="handleDialogClosed"
  >
    <template #header>
      <div class="dialog-title">
        <span class="dialog-title__bar"></span>
        <span>售前咨询</span>
      </div>
    </template>
    <el-form ref="formRef" label-width="90px" :model="form" :rules="rules" class="consult-form">
      <el-form-item label="咨询类型" prop="consultType" class="consult-form__item">
        <el-cascader
          v-model="form.consultType"
          :options="options"
          :props="cascaderProps"
          style="width: 100%"
          placeholder="请选择咨询类型"
          @change="handleConsultTypeChange"
        />
      </el-form-item>
      <template v-if="needProduct">
        <el-form-item :label="dataType === 1 ? '数据产品' : '数据资源'" prop="productName" class="consult-form__item">
          <el-input v-model="form.productName" placeholder="请选择数据产品后自动带出" readonly />
        </el-form-item>
        <el-form-item label="提供方" prop="provider" class="consult-form__item">
          <el-input v-model="form.provider" placeholder="请选择数据产品后自动带出" readonly />
        </el-form-item>
      </template>
      <el-form-item label="问题描述" prop="description" class="consult-form__item">
        <el-input v-model="form.description" type="textarea" :rows="8" placeholder="请输入问题描述" maxlength="500" show-word-limit />
      </el-form-item>
      <div class="consult-form__actions">
        <button type="button" class="action-btn" :disabled="submitting" @click="handleCancel">取消</button>
        <button type="button" class="action-btn action-btn--primary" :disabled="submitting" @click="handleSubmit">确认</button>
      </div>
    </el-form>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import type { FormInstance, FormRules } from 'element-plus';
import { preSaleConsult, getConsultList } from '@/api/portal/tradingfloor';

/** 打开弹框入参 */
export interface ConsultOpenParams {
  productId: string | number;
  dataType: number;
  productName: string;
  company: string;
}

/** 售前咨询入口只展示该类型（含其子类型） */
const PRE_SALE_CONSULT_TYPE = 1;

/** 无需关联产品的咨询类型：3 数商入驻 / 4 问题反馈 */
const NO_PRODUCT_TYPES = new Set([3, 4]);

const visible = ref(false);
const submitting = ref(false);
const formRef = ref<FormInstance>();
const productId = ref<string | number>('');
const dataType = ref(1);
const options = ref<any[]>([]);
/** 打开弹框时带入的产品信息，切换回需产品类型时恢复 */
const openedProduct = reactive({
  productId: '' as string | number,
  productName: '',
  provider: ''
});

/** 级联选择器配置：仅保留最后一级值 */
const cascaderProps = {
  emitPath: false,
  value: 'type',
  label: 'name',
  children: 'subTypes'
};

const form = reactive({
  consultType: '' as string | number,
  productName: '',
  provider: '',
  description: ''
});

/** 是否需要展示/传递产品信息 */
const needProduct = computed(() => {
  const type = Number(form.consultType);
  if (!type) return true;
  return !NO_PRODUCT_TYPES.has(type);
});

const rules: FormRules = {
  consultType: [{ required: true, message: '请选择咨询类型', trigger: 'change' }],
  description: [{ required: true, message: '请填写问题描述', trigger: 'blur' }]
};

const resetForm = () => {
  form.consultType = '';
  form.productName = '';
  form.provider = '';
  form.description = '';
  productId.value = '';
  dataType.value = 1;
  openedProduct.productId = '';
  openedProduct.productName = '';
  openedProduct.provider = '';
  formRef.value?.clearValidate();
};

/** 售前咨询入口：只保留售前咨询及其子类型 */
const getList = async () => {
  const res = await getConsultList({});
  const list = (res.data ?? []) as Array<{ type?: string | number }>;
  options.value = list.filter((item) => Number(item.type) === PRE_SALE_CONSULT_TYPE);
};

/** 咨询类型切换：无产品类型时隐藏产品字段 */
const handleConsultTypeChange = () => {
  if (needProduct.value) {
    productId.value = openedProduct.productId;
    form.productName = openedProduct.productName;
    form.provider = openedProduct.provider;
  }
  formRef.value?.clearValidate(['productName', 'provider']);
};

/** 打开售前咨询弹框 */
const open = async (params: ConsultOpenParams) => {
  productId.value = params.productId;
  dataType.value = Number(params.dataType) || 1;
  openedProduct.productId = params.productId;
  openedProduct.productName = params.productName || '';
  openedProduct.provider = params.company || '';
  form.consultType = '';
  form.productName = openedProduct.productName;
  form.provider = openedProduct.provider;
  form.description = '';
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

// 提交表单
const handleSubmit = async () => {
  if (!formRef.value || submitting.value) return;
  await formRef.value.validate(async (valid) => {
    if (!valid) return;
    submitting.value = true;
    try {
      const payload: { content: string; type: number; dataType?: number; productId?: string | number } = {
        content: form.description,
        type: Number(form.consultType)
      };
      if (needProduct.value) {
        payload.productId = productId.value;
        payload.dataType = dataType.value;
      }
      await preSaleConsult(payload);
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
.consult-dialog.el-dialog {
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
    padding: 16px 32px 32px;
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
 * 带 border-bottom: 1px solid var(--brder-color)，优先级高于上面的 .consult-dialog.el-dialog（0,2,0），
 * 因此需补全相同祖先链、提高一级特异性才能覆盖。
 */
.el-overlay .el-overlay-dialog .consult-dialog.el-dialog .el-dialog__header {
  border-bottom: none;
}
</style>
