﻿﻿<!--
  标题：      ServiceFeeConfigDialog.vue
  功能：      服务费配置弹框
  说明：      用于订单管理列表中配置提供方、使用方服务费，支持按比例收取和自定义金额两种方式
  当前版本：   1.3
  开发信息：   Created by 李杰 2026-07-10
  修改记录：
  修改人：        曹奇虎
    -  2026-07-10：封装服务费配置弹框，使用 Element Plus 表单承接必填与格式校验
  修改人：        李杰
    -  2026-07-18：新增备注字段，对接服务费调整接口
    -  2026-07-31：支持预付款和按量计费订单的账期服务费配置
  修改人：       沈鑫
  -  2026-11-20：弹窗取消按钮统一补充 type="primary" plain（沈鑫）
-->
<template>
  <el-dialog
    v-model="visible"
    title="服务费配置"
    width="570px"
    align-center
    destroy-on-close
    :close-on-click-modal="false"
    class="service-fee-dialog"
  >
    <el-form ref="formRef" :model="form" :rules="rules" label-width="128px" class="service-fee-form">
      <!-- 账期选择（仅预付款和按量计费显示） -->
      <el-form-item v-if="needBillingPeriod" label="账期" prop="billingPeriodId" class="period-form-item">
        <el-select
          v-model="form.billingPeriodId"
          class="period-select"
          placeholder="请选择账期"
          :loading="loadingPeriods"
          @change="handlePeriodChange"
        >
          <el-option v-for="item in billingPeriodOptions" :key="item.periodId" :label="item.periodLabel" :value="item.periodId" />
        </el-select>
      </el-form-item>

      <!-- 账期金额（仅预付款和按量计费显示） -->
      <el-form-item v-if="needBillingPeriod" label="账期金额" prop="billingPeriodAmount" class="amount-form-item">
        <span class="amount-value">{{ formatAmount(form.billingPeriodAmount) }}</span>
      </el-form-item>

      <!-- 订单金额（仅全款显示） -->
      <el-form-item v-if="!needBillingPeriod" label="订单金额" prop="orderAmount" class="amount-form-item">
        <span class="amount-value">{{ formatAmount(orderAmount) }}</span>
      </el-form-item>

      <el-form-item label="服务费收取方式" prop="chargeType" class="charge-form-item">
        <el-radio-group v-model="form.chargeType" class="charge-radio-group">
          <el-radio value="rate">按比例收取</el-radio>
          <el-radio value="amount">自定义金额</el-radio>
        </el-radio-group>
      </el-form-item>

      <el-form-item label="提供方服务费" prop="providerFee">
        <div class="input-line">
          <el-input
            v-model="form.providerFee"
            class="fee-input"
            :class="{ 'fee-input--rate': form.chargeType === 'rate' }"
            :placeholder="providerPlaceholder"
          >
            <template #suffix>{{ form.chargeType === 'rate' ? '%' : '元' }}</template>
          </el-input>
          <span v-if="form.chargeType === 'rate'" class="preview-tag">预览：{{ previewProviderFee }}</span>
        </div>
      </el-form-item>

      <el-form-item label="使用方服务费" prop="userFee">
        <div class="input-line">
          <el-input
            v-model="form.userFee"
            class="fee-input"
            :class="{ 'fee-input--rate': form.chargeType === 'rate' }"
            :placeholder="userPlaceholder"
          >
            <template #suffix>{{ form.chargeType === 'rate' ? '%' : '元' }}</template>
          </el-input>
          <span v-if="form.chargeType === 'rate'" class="preview-tag">预览：{{ previewUserFee }}</span>
        </div>
      </el-form-item>

      <el-form-item label="备注" prop="remark">
        <el-input v-model="form.remark" type="textarea" :rows="3" placeholder="请输入备注信息" maxlength="200" show-word-limit />
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain class="cancel-btn" @click="handleClose">取消</el-button>
        <el-button type="primary" class="submit-btn" @click="handleSubmit">提交审批</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import type { FormInstance, FormRules } from 'element-plus';
