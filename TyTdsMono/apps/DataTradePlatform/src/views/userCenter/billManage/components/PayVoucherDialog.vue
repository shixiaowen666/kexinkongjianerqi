<!--
  标题：         PayVoucherDialog.vue
  功能：         买方账单管理 - 上传/重新上传支付凭证弹窗
  当前版本：     1.3
  开发信息：     Created by 姚磊 on 2026-08-04
  修改记录：     2026-08-04 姚磊 上传凭证接口对接
                2026-08-05 姚磊 支付凭证相关功能联调
                2026-09-16 姚磊 上传服务费凭证时，需校验服务费金额是否为0相关逻辑调整
-->
<template>
  <el-dialog
    v-model="visible"
    :title="dialogTitle"
    width="720px"
    class="pay-voucher-dialog"
    destroy-on-close
    :close-on-click-modal="false"
    @closed="handleClosed"
  >
    <div v-loading="loading" class="pay-voucher-body">
      <div class="summary-card">
        <div class="summary-row">
          <span class="summary-label">账期</span>
          <span class="summary-value">{{ formatBillPeriod(payInfo.billPeriod) }}</span>
        </div>
        <div class="summary-row">
          <span class="summary-label">产品名称</span>
          <span class="summary-value">{{ payInfo.productName || '-' }}</span>
        </div>
        <div class="summary-row">
          <span class="summary-label">提供方/卖方</span>
          <span class="summary-value">{{ payInfo.providerName || '-' }}</span>
        </div>
        <div class="summary-row">
          <span class="summary-label">服务费金额</span>
          <span class="summary-value is-amount">¥ {{ formatAmount(payInfo.serviceFeeAmount) }}</span>
        </div>
        <div class="summary-row">
          <span class="summary-label">{{ amountLabel }}</span>
          <span class="summary-value is-amount">¥ {{ formatAmount(payInfo.billAmount) }}</span>
        </div>
        <div v-if="isReupload && payInfo.rejectReason" class="summary-row">
          <span class="summary-label">驳回原因</span>
          <span class="summary-value is-reject">{{ payInfo.rejectReason }}</span>
        </div>
      </div>

      <!-- 服务费支付凭证 -->
      <div class="upload-block">
        <div class="upload-title">
          <span v-if="payInfo.needServiceFeeVoucher !== false" class="required-star">*</span>
          上传服务费支付凭证
        </div>
        <div v-if="payInfo.needServiceFeeVoucher === false" class="service-fee-skip-tip">服务费金额为0，无需上传服务费凭证</div>
        <drag-file-upload
          v-else
          v-model="form.serviceFeeOssId"
          :file-name="form.serviceFeeFileName"
          :file-url="form.serviceFeeFileUrl"
          :file-type="['pdf', 'jpg', 'jpeg', 'png', 'doc', 'docx']"
          :file-size="10"
          drag-text="点击或将文件拖拽到这里上传"
          @uploaded="handleServiceFeeUploaded"
          @removed="handleServiceFeeRemoved"
        />
      </div>

      <div class="upload-block">
        <div class="upload-title">
          <span class="required-star">*</span>
          {{ paymentUploadLabel }}
        </div>
        <drag-file-upload
          v-model="form.paymentOssId"
          :file-name="form.paymentFileName"
          :file-url="form.paymentFileUrl"
          :file-type="['pdf', 'jpg', 'jpeg', 'png', 'doc', 'docx']"
          :file-size="10"
          drag-text="点击或将文件拖拽到这里上传"
          @uploaded="handlePaymentUploaded"
          @removed="handlePaymentRemoved"
        />
      </div>

      <div class="remark-block">
        <div class="upload-title">备注</div>
        <el-input
          v-model="form.remark"
          type="textarea"
          :rows="3"
          maxlength="200"
          placeholder="(选填 例如:对公转账，银行流水号:XXXX;或:发票已开，请查收等)"
        />
        <div class="remark-tip">可填写银行流水号、转账备注、发票信息等，方便提供方核对</div>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain @click="visible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleConfirm">确认上传</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { getBillPayInfo, uploadBuyerBillVoucher } from '@/api/dataManagement/billManage';
