<!--
  标题：         CreateConsultation.vue
  功能：         创建咨询弹框
  当前版本：     1.4
  创建信息：     Created by  黄斌斌 on 2026-06-12
  修改记录：
    - 2026-07-20：姚磊 对接咨询管理创建接口
 -->

<template>
  <el-dialog v-model="dialogVisible" title="创建咨询" width="750px" align-center :close-on-click-modal="false" @close="handleClose">
    <el-form ref="formRef" :model="formData" :rules="rules" :validate-on-rule-change="false" label-width="110px" class="consult-form">
      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="咨询类型" prop="type">
            <el-select v-model="formData.type" placeholder="请选择咨询类型" clearable @change="handleTypeChange">
              <el-option v-for="item in consultTypeOptions" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col v-if="showProductSelect" :span="12">
          <el-form-item label="数据产品名称" prop="productSelect">
            <el-select
              v-model="formData.productSelect"
              placeholder="请选择数据产品"
              clearable
              filterable
              :loading="productLoading"
              :disabled="formData.type === ''"
            >
              <el-option
                v-for="item in productOptions"
                :key="`${item.orderId}-${item.prodId}`"
                :label="`${item.orderNo || ''} ${item.productName || item.prodNo || ''}`.trim()"
                :value="item.orderId as string"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col v-if="showProviderName" :span="12">
          <el-form-item label="提供方名称">
            <el-input :model-value="providerName" disabled placeholder="提供方名称" />
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="问题描述" prop="content">
            <el-input
              v-model="formData.content"
              type="textarea"
              :rows="4"
              :maxlength="200"
              show-word-limit
              placeholder="请详细描述您的问题..."
              resize="none"
            />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain @click="handleClose">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleConfirm">确认</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus';
import { fetchTraderOrderList } from '@/api/userCenter/orderManage';
import type { ConsultCreatePayload, DataProductOption } from '@/api/userCenter/consultingService/types';

const POST_SALE = 2;
const MOVE_IN = 3;

const props = defineProps<{
  modelValue: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', val: boolean): void;
  (e: 'confirm', data: ConsultCreatePayload): void;
}>();

const dialogVisible = ref(false);
const formRef = ref<FormInstance>();
const submitting = ref(false);
const productLoading = ref(false);
const productOptions = ref<DataProductOption[]>([]);

/** 咨询类型：去掉售前，仅售后 / 数商入驻 */
const consultTypeOptions = [
  { label: '售后服务咨询', value: POST_SALE },
  { label: '数商入驻咨询', value: MOVE_IN }
];

const formData = reactive<{
  type: number | '';
  /** 售后：订单 orderId（string） */
  productSelect: string;
  content: string;
}>({
  type: '',
  productSelect: '',
  content: ''
});

/** 数商入驻不展示产品下拉 */
const showProductSelect = computed(() => formData.type !== MOVE_IN);

const selectedOrder = computed(() => productOptions.value.find((item) => item.orderId === formData.productSelect));

/** 售后且已选产品时展示提供方 */
const showProviderName = computed(() => formData.type === POST_SALE && formData.productSelect !== '' && !!selectedOrder.value);

const providerName = computed(() => selectedOrder.value?.sellerCompanyName || '');

/** 规则保持稳定，避免切换类型时因 rules 变化触发整表校验 */
const rules: FormRules = {
  type: [{ required: true, message: '请选择咨询类型', trigger: 'change' }],
  productSelect: [
    {
      validator: (_rule, value, callback) => {
        if (formData.type === POST_SALE && (value === '' || value == null)) {
          callback(new Error('请选择数据产品'));
          return;
        }
        callback();
      },
      trigger: 'change'
    }
  ],
  content: [{ required: true, message: '请填写问题描述', trigger: 'blur' }]
};

/** 售后：/traderOrder/list */
const loadProductOptions = async () => {
  productOptions.value = [];
  if (formData.type !== POST_SALE) return;

  productLoading.value = true;
  try {
    const res = await fetchTraderOrderList({ pageNum: 1, pageSize: 200, orderStatus: 9 });
    const rows = (res as any)?.data?.rows ?? (res as any)?.rows ?? [];
    productOptions.value = (Array.isArray(rows) ? rows : [])
      .map((item: any) => ({
        prodId: item.productId,
        productName: item.productName,
        prodNo: item.productNo,
        orderId: item.orderId != null ? String(item.orderId) : undefined,
        orderNo: item.orderNo,
        sellerCompanyName: item.sellerCompanyName
      }))
      .filter((item: DataProductOption) => item.prodId != null && item.orderId != null);
  } catch (err) {
    console.error('数据产品下拉请求失败：', err);
    productOptions.value = [];
  } finally {
    productLoading.value = false;
  }
};

const handleTypeChange = () => {
  formData.productSelect = '';
  productOptions.value = [];
  loadProductOptions();
  // 切换类型只清校验，不主动触发验证
  nextTick(() => {
    formRef.value?.clearValidate(['productSelect', 'content']);
  });
};

watch(
  () => props.modelValue,
  (val) => {
    dialogVisible.value = val;
    if (val) {
      nextTick(() => {
        resetForm();
      });
    }
  }
);

watch(dialogVisible, (val) => {
  emit('update:modelValue', val);
});

const resetForm = () => {
  formData.type = '';
  formData.productSelect = '';
  formData.content = '';
  productOptions.value = [];
  formRef.value?.clearValidate();
};

const handleClose = () => {
  dialogVisible.value = false;
  resetForm();
};

const handleConfirm = async () => {
  await formRef.value?.validate((valid) => {
    if (!valid) return;
    submitting.value = true;
    try {
      const payload: ConsultCreatePayload = {
        type: Number(formData.type),
        content: formData.content.trim(),
        dataType: 1
      };
      // 售后：orderId 直接传 string，避免精度丢失
      if (formData.type === POST_SALE && selectedOrder.value?.orderId) {
        payload.orderId = selectedOrder.value.orderId;
      }
      emit('confirm', payload);
    } finally {
      submitting.value = false;
    }
  });
};
</script>

<style lang="scss" scoped>
.consult-form {
  padding: 10px 20px 0;

  :deep(.el-form-item__label) {
    font-weight: 500;
  }
  :deep(.el-form-item) {
    margin-bottom: 18px !important;
  }

  :deep(.el-select) {
    width: 100%;
  }
}

.dialog-footer {
  display: flex;
  justify-content: center;
  gap: 20px;
  padding-bottom: 10px;

  .el-button {
    min-width: 80px;
    border-radius: 4px;
  }
}
</style>
