<!--
  标题：         OrderReview.vue
  功能：         订单审核
  当前版本：     2.0
  创建信息：     Created by 李杰 on 2026-06-11
  修改记录：
  修改人：       李杰
    -  2026-07-16：对接卖方订单审核接口
    -  2026-08-22：按新 UI 拆分为三块信息区域（订单信息 / 使用方信息 / 合同签署），使用字典展示订单类型
 -->
<script setup lang="ts" name="OrderReview">
import { reactive, ref, computed, nextTick } from 'vue';
import { ElMessage, FormInstance } from 'element-plus';
import { auditSellerOrder, type SellerOrderAuditParams } from '@/api/merchantCenter/orderManage';
import { fetchSellerSelectableContractTemplates } from '@/api/contractTemplate';
import type { ContractTemplateVo } from '@/api/contractTemplate/types';
import { useOrderDict } from '@/composables/useOrderDict';

interface OrderInfo {
  orderId: number | string;
  orderNo: string;
  orderType: string | number;
  productName: string;
  quantity: number | string;
  pricingUnit: string; // 计量单位（次/月/年 等），无则为空
  totalAmount: number | string; // 订单金额，用于判断体验订单是否为免费
  buyerName: string;
  industryCatName: string;
  usage: string;
}

const dialogVisible = ref<boolean>(false);
const submitting = ref<boolean>(false);
const addFormRef = ref<FormInstance>();
const contractTemplateList = ref<ContractTemplateVo[]>([]);
const templateLoading = ref<boolean>(false);

const { getOrderTypeText, getPricingUnitText } = useOrderDict();

const orderInfo = ref<OrderInfo>({
  orderId: 0,
  orderNo: '',
  orderType: '',
  productName: '',
  quantity: '',
  pricingUnit: '',
  totalAmount: '',
  buyerName: '',
  industryCatName: '',
  usage: ''
});

/**
 * 是否为"免费体验订单"
 * 判定规则：订单类型 = 2（体验订单）且 订单金额 <= 0（或未提供）
 * 免费体验订单简化审核：无需填写合同模版/合同名称/签署方式，仅保留基础信息展示与审核备注
 */
const isFreeExperienceOrder = computed(() => {
  const type = String(orderInfo.value.orderType ?? '');
  if (type !== '2') return false;
  const amount = Number(orderInfo.value.totalAmount);
  return !amount || Number.isNaN(amount) || amount <= 0;
});

/** 是否为体验订单（不论金额）——用于隐藏"购买数量/周期" */
const isExperienceOrder = computed(() => String(orderInfo.value.orderType ?? '') === '2');

const form = reactive({
  contractTemplateId: '',
  contractName: '', // 合同名称
  signType: '2', // 默认线下合同
  auditRemark: ''
});

// 免费体验订单不需要合同相关字段的校验
const rules = computed(() => {
  if (isFreeExperienceOrder.value) return {};
  return {
    contractTemplateId: [{ required: true, message: '请选择合同模版', trigger: 'change' }],
    contractName: [{ required: true, message: '请输入合同名称', trigger: 'blur' }],
    signType: [{ required: true, message: '请选择合同签署方式', trigger: 'change' }]
  };
});

// 展示用：购买数量 + 单位（如"100次"），无单位时仅展示数量
const quantityDisplay = computed(() => {
  const q = orderInfo.value.quantity;
  if (q === '' || q === null || q === undefined) return '无';
  const unitText = orderInfo.value.pricingUnit ? getPricingUnitText(orderInfo.value.pricingUnit) : '';
  return unitText ? `${q}${unitText}` : String(q);
});

// 展示用：订单类型（走字典）
const orderTypeDisplay = computed(() => {
  return orderInfo.value.orderType !== '' && orderInfo.value.orderType !== null && orderInfo.value.orderType !== undefined
    ? getOrderTypeText(orderInfo.value.orderType) : '无';
});

