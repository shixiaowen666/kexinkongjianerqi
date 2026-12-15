<!--
  标题：         confirmContractDialog.vue
  功能：         确认合同信息弹框
  说明：         买方签署合同前确认合同基本信息
  当前版本：     1.0
  创建信息：     Created by 李杰 on 2026-07-23
  修改记录：
  修改人：       李杰
    -  2026-06-18：创建确认合同信息弹框组件
    -  2026-07-31：付款方式和出账周期改为使用字典数据
    -  2026-10-12：首付款阶段隐藏付款时间展示 - yaolei
    -  2026-10-13：合同金额、单次/周期价格回显与输入均保留两位小数 - yaolei
    -  2026-11-11：首付款阶段不展示删除按钮 - yaolei
-->
<template>
  <el-dialog v-model="visible" title="确认合同信息" width="860px" :before-close="handleClose" class="confirm-contract-dialog">
    <!-- 提示信息 -->
    <div class="dialog-tip">
      <span>请确认合同基本信息，并填写商务条款</span>
    </div>

    <!-- 合同信息卡片 -->
    <div class="contract-info-card">
      <div class="info-row single-column">
        <div class="info-field">
          <span class="label">订单编号</span>
          <el-input :value="agreementInfo.orderNo || '无'" class="info-input" disabled />
        </div>
      </div>
      <div class="info-row single-column">
        <div class="info-field">
          <span class="label">产品名称</span>
          <el-input :value="agreementInfo.productName || '无'" class="info-input" disabled />
        </div>
      </div>
      <div class="info-row single-column">
        <div class="info-field">
          <span class="label">合同编号</span>
          <el-input :value="agreementInfo.agreementNo || '无'" class="info-input" disabled />
        </div>
      </div>
      <div class="info-row single-column">
        <div class="info-field">
          <span class="label">合同全称</span>
          <el-input :value="agreementInfo.agreementName || '无'" class="info-input" disabled />
        </div>
      </div>
      <div class="info-row" :class="{ 'single-column': !needPrepayAmount && !needBillingCycleInline }">
        <div class="info-field">
          <span class="label required">付款方式</span>
          <el-select v-model="form.paymentMethod" class="info-input" placeholder="请选择付款方式" clearable>
            <el-option v-for="item in paymentMethodOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </div>
        <div v-if="needPrepayAmount" class="info-field">
          <span class="label required">合同金额</span>
          <el-input
            :model-value="form.contractAmount"
            class="info-input"
            placeholder="请输入合同金额"
            clearable
            @update:model-value="(val) => handleAmountInput('contractAmount', val)"
            @blur="handleAmountBlur('contractAmount')"
          >
            <template #suffix>元</template>
          </el-input>
        </div>
        <div v-if="needBillingCycleInline" class="info-field">
          <span class="label required">出账周期</span>
          <el-select v-model="form.billingCycle" class="info-input" placeholder="请选择出账周期" clearable>
            <el-option v-for="item in billingCycleOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </div>
      </div>
      <div v-if="!needPrepayAmount && !needBillingCycleInline" class="info-row single-column">
        <div class="info-field">
          <span class="label required">合同金额</span>
          <el-input
            :model-value="form.contractAmount"
            class="info-input"
            placeholder="请输入合同金额（元）"
            clearable
            @update:model-value="(val) => handleAmountInput('contractAmount', val)"
            @blur="handleAmountBlur('contractAmount')"
          />
        </div>
      </div>
      <!-- 按量计费定价信息 -->
      <template v-if="needBillingCycleInline">
        <!-- 定价信息 - 独立一行（只显示计量方式） -->
        <div class="info-row single-column">
          <div class="info-field">
            <span class="label required">定价信息</span>
            <el-select v-model="form.pricingWay" class="info-input" placeholder="请选择计量方式" clearable>
              <el-option v-for="item in pricingWayOptions" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </div>
        </div>
        <!-- 按量计费按周期：周期价格使用 price，去掉单次价格和可用次数 -->
        <div v-if="isPayAsYouGoPeriod" class="info-row single-column">
          <div class="info-field">
            <span class="label required">周期价格</span>
            <el-input
              :model-value="form.price"
              class="info-input"
              placeholder="请输入周期价格"
              clearable
              @update:model-value="(val) => handleAmountInput('price', val)"
              @blur="handleAmountBlur('price')"
            >
              <template #suffix>元</template>
            </el-input>
          </div>
        </div>
        <!-- 按量计费按次数：单次价格 -->
        <div v-else class="info-row single-column">
          <div class="info-field">
            <span class="label required">单次价格</span>
            <el-input
              :model-value="form.price"
              class="info-input"
              placeholder="请输入单次价格"
              clearable
              @update:model-value="(val) => handleAmountInput('price', val)"
              @blur="handleAmountBlur('price')"
            >
              <template #suffix>元</template>
            </el-input>
          </div>
        </div>
        <!-- 按量计费的计量单位 -->
        <div class="info-row single-column">
          <div class="info-field">
            <span class="label required">计量单位</span>
            <el-select v-model="form.pricingUnit" class="info-input" placeholder="请选择计量单位" clearable :disabled="!form.pricingWay">
              <el-option v-for="item in pricingUnitOptions" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </div>
        </div>
      </template>
      <div v-if="needPrepayAmount" class="payment-stage-row">
        <span class="label required">付款阶段</span>
        <div class="payment-stage-panel">
          <div v-for="(stage, index) in form.paymentStageList" :key="index" class="payment-stage-item">
            <span class="stage-label">{{ getPaymentStageLabel(index) }}</span>
            <el-input v-model="stage.amount" class="stage-amount-input" placeholder="请输入金额" clearable>
              <template #suffix>元</template>
            </el-input>
            <!-- 首付款隐藏付款时间，保留占位以维持与其它阶段一致的栅格宽度 -->
            <span v-if="index !== 0" class="stage-time-label">付款时间</span>
            <span v-else class="stage-time-placeholder" aria-hidden="true"></span>
            <div class="stage-date-actions" :class="{ 'is-first-stage': index === 0 }">
              <el-date-picker
                v-if="index !== 0"
                v-model="stage.payTime"
                type="date"
                value-format="YYYY-MM-DD"
                format="YYYY-MM-DD"
                placeholder="请选择付款时间"
                class="stage-date-picker"
              />
              <button
                v-if="index !== 0 && form.paymentStageList.length > 1"
                type="button"
                class="stage-delete-btn"
                aria-label="删除付款阶段"
                @click="removePaymentStage(index)"
              >
                <span class="stage-delete-icon"></span>
              </button>
            </div>
          </div>
          <el-button type="primary" class="add-stage-btn" @click="addPaymentStage">+ 添加付款阶段</el-button>
        </div>
      </div>
      <div class="info-row single-column contract-period-row">
        <div class="info-field">
          <span class="label required">合同有效期</span>
          <div class="info-input contract-period-display">
            <span>{{ form.contractPeriod || '无' }}</span>
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer-wrap">
        <div class="footer-btns">
          <el-button type="primary" plain @click="handleClose">重置</el-button>
          <el-button type="primary" class="confirm-btn" :loading="submitting" @click="handleConfirm">确认，下一步</el-button>
        </div>
        <div class="warm-tip">
          <span>两步签订 · 合同确认 → 上传附件</span>
        </div>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts" name="ConfirmContractDialog">
