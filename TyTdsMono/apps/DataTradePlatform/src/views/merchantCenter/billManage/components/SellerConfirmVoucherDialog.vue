<!--
  标题：         SellerConfirmVoucherDialog.vue
  功能：         卖方账单管理 - 确认/驳回买方支付凭证弹窗（回显走 sellerConfirmInfo；确认/驳回暂不对接）
  当前版本：     1.3
  开发信息：     Created by 姚磊 on 2026-08-04
                2026-08-05 姚磊 支付凭证相关功能联调
 -->
<template>
  <el-dialog
    v-model="visible"
    :title="dialogTitle"
    width="720px"
    class="seller-confirm-voucher-dialog"
    destroy-on-close
    :close-on-click-modal="false"
    @closed="handleClosed"
  >
    <div v-loading="loading" class="confirm-voucher-body">
      <div class="summary-card">
        <div class="summary-row">
          <span class="summary-label">账期</span>
          <span class="summary-value">{{ formatBillPeriod(detail.billPeriod) }}</span>
        </div>
        <div class="summary-row">
          <span class="summary-label">产品名称</span>
          <span class="summary-value">{{ detail.productName || '' }}</span>
        </div>
        <div class="summary-row">
          <span class="summary-label">使用方/买方</span>
          <span class="summary-value">{{ detail.buyerName || '' }}</span>
        </div>
        <div class="summary-row">
          <span class="summary-label">账单金额</span>
          <span class="summary-value is-amount">{{ formatAmountText(detail.billAmount) }}</span>
        </div>
        <div class="summary-row">
          <span class="summary-label">备注</span>
          <span class="summary-value">{{ detail.remark || '' }}</span>
        </div>
        <div class="summary-row">
          <span class="summary-label">上传时间</span>
          <span class="summary-value">{{ detail.uploadTime || '' }}</span>
        </div>
      </div>

      <!-- 确认态：只读展示买方支付凭证（复用 DragFileUpload 已完成样式，禁用上传/删除） -->
      <div v-if="viewMode === 'confirm'" class="file-block">
        <div class="block-title">支付凭证</div>
        <drag-file-upload
          v-if="paymentOssId"
          v-model="paymentOssId"
          :file-name="paymentFileName"
          :file-url="paymentFileUrl"
          disabled
        />
      </div>

      <!-- 驳回态：填写驳回原因 -->
      <div v-else class="reject-block">
        <div class="block-title is-required">
          <span class="required-star">*</span>
          驳回原因
        </div>
        <el-input
          v-model="rejectReason"
          type="textarea"
          :rows="4"
          maxlength="500"
          show-word-limit
          placeholder="例如:凭证不清晰，请重新上传银行回单、金额与订单不符，请核对后重新上传"
        />
        <div class="reject-tip">请详细填写驳回原因，使用方/需求方将根据原因重新上传凭证</div>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <template v-if="viewMode === 'confirm'">
          <el-button class="btn-reject" :disabled="loading || submitting" @click="handleGoReject">驳回</el-button>
          <el-button type="primary" :loading="submitting" :disabled="loading" @click="handleApprove">确认</el-button>
        </template>
        <template v-else>
          <el-button :disabled="submitting" @click="handleBackConfirm">返回</el-button>
          <el-button type="danger" :loading="submitting" @click="handleReject">确认驳回</el-button>
        </template>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { getBillSellerConfirmInfo, approveBillAudit, rejectBillAudit } from '@/api/dataManagement/billManage';
import type { BillSellerConfirmInfoVo } from '@/api/dataManagement/billManage/types';

const emit = defineEmits<{
  success: [];
}>();

type ViewMode = 'confirm' | 'reject';

const visible = ref(false);
const loading = ref(false);
const submitting = ref(false);
const viewMode = ref<ViewMode>('confirm');
const rejectReason = ref('');

/** 回显数据（含办理所需 auditId / taskId） */
const confirmInfo = ref<BillSellerConfirmInfoVo>({});

const detail = reactive({
  billPeriod: '',
  productName: '',
  buyerName: '',
  billAmount: '' as number | string,
  remark: '',
  uploadTime: ''
});

/** 确认弹窗下方支付凭证只读回显 */
const paymentOssId = ref('');
const paymentFileName = ref('');
const paymentFileUrl = ref('');

const dialogTitle = computed(() => (viewMode.value === 'confirm' ? '确认支付凭证' : '驳回支付凭证'));