import { ElMessage } from 'element-plus';
import type { TraderOrderVo } from '@/api/dataTrade/order';
import { PAYMENT_METHOD } from '@/api/dataManagement/orderManagement/types';
import { getBillsWithoutVoucher } from '@/api/dataTrade/orderAudit';

type ChargeType = 'rate' | 'amount';

/**
 * 账期选项数据结构
 */
interface BillingPeriodOption {
  /** 账期标识（billId） */
  periodId: string;
  /** 账期显示文本 */
  periodLabel: string;
  /** 该账期的应付金额 */
  periodAmount: number;
}

interface ServiceFeeForm {
  /** 订单金额（全款时使用）仅用于展示和比例预览 */
  orderAmount: number | string;
  /** 账期ID（预付款/按量计费时使用） */
  billingPeriodId: string;
  /** 账期金额（预付款/按量计费时使用，用于比例计算） */
  billingPeriodAmount: number | string;
  /** 服务费收取方式：rate 按比例收取，amount 自定义金额 */
  chargeType: ChargeType;
  /** 提供方服务费，按比例时表示百分比，自定义金额时表示金额 */
  providerFee: string;
  /** 使用方服务费，按比例时表示百分比，自定义金额时表示金额 */
  userFee: string;
  /** 备注 */
  remark: string;
}

const props = defineProps<{
  /** 父组件通过 v-model 控制弹框显隐 */
  modelValue: boolean;
  /** 当前操作的订单，用于回显订单金额并在提交时带回父组件 */
  order?: TraderOrderVo | null;
}>();

const emit = defineEmits<{
  (event: 'update:modelValue', value: boolean): void;
  (event: 'submit', value: { order?: TraderOrderVo | null; form: ServiceFeeForm }): void;
}>();

const visible = ref(false);
const formRef = ref<FormInstance>();
const loadingPeriods = ref(false);
const billingPeriodOptions = ref<BillingPeriodOption[]>([]);

// 表单默认按比例收取 5%
const form = reactive<ServiceFeeForm>({
  orderAmount: '',
  billingPeriodId: '',
  billingPeriodAmount: '',
  chargeType: 'rate',
  providerFee: '5',
  userFee: '5',
  remark: ''
});

/**
 * 判断当前订单是否需要选择账期
 * @returns true: 预付款或按量计费订单，需要选择账期；false: 全款订单
 * @description 优先使用父组件传递的 _isPeriodBasedOrder 标记，兜底使用 billPaymentVoucherList 和 paymentMethod 判断
 */
const needBillingPeriod = computed(() => {
  // 第1优先级：使用父组件传递的订单类型标记（最可靠）
  const isPeriodBasedOrder = (props.order as any)?._isPeriodBasedOrder;
  if (isPeriodBasedOrder !== undefined) {
    return isPeriodBasedOrder;
  }

  // 第2优先级：使用 billPaymentVoucherList 判断
  const billList = (props.order as any)?.billPaymentVoucherList;
  const hasBillList = Array.isArray(billList);
  if (hasBillList) {
    return true;
  }

  // 第3优先级：尝试从 paymentMethod 判断
  const paymentMethod = props.order?.traderOrderAgreementVo?.paymentMethod;
  return paymentMethod === PAYMENT_METHOD.PREPAY || paymentMethod === PAYMENT_METHOD.PAY_AS_YOU_GO;
});

/**
 * 计算基准金额（用于比例计算和预览）
 * @returns 预付款/按量计费时返回账期金额，全款时返回订单总金额
 */
const baseAmount = computed(() => {
  if (needBillingPeriod.value && form.billingPeriodAmount) {
    return form.billingPeriodAmount;
  }
  return form.orderAmount;
});

const orderAmount = computed(() => form.orderAmount);
const providerPlaceholder = computed(() => (form.chargeType === 'rate' ? '请输入提供方服务费比例' : '请输入提供方服务费金额'));
const userPlaceholder = computed(() => (form.chargeType === 'rate' ? '请输入使用方服务费比例' : '请输入使用方服务费金额'));