import { ref, reactive, watch, computed } from 'vue';
import { ElMessage, ElLoading } from 'element-plus';
import { getAgreementConfirmInfo, confirmAgreement } from '@/api/dataManagement/orderManagement';
import type { AgreementConfirmDto, AgreementPaymentStage, TraderOrderAgreementVo } from '@/api/dataManagement/orderManagement/types';
import { useOrderDict } from '@/composables/useOrderDict';

interface ContractData {
  orderId: string | number;
  orderNo?: string;
  productName?: string;
  contractNo?: string;
  contractName?: string;
  /** 订单类型：'2' 表示体验订单，付款方式仅允许全款 */
  orderType?: string | number;
  clientRole?: 'BuyerUser' | 'MerchantUser'; // 客户端角色
}

interface Props {
  modelValue: boolean;
  contractData: ContractData;
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: false
});

const emit = defineEmits<{
  'update:modelValue': [value: boolean];
  'confirm': [formData: FormData];
}>();

interface PaymentStageForm {
  amount: string;
  payTime: string;
}

interface FormData {
  contractAmount: string;
  paymentMethod: string;
  billingCycle?: string;
  contractPeriod: string;
  pricingWay: string;
  price: string;
  pricingUnit: string;
  paymentStageList: PaymentStageForm[];
  signType?: string;
  orderId?: string | number;
}