import type { BillPayInfoVo } from '@/api/dataManagement/billManage/types';
import type { DragFileUploadResult } from '@/components/DragFileUpload/types';

const emit = defineEmits<{
  success: [];
}>();

const visible = ref(false);
const loading = ref(false);
const submitting = ref(false);
const payInfo = ref<BillPayInfoVo>({});

const form = reactive({
  serviceFeeOssId: '',
  serviceFeeFileName: '',
  serviceFeeFileUrl: '',
  paymentOssId: '',
  paymentFileName: '',
  paymentFileUrl: '',
  remark: ''
});

/** 凭证驳回(-3) 为重新上传 */
const isReupload = computed(() => String(payInfo.value.paymentStatus ?? '') === '-3');

const dialogTitle = computed(() => (isReupload.value ? '重新上传支付凭证' : '上传支付凭证'));

const amountLabel = computed(() => (isReupload.value ? '订单金额' : '账期金额'));

const paymentUploadLabel = computed(() => (isReupload.value ? '上传订单支付凭证' : '上传账期支付凭证'));

const formatAmount = (amount?: number | string) => {
  if (amount === undefined || amount === null || amount === '') return '0.00';
  const num = Number(amount);
  if (Number.isNaN(num)) return String(amount);
  return num.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

/** 2026-07 -> 2026年7月 */
const formatBillPeriod = (period?: string) => {
  if (!period) return '-';
  const matched = period.match(/^(\d{4})-(\d{1,2})$/);
  if (matched) return `${matched[1]}年${Number(matched[2])}月`;
  return period;
};

const resetForm = () => {
  form.serviceFeeOssId = '';
  form.serviceFeeFileName = '';
  form.serviceFeeFileUrl = '';
  form.paymentOssId = '';
  form.paymentFileName = '';
  form.paymentFileUrl = '';
  form.remark = '';
};

const fillFormFromPayInfo = (data: BillPayInfoVo, skipFileEcho = false) => {
  // 重新上传：两份凭证不做回显，强制重新上传
  if (!skipFileEcho) {
    form.serviceFeeOssId = data.buyerServiceFeeVoucherOssId || '';
    form.serviceFeeFileName = data.buyerServiceFeeVoucherName || '';
    form.serviceFeeFileUrl = data.buyerServiceFeeVoucherUrl || '';
    form.paymentOssId = data.buyerPaymentVoucherOssId || '';
    form.paymentFileName = data.buyerPaymentVoucherName || '';
    form.paymentFileUrl = data.buyerPaymentVoucherUrl || '';
  }
  form.remark = data.remark || '';
};

const handleServiceFeeUploaded = (data: DragFileUploadResult) => {
  form.serviceFeeFileName = data.fileName;
  form.serviceFeeFileUrl = data.url;
};

const handleServiceFeeRemoved = () => {
  form.serviceFeeFileName = '';
  form.serviceFeeFileUrl = '';
};

const handlePaymentUploaded = (data: DragFileUploadResult) => {
  form.paymentFileName = data.fileName;
  form.paymentFileUrl = data.url;
};

const handlePaymentRemoved = () => {
  form.paymentFileName = '';
  form.paymentFileUrl = '';
};

/**
 * 打开弹窗：按 billId 拉取回显
 * 返回 needConfirmServiceFeeChange=true 时先弹二次确认：
 *  - 取消：不打开支付弹窗
 *  - 继续：正常打开支付弹窗
 */
const open = async (payload: { billId?: number | string; paymentStatus?: string | number }) => {
  const billId = payload?.billId;
  if (billId == null || billId === '') {
    ElMessage.warning('缺少账单ID，无法打开支付弹窗');
    return;
  }
  loading.value = true;
  let data: BillPayInfoVo = {};
  try {
    const res: any = await getBillPayInfo(billId);
    data = res?.data ?? {};
  } catch {
    // 接口异常：按原逻辑兜底打开弹窗
  } finally {
    loading.value = false;
  }
  // 存在在途的服务费调整流程：先二次确认
  if (data.needConfirmServiceFeeChange) {
    try {
      await ElMessageBox.confirm('当前存在在途的服务费调整流程，继续签署将作废该流程，是否继续？', '提示', {
        confirmButtonText: '继续',
        cancelButtonText: '取消',
        type: 'warning'
      });
    } catch {
      // 用户点击取消：不打开支付弹窗
      return;
    }
  }
  visible.value = true;
  resetForm();
  payInfo.value = {
    ...data,
    paymentStatus: data.paymentStatus ?? payload.paymentStatus
  };
  // 凭证驳回(-3)重新上传：两份文件不回显
  const skipFileEcho = String(payInfo.value.paymentStatus ?? '') === '-3';
  fillFormFromPayInfo(payInfo.value, skipFileEcho);
};

const handleConfirm = async () => {
  // 服务费金额为 0 时（needServiceFeeVoucher=false），跳过服务费凭证校验
  const needServiceFeeVoucher = payInfo.value.needServiceFeeVoucher !== false;
  if (needServiceFeeVoucher && !form.serviceFeeOssId) {
    ElMessage.warning('请上传服务费支付凭证');
    return;
  }
  if (!form.paymentOssId) {
    ElMessage.warning('请上传支付凭证');
    return;
  }
  const billId = payInfo.value.billId;
  if (billId == null || billId === '') {
    ElMessage.warning('缺少账单ID，无法提交');
    return;
  }
  submitting.value = true;
  try {
    await uploadBuyerBillVoucher({
      billId,
      remark: form.remark,
      paymentOssId: form.paymentOssId,
      // 服务费金额为 0 时不传服务费凭证
      serviceFeeOssId: needServiceFeeVoucher ? form.serviceFeeOssId : ''
    });
    ElMessage.success('上传成功');
    visible.value = false;
    emit('success');
  } catch {
    // 错误提示由全局 request 拦截器处理
  } finally {
    submitting.value = false;
  }
};

const handleClosed = () => {
  resetForm();
  payInfo.value = {};
};

defineExpose({ open });
</script>

<style scoped lang="scss">
.pay-voucher-body {
  min-height: 120px;
}

.summary-card {
  padding: 16px 20px;
  margin-bottom: 20px;
  background: #f2f7ff;
  border-radius: 8px;
}

.summary-row {
  display: flex;
  align-items: flex-start;
  margin-bottom: 12px;
  line-height: 22px;

  &:last-child {
    margin-bottom: 0;
  }
}

.summary-label {
  flex-shrink: 0;
  width: 100px;
  font-size: 14px;
  color: #606266;
}

.summary-value {
  flex: 1;
  min-width: 0;
  font-size: 14px;
  color: #303133;
  word-break: break-all;

  &.is-amount {
    /* 金额改为主题蓝（对齐设计规范 #177fff） */
    color: #177fff;
    font-weight: 600;
  }

  &.is-reject {
    color: #f56c6c;
  }
}

.upload-block {
  margin-bottom: 20px;

  /* 放开 DragFileUpload 默认 max-width: 632px，与上方信息卡左右对齐 */
  :deep(.drag-file-upload) {
    max-width: 100%;
  }
}

// 服务费金额为 0 时：保留标题，用灰色说明占位替代上传组件
.service-fee-skip-tip {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 120px;
  background: #fafafa;
  border: 1px dashed #d9d9d9;
  border-radius: 8px;
  font-size: 13px;
  color: #999999;
  line-height: 22px;
}

.upload-title {
  margin-bottom: 10px;
  font-size: 14px;
  color: #303133;
  line-height: 22px;

  .required-star {
    margin-right: 4px;
    color: #f53f3f;
  }
}

.remark-block {
  .remark-tip {
    margin-top: 8px;
    font-size: 12px;
    color: #909399;
    line-height: 20px;
  }
}

.dialog-footer {
  display: flex;
  justify-content: center;
  gap: 12px;
}
</style>

<style lang="scss">
.pay-voucher-dialog.el-dialog {
  border-radius: 8px;

  .el-dialog__header {
    margin-right: 0;
    padding: 16px 20px;
  }

  .el-dialog__title {
    font-size: 16px;
    font-weight: 600;
    color: #303133;
  }

  .el-dialog__body {
    padding: 8px 20px 4px;
  }

  .el-dialog__footer {
    padding: 16px 20px 20px;
  }
}
</style>