/**
 * 格式化金额显示
 */
const formatAmount = (value?: number | string) => {
  if (value === undefined || value === null || value === '') return '无';
  if (typeof value === 'number') return `¥${value.toLocaleString('zh-CN')}`;
  return value;
};

/**
 * 按比例收费时，实时根据基准金额计算预览金额
 */
const calculateRateFee = (rate: string) => {
  const rateValue = Number(rate);
  const amountValue = Number(baseAmount.value);
  if (!Number.isFinite(rateValue) || !Number.isFinite(amountValue) || !amountValue) return '0元';
  return `${Math.round(amountValue * (rateValue / 100)).toLocaleString('zh-CN')}元`;
};

const previewProviderFee = computed(() => calculateRateFee(form.providerFee));
const previewUserFee = computed(() => calculateRateFee(form.userFee));

/**
 * 账期变化处理
 * @param periodId 选中的账期ID
 */
const handlePeriodChange = (periodId: string) => {
  const selected = billingPeriodOptions.value.find((item) => item.periodId === periodId);
  if (selected) {
    form.billingPeriodAmount = selected.periodAmount;
  } else {
    form.billingPeriodAmount = '';
  }
};

/**
 * 加载账期列表数据
 * @description 调用后端接口获取未传有效凭证的账单列表
 */
const loadBillingPeriods = async () => {
  if (!props.order || !needBillingPeriod.value) return;

  try {
    loadingPeriods.value = true;

    // 调用后端 API 获取账期列表
    const orderId = props.order.orderId;
    if (!orderId) {
      ElMessage.warning('订单ID不存在');
      return;
    }

    const response: any = await getBillsWithoutVoucher(orderId);

    // 处理响应：如果返回的是包含 data 字段的对象，提取 data 数组
    let billList: any[] = [];
    if (Array.isArray(response)) {
      // 直接返回数组
      billList = response;
    } else if (response && typeof response === 'object' && 'data' in response) {
      // 返回的是 {code, msg, data} 格式，提取 data
      billList = response.data || [];
    } else {
      billList = [];
    }

    // 转换为下拉选项格式
    billingPeriodOptions.value = billList.map((bill) => ({
      periodId: String(bill.billId), // 使用 billId 作为账期标识
      periodLabel: bill.billPeriod || '', // 账期显示文本（如：2026-07）
      periodAmount: Number(bill.billAmount) || 0 // 账期金额（转换为数字）
    }));

    // 如果没有可配置的账期，提示用户
    if (billingPeriodOptions.value.length === 0) {
      ElMessage.warning('暂无可配置服务费的账期');
    }
  } catch (error: any) {
    console.error('加载账期列表失败:', error);
    ElMessage.error('加载账期列表失败');
    billingPeriodOptions.value = [];
  } finally {
    loadingPeriods.value = false;
  }
};

const validateOrderAmount = (_rule: unknown, value: number | string, callback: (error?: Error) => void) => {
  // 只在全款模式下校验订单金额
  if (!needBillingPeriod.value) {
    if (value === undefined || value === null || value === '') {
      callback(new Error('订单金额不能为空'));
      return;
    }
  }
  callback();
};

const validateBillingPeriod = (_rule: unknown, value: string, callback: (error?: Error) => void) => {
  // 只在预付款/按量计费模式下校验账期
  if (needBillingPeriod.value) {
    if (!value) {
      callback(new Error('请选择账期'));
      return;
    }
  }
  callback();
};

const validateFeeValue = (_rule: unknown, value: string, callback: (error?: Error) => void) => {
  const feeValue = Number(value);
  if (value === '') {
    callback(new Error('请输入服务费'));
    return;
  }
  if (!Number.isFinite(feeValue) || feeValue < 0) {
    callback(new Error('请输入正确的服务费'));
    return;
  }
  if (form.chargeType === 'rate' && feeValue > 100) {
    callback(new Error('服务费比例不能超过100%'));
    return;
  }
  callback();
};