const visible = ref(false);
const submitting = ref(false);
const dateRange = ref<[string, string] | null>(null);
const agreementInfo = ref<TraderOrderAgreementVo>({});

// 使用字典数据
const { getPaymentMethodOptions, getBillingCycleOptions, getPricingWayOptions, getPricingUnitOptions } = useOrderDict();

// 体验订单（orderType=2）付款方式仅允许"全款"
const isExperienceOrder = computed(() => String(props.contractData?.orderType ?? '') === '2');

// 获取付款方式选项：体验订单时仅保留 label 含"全款"的项
const paymentMethodOptions = computed(() => {
  const all = getPaymentMethodOptions();
  if (isExperienceOrder.value) {
    return all.filter((item: any) => item.label?.includes('全款'));
  }
  return all;
});

// 获取出账周期选项
const billingCycleOptions = computed(() => getBillingCycleOptions());

// 获取计量方式选项（只保留按周期和按次数）
const pricingWayOptions = computed(() => {
  const allOptions = getPricingWayOptions();
  // 根据label筛选，只保留"按周期"和"按次数"
  return allOptions.filter((item: any) => item.label === '按周期' || item.label === '按次数');
});

// 获取计量单位选项（根据计量方式动态筛选）
const pricingUnitOptions = computed(() => {
  const allOptions = getPricingUnitOptions();

  // 查找当前选中的计量方式选项，通过 label 判断
  const selectedPricingWay = pricingWayOptions.value.find((item: any) => item.value === form.pricingWay);
  const label = selectedPricingWay?.label || '';

  if (label === '按周期') {
    // 按周期：元/天(4)、元/月(5)、元/年(6)
    return allOptions.filter((item: any) => ['4', '5', '6'].includes(item.value));
  } else if (label === '按次数') {
    // 按次数：元/次(8)
    return allOptions.filter((item: any) => item.value === '8');
  }

  // 其他情况返回空数组
  return [];
});

const createDefaultPaymentStages = (): PaymentStageForm[] => [
  { amount: '', payTime: '' },
  { amount: '', payTime: '' }
];

const form = reactive<FormData>({
  contractAmount: '',
  paymentMethod: '',
  billingCycle: '',
  contractPeriod: '',
  pricingWay: '',
  price: '',
  pricingUnit: '',
  paymentStageList: createDefaultPaymentStages()
});

// 根据字典值判断是否需要预付金额字段
const needPrepayAmount = computed(() => {
  // 查找当前选中的付款方式字典项
  const selectedOption = paymentMethodOptions.value.find((item) => item.value === form.paymentMethod);
  // 如果字典项的 label 包含"预付"，则需要预付金额字段
  return selectedOption?.label?.includes('预付') || false;
});

// 根据字典值判断是否需要出账周期（同行显示）
const needBillingCycleInline = computed(() => {
  // 查找当前选中的付款方式字典项
  const selectedOption = paymentMethodOptions.value.find((item) => item.value === form.paymentMethod);
  // 如果字典项的 label 包含"按量"，则需要出账周期（同行显示）
  return selectedOption?.label?.includes('按量') || false;
});

const isPricingByPeriod = computed(() => {
  const selectedPricingWay = pricingWayOptions.value.find((item: any) => item.value === form.pricingWay);
  return selectedPricingWay?.label === '按周期';
});

// 按量计费且按周期定价时，周期价格使用 price
const isPayAsYouGoPeriod = computed(() => needBillingCycleInline.value && isPricingByPeriod.value);

const getPaymentStageLabel = (index: number) => (index === 0 ? '首付款金额' : `第${index + 1}笔付款金额`);

const normalizePaymentStages = (stages?: AgreementPaymentStage[]): PaymentStageForm[] => {
  if (!stages?.length) return createDefaultPaymentStages();
  return stages.map((stage) => ({
    amount: stage.amount !== undefined && stage.amount !== null ? String(stage.amount) : '',
    payTime: stage.payTime || ''
  }));
};

const addPaymentStage = () => {
  form.paymentStageList.push({
    amount: '',
    payTime: ''
  });
};