// 加载合同模版列表
const loadContractTemplates = async () => {
  templateLoading.value = true;
  try {
    // 使用「当前卖家可选合同模版」接口：管理员已发布 + 本企业已发布
    const res = await fetchSellerSelectableContractTemplates();
    const data = (res as any).data ?? res;
    // 后端返回结构可能为数组或分页对象，做兼容
    if (Array.isArray(data)) {
      contractTemplateList.value = data;
    } else if (data && Array.isArray(data.rows)) {
      contractTemplateList.value = data.rows;
    } else {
      contractTemplateList.value = [];
    }
  } catch (err) {
    console.error('加载合同模版失败:', err);
    ElMessage.error('加载合同模版失败');
  } finally {
    templateLoading.value = false;
  }
};

// 处理合同模版选择变化
const handleTemplateChange = (value: string) => {
  const selectedTemplate = contractTemplateList.value.find((item) => String(item.id) === value);
  if (selectedTemplate) {
    form.contractName = selectedTemplate.templateName || '';
  }
};

// 打开审核弹窗
const open = (row: any) => {
  orderInfo.value = {
    orderId: row.orderId,
    orderNo: row.orderNo,
    orderType: row.orderType ?? '',
    productName: row.productName ?? '',
    quantity: row.quantity ?? '',
    // pricingUnit 目前后端未必返回，做兜底
    pricingUnit: row.pricingUnit ?? row.pricing_unit ?? '',
    totalAmount: row.totalAmount ?? '',
    buyerName: row.buyerName ?? '',
    industryCatName: row.industryCatName ?? '',
    usage: row.usage ?? ''
  };
  // 重置表单
  form.contractTemplateId = '';
  form.contractName = '';
  form.signType = '2';
  form.auditRemark = '';
  dialogVisible.value = true;
  // 弹窗渲染后清除历史校验态，避免复用弹窗时残留红字提示
  nextTick(() => {
    addFormRef.value?.clearValidate();
  });
  // 免费体验订单无需展示合同模版下拉，跳过接口请求
  if (!isFreeExperienceOrder.value) {
    loadContractTemplates();
  }
};

const handleCloseAdd = () => {
  dialogVisible.value = false;
  addFormRef.value?.resetFields();
};

// 审核通过
const handleSubmit = async () => {
  if (!addFormRef.value) return;

  await addFormRef.value.validate(async (valid) => {
    if (!valid) return;

    submitting.value = true;
    try {
      // 免费体验订单：合同相关字段不参与提交
      const params: SellerOrderAuditParams = isFreeExperienceOrder.value
        ? ({
            orderId: orderInfo.value.orderId,
            approved: true,
            auditRemark: form.auditRemark || undefined
          } as SellerOrderAuditParams)
        : {
            orderId: orderInfo.value.orderId,
            contractTemplateId: form.contractTemplateId,
            contractName: form.contractName,
            signType: form.signType,
            approved: true,
            auditRemark: form.auditRemark || undefined
          };

      await auditSellerOrder(params);
      ElMessage.success('审核成功');
      dialogVisible.value = false;
      emit('success');
    } catch (err) {
      console.error('审核失败:', err);
      ElMessage.error('审核失败');
    } finally {
      submitting.value = false;
    }
  });
};

// 审核驳回
const handleReject = async () => {
  if (!form.auditRemark) {
    ElMessage.warning('驳回时请填写审核备注');
    return;
  }

  submitting.value = true;
  try {
    // 免费体验订单：合同相关字段不参与提交
    const params: SellerOrderAuditParams = isFreeExperienceOrder.value
      ? ({
          orderId: orderInfo.value.orderId,
          approved: false,
          auditRemark: form.auditRemark
        } as SellerOrderAuditParams)
      : {
          orderId: orderInfo.value.orderId,
          contractTemplateId: form.contractTemplateId || '0',
          contractName: form.contractName || '驳回',
          signType: form.signType,
          approved: false,
          auditRemark: form.auditRemark
        };

    await auditSellerOrder(params);
    ElMessage.success('驳回成功');
    dialogVisible.value = false;
    emit('success');
  } catch (err) {
    console.error('驳回失败:', err);
    ElMessage.error('驳回失败');
  } finally {
    submitting.value = false;
  }
};

const emit = defineEmits(['success']);

defineExpose({ open });
</script>