const rules: FormRules<ServiceFeeForm> = {
  orderAmount: [
    { required: true, message: '订单金额不能为空', trigger: 'change' },
    { validator: validateOrderAmount, trigger: 'change' }
  ],
  billingPeriodId: [
    { required: true, message: '请选择账期', trigger: 'change' },
    { validator: validateBillingPeriod, trigger: 'change' }
  ],
  billingPeriodAmount: [{ required: true, message: '账期金额不能为空', trigger: 'change' }],
  chargeType: [{ required: true, message: '请选择服务费收取方式', trigger: 'change' }],
  providerFee: [
    { required: true, message: '请输入提供方服务费', trigger: 'blur' },
    { validator: validateFeeValue, trigger: 'blur' }
  ],
  userFee: [
    { required: true, message: '请输入使用方服务费', trigger: 'blur' },
    { validator: validateFeeValue, trigger: 'blur' }
  ]
};

const resetForm = () => {
  form.orderAmount = props.order?.totalAmount ?? '';
  form.billingPeriodId = '';
  form.billingPeriodAmount = '';
  form.chargeType = 'rate';
  form.providerFee = '5';
  form.userFee = '5';
  form.remark = '';
  formRef.value?.clearValidate();
};

// 弹框每次打开时重新读取当前订单金额，并加载账期数据
watch(
  () => props.modelValue,
  (value) => {
    visible.value = value;
    if (value) {
      resetForm();
      if (needBillingPeriod.value) {
        loadBillingPeriods();
      }
    }
  },
  { immediate: true }
);

watch(visible, (value) => {
  emit('update:modelValue', value);
});

watch(
  () => form.chargeType,
  (value) => {
    // 切换收费方式时恢复默认值
    form.providerFee = value === 'rate' ? '5' : '5000';
    form.userFee = value === 'rate' ? '5' : '5000';
    formRef.value?.clearValidate(['providerFee', 'userFee']);
  }
);

const handleClose = () => {
  visible.value = false;
};

const handleSubmit = async () => {
  if (!formRef.value) return;
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;

  emit('submit', {
    order: props.order,
    form: { ...form }
  });
  handleClose();
};
</script>

<style scoped lang="scss">
.service-fee-dialog {
  :deep(.el-dialog__header) {
    padding: 18px 28px 16px;
    margin-right: 0;
    border-bottom: 1px solid #e5e7eb;
  }

  :deep(.el-dialog__title) {
    font-size: 18px;
    font-weight: 600;
    color: #111827;
  }

  :deep(.el-dialog__body) {
    padding: 34px 44px 22px;
  }

  :deep(.el-dialog__footer) {
    padding: 18px 44px 30px;
  }
}

.service-fee-form {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.period-form-item {
  :deep(.el-form-item__content) {
    min-height: 32px;
  }
}

.period-select {
  width: 290px;
}

.amount-form-item {
  :deep(.el-form-item__content) {
    min-height: 32px;
  }
}

.amount-value {
  color: #111827;
  font-size: 16px;
  font-weight: 700;
}

.charge-form-item {
  :deep(.el-form-item__content) {
    align-items: center;
  }
}

.charge-radio-group {
  display: flex;
  align-items: center;
  gap: 42px;
}

.input-line {
  display: flex;
  align-items: center;
  gap: 8px;
}

.fee-input {
  width: 290px;
}

// 按比例收取只需要输入百分比，输入框宽度按原型缩短。
.fee-input--rate {
  width: 120px;
}

.preview-tag {
  min-width: 150px;
  height: 36px;
  padding: 0 14px;
  display: inline-flex;
  align-items: center;
  color: #606266;
  background: #d4d4d4;
  border-radius: 2px;
  box-sizing: border-box;
}

.dialog-footer {
  display: flex;
  justify-content: center;
  gap: 36px;
}

.cancel-btn,
.submit-btn {
  width: 100px;
  height: 38px;
  border-radius: 4px;
}
</style>