const removePaymentStage = (index: number) => {
  // 首付款不可删除
  if (index === 0 || form.paymentStageList.length <= 1) return;
  form.paymentStageList.splice(index, 1);
};

const buildPaymentStageList = (): AgreementPaymentStage[] =>
  form.paymentStageList.map((stage) => ({
    amount: Number(stage.amount),
    payTime: stage.payTime
  }));

/**
 * 监听计量方式变化，清空不匹配的计量单位
 */
watch(
  () => form.pricingWay,
  () => {
    // 检查当前选中的计量单位是否在新的可选列表中
    const currentUnitValid = pricingUnitOptions.value.some((item: any) => item.value === form.pricingUnit);
    if (!currentUnitValid) {
      form.pricingUnit = '';
    }
  }
);

/**
 * 监听弹窗开关
 */
watch(
  () => props.modelValue,
  (val) => {
    visible.value = val;
    if (val) {
      // 重置表单
      resetForm();
      // 加载合同信息
      loadAgreementInfo();
    }
  }
);

/**
 * 加载合同信息
 */
const loadAgreementInfo = async () => {
  if (!props.contractData.orderId) {
    ElMessage.warning('订单ID不能为空');
    return;
  }

  const loadingInstance = ElLoading.service({
    lock: true,
    text: '加载合同信息...',
    background: 'rgba(0, 0, 0, 0.7)'
  });

  try {
    const res = await getAgreementConfirmInfo(props.contractData.orderId, props.contractData.clientRole);
    if (res.data) {
      agreementInfo.value = res.data;

      // 如果后端已有数据，回显到表单
      if (res.data.paymentMethod) {
        // 直接使用后端返回的字典值，转换为字符串确保类型匹配
        form.paymentMethod = String(res.data.paymentMethod);
      }

      if (res.data.billingCycle) {
        // 直接使用后端返回的字典值，转换为字符串确保类型匹配
        form.billingCycle = String(res.data.billingCycle);
      }

      // 回显按量计费定价信息
      if (res.data.pricingWay) {
        form.pricingWay = String(res.data.pricingWay);
      }

      if (res.data.price !== undefined && res.data.price !== null) {
        form.price = formatAmountTwoDecimals(res.data.price);
      }

      form.paymentStageList = normalizePaymentStages(res.data.paymentStages);

      if (needPrepayAmount.value && res.data.paymentStages?.length) {
        const paymentStageTotal = res.data.paymentStages.reduce((total, stage) => total + Number(stage.amount || 0), 0);
        if (paymentStageTotal > 0) {
          form.contractAmount = formatAmountTwoDecimals(paymentStageTotal);
        }
      } else if (res.data.agreementAmount !== undefined && res.data.agreementAmount !== null) {
        form.contractAmount = formatAmountTwoDecimals(res.data.agreementAmount);
      }

      if (res.data.pricingUnit) {
        form.pricingUnit = String(res.data.pricingUnit);
      }

      if (res.data.validStartTime && res.data.validEndTime) {
        // 提取日期部分（格式：YYYY-MM-DD HH:mm:ss -> YYYY-MM-DD）
        const startDate = res.data.validStartTime.split(' ')[0];
        const endDate = res.data.validEndTime.split(' ')[0];

        form.contractPeriod = `${startDate} 至 ${endDate}`;
        dateRange.value = [startDate, endDate];
      }
    } else {
      ElMessage.error(res.msg || '获取合同信息失败');
    }
  } catch (error) {
    console.error('获取合同信息失败:', error);
    ElMessage.error('获取合同信息失败');
  } finally {
    loadingInstance.close();
  }
};

/**
 * 金额格式化为两位小数；空值或非法值返回空字符串
 */
const formatAmountTwoDecimals = (value: string | number | null | undefined): string => {
  if (value === null || value === undefined || value === '') return '';
  const num = Number(value);
  if (Number.isNaN(num)) return '';
  return num.toFixed(2);
};

/**
 * 输入时仅允许数字，小数最多两位
 */
const handleAmountInput = (field: 'contractAmount' | 'price', value: string | number) => {
  let next = String(value ?? '').replace(/[^\d.]/g, '');
  const firstDotIndex = next.indexOf('.');
  if (firstDotIndex !== -1) {
    next = next.slice(0, firstDotIndex + 1) + next.slice(firstDotIndex + 1).replace(/\./g, '');
  }
  const parts = next.split('.');
  if (parts[1] && parts[1].length > 2) {
    next = `${parts[0]}.${parts[1].slice(0, 2)}`;
  }
  form[field] = next;
};