<template>
  <el-dialog v-model="dialogVisible" title="订单审核" width="720px" align-center :close-on-click-modal="false" class="order-review-dialog">
    <!-- 第一块：订单基本信息（只读） -->
    <div class="info-block">
      <div class="info-row">
        <div class="info-item">
          <span class="info-label">订单编号</span>
          <span class="info-value">{{ orderInfo.orderNo || '无' }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">订单类型</span>
          <span class="info-value">{{ orderTypeDisplay }}</span>
        </div>
      </div>
      <div class="info-row">
        <div class="info-item">
          <span class="info-label">产品名称</span>
          <span class="info-value">{{ orderInfo.productName || '无' }}</span>
        </div>
        <div v-if="!isExperienceOrder" class="info-item">
          <span class="info-label">购买数量/周期</span>
          <span class="info-value">{{ quantityDisplay }}</span>
        </div>
      </div>
    </div>

    <!-- 第二块：使用方信息（只读） -->
    <div class="info-block">
      <div class="info-row">
        <div class="info-item">
          <span class="info-label">使用方信息</span>
          <span class="info-value">{{ orderInfo.buyerName || '无' }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">应用行业</span>
          <span class="info-value">{{ orderInfo.industryCatName || '无' }}</span>
        </div>
      </div>
      <div class="info-row">
        <div class="info-item info-item-full">
          <span class="info-label">使用目的及方式</span>
          <span class="info-value">{{ orderInfo.usage || '无' }}</span>
        </div>
      </div>
    </div>

    <!-- 第三块：合同签署表单（免费体验订单无需展示合同相关字段） -->
    <el-form ref="addFormRef" :model="form" :rules="rules" label-width="110px" class="review-form">
      <template v-if="!isFreeExperienceOrder">
        <el-row :gutter="20" class="contract-row">
          <el-col :span="12">
            <el-form-item label="选择合同模版" prop="contractTemplateId">
              <el-select
                v-model="form.contractTemplateId"
                placeholder="请选择合同模版"
                :loading="templateLoading"
                filterable
                @change="handleTemplateChange"
              >
                <el-option v-for="item in contractTemplateList" :key="item.id" :label="item.templateName" :value="String(item.id)">
                  <span style="float: left">{{ item.templateName }}</span>
                  <span style="float: right; color: #8492a6; font-size: 12px">{{ item.templateNo }}</span>
                </el-option>
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="合同名称" prop="contractName">
              <el-input v-model="form.contractName" placeholder="请输入合同名称" maxlength="100" show-word-limit />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="合同签署方式" prop="signType">
          <el-radio-group v-model="form.signType">
            <el-radio value="1" label="线上合同" disabled></el-radio>
            <el-radio value="2" label="线下合同"></el-radio>
          </el-radio-group>
        </el-form-item>
      </template>
      <el-form-item label="审核备注">
        <el-input v-model="form.auditRemark" type="textarea" :rows="3" placeholder="请输入审核备注（驳回时必填）" maxlength="200" show-word-limit />
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button :loading="submitting" @click="handleReject">驳回</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSubmit">审核</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<style lang="scss" scoped>
.order-review-dialog {
  :deep(.el-dialog__body) {
    padding-top: 10px;
  }
}

.info-block {
  background: #f5f7fa;
  border-radius: 6px;
  padding: 16px 20px;
  margin-bottom: 16px;
}

.info-row {
  display: flex;
  gap: 24px;
  & + .info-row {
    margin-top: 12px;
  }
}

.info-item {
  flex: 1;
  display: flex;
  align-items: flex-start;
  min-width: 0;

  &.info-item-full {
    flex: 1 1 100%;
  }
}

.info-label {
  flex: 0 0 110px;
  color: #909399;
  font-size: 14px;
  line-height: 22px;
  white-space: nowrap;
}

.info-value {
  flex: 1;
  color: #303133;
  font-size: 14px;
  line-height: 22px;
  word-break: break-all;
}

.review-form {
  margin-top: 8px;

  .contract-row {
    margin-bottom: 22px;
  }

  :deep(.el-form-item) {
    margin-bottom: 22px;
  }

  :deep(.el-input),
  :deep(.el-select),
  :deep(.el-textarea) {
    width: 100%;
  }
}

.dialog-footer {
  display: flex;
  justify-content: center;
  gap: 16px;
}
</style>