const formatAmount = (amount?: number | string) => {
  if (amount === undefined || amount === null || amount === '') return '';
  const num = Number(amount);
  if (Number.isNaN(num)) return String(amount);
  return num.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

/** 无金额时显示空白，有值时带 ¥ */
const formatAmountText = (amount?: number | string) => {
  const text = formatAmount(amount);
  return text ? `¥ ${text}` : '';
};

/** 2026-07 -> 2026年7月；无值返回空白 */
const formatBillPeriod = (period?: string) => {
  if (!period) return '';
  const matched = period.match(/^(\d{4})-(\d{1,2})$/);
  if (matched) return `${matched[1]}年${Number(matched[2])}月`;
  return period;
};

const resetState = () => {
  viewMode.value = 'confirm';
  rejectReason.value = '';
  confirmInfo.value = {};
  detail.billPeriod = '';
  detail.productName = '';
  detail.buyerName = '';
  detail.billAmount = '';
  detail.remark = '';
  detail.uploadTime = '';
  paymentOssId.value = '';
  paymentFileName.value = '';
  paymentFileUrl.value = '';
};

/** 按 sellerConfirmInfo 回填弹窗 */
const fillFromConfirmInfo = (data: BillSellerConfirmInfoVo) => {
  confirmInfo.value = data;
  detail.billPeriod = data.billPeriod || '';
  detail.productName = data.productName || '';
  detail.buyerName = data.buyerName || '';
  detail.billAmount = data.billAmount ?? '';
  detail.remark = data.remark || '';
  detail.uploadTime = data.uploadTime || '';
  paymentOssId.value = data.buyerPaymentVoucherOssId || '';
  paymentFileName.value = data.buyerPaymentVoucherName || '';
  paymentFileUrl.value = data.buyerPaymentVoucherUrl || '';
};

/**
 * 打开弹窗：GET /bill/sellerConfirmInfo/{billId} 回显
 */
const open = async (payload: { billId?: number | string }) => {
  const billId = payload?.billId;
  if (billId == null || billId === '') {
    ElMessage.warning('缺少账单ID，无法打开确认弹窗');
    return;
  }
  visible.value = true;
  loading.value = true;
  resetState();
  try {
    const res: any = await getBillSellerConfirmInfo(billId);
    fillFromConfirmInfo(res?.data ?? {});
  } catch {
    // 错误提示由全局 request 拦截器处理
  } finally {
    loading.value = false;
  }
};

/** 确认通过：POST /billAudit/approve */
const handleApprove = async () => {
  const auditId = confirmInfo.value.auditId;
  if (auditId == null || auditId === '') {
    ElMessage.warning('缺少审批单ID，无法确认');
    return;
  }
  submitting.value = true;
  try {
    await approveBillAudit({
      auditId,
      taskId: confirmInfo.value.taskId
    });
    ElMessage.success('确认成功');
    visible.value = false;
    emit('success');
  } catch {
    // 错误提示由全局 request 拦截器处理
  } finally {
    submitting.value = false;
  }
};

const handleGoReject = () => {
  viewMode.value = 'reject';
  rejectReason.value = '';
};

const handleBackConfirm = () => {
  viewMode.value = 'confirm';
};

/** 确认驳回：POST /billAudit/reject，message 为驳回原因 */
const handleReject = async () => {
  const message = rejectReason.value.trim();
  if (!message) {
    ElMessage.warning('请填写驳回原因');
    return;
  }
  const auditId = confirmInfo.value.auditId;
  if (auditId == null || auditId === '') {
    ElMessage.warning('缺少审批单ID，无法驳回');
    return;
  }
  submitting.value = true;
  try {
    await rejectBillAudit({
      auditId,
      taskId: confirmInfo.value.taskId,
      message
    });
    ElMessage.success('已驳回');
    visible.value = false;
    emit('success');
  } catch {
    // 错误提示由全局 request 拦截器处理
  } finally {
    submitting.value = false;
  }
};

const handleClosed = () => {
  resetState();
};

defineExpose({ open });
</script>

<style scoped lang="scss">
.confirm-voucher-body {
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
    color: #3bd92c;
    font-weight: 600;
  }
}

.block-title {
  margin-bottom: 10px;
  font-size: 14px;
  color: #303133;
  line-height: 22px;

  &.is-required {
    color: #f53f3f;
  }

  .required-star {
    margin-right: 4px;
    color: #f53f3f;
  }
}

.file-block {
  margin-bottom: 8px;
}

.reject-block {
  .reject-tip {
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

  .btn-reject {
    color: #f56c6c;
    border-color: #f56c6c;
    background: #fff;

    &:hover,
    &:focus {
      color: #fff;
      border-color: #f56c6c;
      background: #f56c6c;
    }
  }
}
</style>

<style lang="scss">
.seller-confirm-voucher-dialog.el-dialog {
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