/**
 * 失焦时规范为两位小数
 */
const handleAmountBlur = (field: 'contractAmount' | 'price') => {
  if (!form[field] || String(form[field]).trim() === '') return;
  form[field] = formatAmountTwoDecimals(form[field]);
};

/**
 * 重置表单
 */
const resetForm = () => {
  form.contractAmount = '';
  form.paymentMethod = '';
  form.billingCycle = '';
  form.contractPeriod = '';
  form.pricingWay = '';
  form.price = '';
  form.pricingUnit = '';
  form.paymentStageList = createDefaultPaymentStages();
  dateRange.value = null; // 清空日期选择器
};

/**
 * 关闭弹窗
 */
const handleClose = () => {
  if (submitting.value) {
    ElMessage.warning('操作进行中，请稍候...');
    return;
  }
  resetForm();
  emit('update:modelValue', false);
};

/**
 * 表单验证
 */
const validateForm = (): boolean => {
  if (!form.paymentMethod) {
    ElMessage.warning('请选择付款方式');
    return false;
  }

  // 全款使用 agreementAmount 作为合同金额
  if (!needPrepayAmount.value && !needBillingCycleInline.value) {
    if (!form.contractAmount || form.contractAmount.trim() === '') {
      ElMessage.warning('请输入合同金额');
      return false;
    }

    const amountNum = parseFloat(form.contractAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      ElMessage.warning('请输入有效的合同金额');
      return false;
    }
  }

  // 预付款使用 contractAmount 作为合同金额，按量计费仍使用独立的定价字段
  if (needPrepayAmount.value) {
    if (!form.contractAmount || form.contractAmount.trim() === '') {
      ElMessage.warning('请输入合同金额');
      return false;
    }

    const contractAmount = parseFloat(form.contractAmount);
    if (isNaN(contractAmount) || contractAmount <= 0) {
      ElMessage.warning('请输入有效的合同金额');
      return false;
    }

    if (!form.paymentStageList.length) {
      ElMessage.warning('请至少添加一个付款阶段');
      return false;
    }

    const stageTotal = form.paymentStageList.reduce((total, stage) => total + Number(stage.amount), 0);
    // 首付款不展示付款时间，仅校验金额；其余阶段需同时校验金额与付款时间
    if (form.paymentStageList.some((stage, index) => !stage.amount || Number(stage.amount) <= 0 || (index !== 0 && !stage.payTime))) {
      ElMessage.warning('请完善付款阶段金额和付款时间');
      return false;
    }

    for (let index = 1; index < form.paymentStageList.length; index += 1) {
      const previousPayTime = form.paymentStageList[index - 1].payTime;
      const currentPayTime = form.paymentStageList[index].payTime;
      // 首付款无付款时间时，从第 2 笔起再做时间先后校验
      if (!previousPayTime || !currentPayTime) continue;
      if (currentPayTime < previousPayTime) {
        ElMessage.warning(`第${index + 1}笔付款时间不能早于第${index}笔付款时间`);
        return false;
      }
    }

    if (Math.abs(stageTotal - contractAmount) > 0.01) {
      ElMessage.warning('付款阶段金额合计必须等于合同金额');
      return false;
    }
  }

  // 按量计费验证出账周期、定价信息、价格和计量单位
  if (needBillingCycleInline.value) {
    if (!form.billingCycle) {
      ElMessage.warning('请选择出账周期');
      return false;
    }

    if (!form.pricingWay) {
      ElMessage.warning('请选择计量方式');
      return false;
    }

    if (!form.price || form.price.trim() === '') {
      ElMessage.warning(isPayAsYouGoPeriod.value ? '请输入周期价格' : '请输入单次价格');
      return false;
    }

    const priceNum = parseFloat(form.price);
    if (isNaN(priceNum) || priceNum < 0) {
      ElMessage.warning(isPayAsYouGoPeriod.value ? '请输入有效的周期价格' : '请输入有效的单次价格');
      return false;
    }

    if (!form.pricingUnit) {
      ElMessage.warning('请选择计量单位');
      return false;
    }
  }

  if (!form.contractPeriod || form.contractPeriod.trim() === '') {
    ElMessage.warning('请选择合同有效期');
    return false;
  }

  return true;
};

/**
 * 确认并进入下一步
 */
const handleConfirm = async () => {
  // 表单验证
  if (!validateForm()) {
    return;
  }

  // 检查是否有合同ID
  if (!agreementInfo.value.id) {
    ElMessage.warning('合同信息不完整，请重新加载');
    return;
  }

  submitting.value = true;
  try {
    // 解析合同有效期
    const periodMatch = form.contractPeriod.match(/(\d{4}-\d{2}-\d{2})\s*至\s*(\d{4}-\d{2}-\d{2})/);
    if (!periodMatch) {
      ElMessage.warning('合同有效期格式不正确');
      submitting.value = false;
      return;
    }

    const [, validStartTime, validEndTime] = periodMatch;

    const submitData: AgreementConfirmDto = {
      id: String(agreementInfo.value.id),
      agreementAmount: needPrepayAmount.value ? Number(form.contractAmount) : needBillingCycleInline.value ? 0 : Number(form.contractAmount),
      paymentMethod: form.paymentMethod,
      prepaidAmount: 0,
      billingCycle: needBillingCycleInline.value ? form.billingCycle || '' : '',
      validStartTime: `${validStartTime} 00:00:00`,
      validEndTime: `${validEndTime} 23:59:59`,
      pricingWay: needBillingCycleInline.value ? form.pricingWay : '',
      price: needPrepayAmount.value || needBillingCycleInline.value ? Number(form.price) : 0,
      pricingUnit: needBillingCycleInline.value ? form.pricingUnit : '',
      paymentStages: needPrepayAmount.value ? buildPaymentStageList() : undefined
    };

    // 提交确认合同信息
    const res = await confirmAgreement(submitData, props.contractData.clientRole);
    if (res.data !== undefined || res.code === 200 || res.code === 0) {
      ElMessage.success('确认成功');
      // 传递表单数据和签署方式（通过URL参数传递）
      emit('confirm', {
        ...form,
        contractAmount: form.contractAmount,
        signType: agreementInfo.value.signType,
        orderId: props.contractData.orderId
      });

      emit('update:modelValue', false);
    } else {
      ElMessage.error(res.msg || '确认失败');
    }
  } catch (error) {
    console.error('确认合同信息失败:', error);
    ElMessage.error('确认失败，请稍后重试');
  } finally {
    submitting.value = false;
  }
};
</script>

<style scoped lang="scss">
.confirm-contract-dialog {
  :deep(.el-dialog) {
    border-radius: 12px;
    background: #ffffff;
  }

  :deep(.el-dialog__header) {
    padding: 20px 24px;
    border-bottom: 1px solid #e4e7ed;
  }

  :deep(.el-dialog__title) {
    width: 95px;
    height: 22px;
    font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30';
    font-weight: normal;
    font-size: 16px;
    color: #000000;
    line-height: 22px;
    text-align: left;
    font-style: normal;
    text-transform: none;
  }

  :deep(.el-dialog__body) {
    padding: 24px;
    height: 697px;
    overflow-y: auto;
  }

  :deep(.el-dialog__footer) {
    padding: 16px 24px;
    border-top: 1px solid #e4e7ed;
  }
}

// 提示信息
.dialog-tip {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 210px;
  height: 21px;
  margin-bottom: 20px;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30';
  font-weight: normal;
  font-size: 12px;
  color: #1777ff;
  line-height: 21px;
  text-align: left;
  font-style: normal;
  text-transform: none;

  span {
    font-size: 12px;
    color: #1777ff;
    line-height: 21px;
  }
}

// 合同信息卡片
.contract-info-card {
  margin-bottom: 20px;

  .info-row {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px 24px;
    margin-bottom: 16px;

    &:last-child {
      margin-bottom: 0;
    }

    &.single-column {
      grid-template-columns: 1fr;
    }
  }

  .info-field {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
  }

  .label {
    flex-shrink: 0;
    width: 96px;
    margin-bottom: 0;
    font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30';
    font-weight: normal;
    font-size: 14px;
    color: #333333;
    line-height: 40px;
    text-align: right;
    white-space: nowrap;
    font-style: normal;
    text-transform: none;

    &.required::before {
      content: '*';
      color: #ff4d4f;
      margin-right: 4px;
    }
  }

  .info-input {
    flex: 1;
    width: auto;
    min-width: 0;

    :deep(.el-input__wrapper) {
      height: 40px;
    }

    :deep(.el-input.is-disabled .el-input__wrapper) {
      height: 40px;
      background: #e7e7e7;
      border-radius: 4px;
    }
  }
}

// 付款阶段
.payment-stage-row {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 16px;

  > .label {
    flex-shrink: 0;
    width: 96px;
    margin-bottom: 0;
    font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30';
    font-weight: normal;
    font-size: 14px;
    color: #333333;
    line-height: 40px;
    text-align: right;
    white-space: nowrap;
    font-style: normal;
    text-transform: none;

    &.required::before {
      content: '*';
      color: #ff4d4f;
      margin-right: 4px;
    }
  }
}

.payment-stage-panel {
  box-sizing: border-box;
  flex: 1;
  width: auto;
  min-width: 0;
  padding: 10px 28px 14px 12px;
  background: #f7faff;
  border: 1px solid #e6edf7;
  border-radius: 8px;
}

.payment-stage-item {
  display: grid;
  grid-template-columns: 104px minmax(150px, 1fr) 72px minmax(180px, 1.25fr);
  align-items: center;
  column-gap: 8px;
  min-height: 44px;
}

.stage-label,
.stage-time-label {
  flex-shrink: 0;
  font-size: 14px;
  color: #34405a;
  line-height: 22px;
  white-space: nowrap;
}

.stage-time-placeholder {
  display: block;
  width: 100%;
  min-height: 1px;
}

.stage-date-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;

  &.is-first-stage {
    justify-content: flex-end;
  }
}

.stage-amount-input,
.stage-date-picker {
  width: 100%;
  min-width: 0;

  :deep(.el-input__wrapper) {
    height: 36px;
    border-radius: 6px;
  }
}

.stage-date-picker {
  flex: 1;
}

.stage-delete-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  padding: 0;
  background: transparent;
  border: 0;
  cursor: pointer;
}

.stage-delete-icon {
  position: relative;
  display: inline-block;
  width: 15px;
  height: 15px;
  border: 1px solid #ff4d4f;
  border-radius: 50%;

  &::after {
    content: '';
    position: absolute;
    top: 6px;
    left: 3px;
    width: 7px;
    height: 1px;
    background: #ff4d4f;
  }
}

.add-stage-btn {
  display: block;
  height: 32px;
  margin: 12px auto 0;
  padding: 0 12px;
  border-radius: 4px;
  font-size: 12px;
}

.dialog-footer-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

// 温馨提示
.warm-tip {
  width: auto;
  height: 21px;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30';
  font-weight: normal;
  font-size: 12px;
  color: #999999;
  line-height: 21px;
  text-align: center;
  font-style: normal;
  text-transform: none;
}

// 底部按钮：与其他弹窗一致居中
.footer-btns {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 16px;

  .el-button {
    min-width: 76px;
    height: 36px;
  }

  .confirm-btn {
    min-width: 131px;
    height: 36px;
    background: #177fff;
    border-radius: 4px;
  }
}

// 输入框样式调整
:deep(.el-input__wrapper) {
  background-color: #fff;
}

:deep(.el-select .el-input__wrapper) {
  background-color: #fff;
}

// 日历图标
.calendar-icon {
  width: 16px;
  height: 16px;
  cursor: pointer;
}

// 合同有效期展示
.contract-period-display {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  width: 100%;
  height: 40px;
  padding: 0 12px;
  background: #f5f7fa;
  border-radius: 4px;
  color: #606266;
  font-size: 14px;
  line-height: 40px;

  span {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

// 合同有效期行
.contract-period-row {
  position: relative;
}

// 按量计费定价信息行（参考上架管理）
.pricing-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  flex: 1;
  min-width: 0;
}

.pricing-control {
  width: 100%;

  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper) {
    height: 40px;
  }
}

// 定价信息行
.pricing-row {
  .pricing-group {
    flex: 1;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
  }

  .pricing-control {
    width: 100%;

    :deep(.el-input__wrapper),
    :deep(.el-select__wrapper) {
      height: 40px;
    }
  }
}
</style>
