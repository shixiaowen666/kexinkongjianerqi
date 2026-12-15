<!--
  标题：         ConfirmPayment.vue
  功能：         确认支付凭证弹窗
  说明：         卖方确认买方上传的支付凭证
  当前版本：     1.0
  创建信息：     Created by 李杰 on 2026-06-11
  修改记录：
  修改人：       李杰
    -  2026-07-16：初始化组件
    -  2026-07-18：对接卖方确认支付凭证接口
    -  2026-07-18：确认和驳回使用同一接口，传approved="true"表示确认
    -  2026-07-24：更新为使用统一的v3工作流审核接口（auditId + taskId）
    -  2026-07-30：修改为调用订单详情接口获取数据回显
 -->
<script setup lang="ts">
import { computed, ref, reactive } from 'vue';
import { ElMessage } from 'element-plus/es';
import { getMerchantOrderDetail } from '@/api/dataManagement/orderManagement';
import { approveAudit } from '@/api/dataTrade/orderAudit';
import RejectPage from './RejectPage.vue';
import FileViewer from '@/components/FileViewer/index.vue';

export interface PaymentData {
  orderId?: string;
  orderNo: string;
  productName: string;
  buyer: string;
  amount: string;
  remark: string;
  uploadTime: string;
  voucherName: string;
  voucherUrl?: string;
  voucherOssId?: string | number;
  // 审核单据信息
  auditBillId?: string;
  auditBillTaskId?: string;
}

const emit = defineEmits<{
  (e: 'success'): void;
}>();

const paymentData = reactive<PaymentData>({
  orderId: '',
  orderNo: '',
  productName: '',
  buyer: '',
  amount: '',
  remark: '',
  uploadTime: '',
  voucherName: '',
  voucherUrl: '',
  voucherOssId: '',
  auditBillId: '',
  auditBillTaskId: ''
});

const isLoading = ref(false);
const visible = ref(false);
const rejectPageRef = ref(null);

// 文件预览
const previewVisible = ref(false);
const previewFileUrl = ref<string>('');
const previewFileName = ref('');

const voucherTypeText = computed(() => {
  const extension = paymentData.voucherName.match(/\.([^.]+)$/)?.[1]?.toUpperCase();
  return extension ? `${extension} 文件` : '文件';
});

// 加载订单详情数据
const loadOrderDetail = async (orderId: string) => {
  try {
    const response = await getMerchantOrderDetail(orderId);
    const { data } = response;

    if (!data) {
      ElMessage.warning('未获取到订单详情');
      return;
    }

    // 从订单详情中提取数据
    paymentData.orderNo = data.orderNo || '';
    paymentData.productName = data.productName || '';
    paymentData.buyer = data.buyerName || ''; // 使用方
    paymentData.amount = data.totalAmount ? `¥${data.totalAmount.toLocaleString('zh-CN')}` : '';
    // 备注取买方支付凭证上传时填写的 remark
    paymentData.remark = data.buyerPaymentVoucher?.remark || '无';

    // 获取订单支付凭证（fileType为'payment_buyer'）
    const orderPaymentFile = data.traderOrderFileVoList?.find((file: any) => file.fileType === 'payment_buyer');

    if (orderPaymentFile) {
      paymentData.voucherName = orderPaymentFile.originalName || orderPaymentFile.fileName || '订单支付凭证.pdf';
      paymentData.voucherUrl = orderPaymentFile.fileUrl || '';
      paymentData.voucherOssId = orderPaymentFile.ossId || '';
      paymentData.uploadTime = orderPaymentFile.createTime || '无';
    } else {
      // 如果没有找到订单支付凭证,清空相关字段
      paymentData.voucherName = '';
      paymentData.voucherUrl = '';
      paymentData.voucherOssId = '';
    }
  } catch (error) {
    console.error('加载订单详情失败:', error);
    ElMessage.error('加载订单详情失败');
  }
};

const open = async (data?: Partial<PaymentData>) => {
  if (data) {
    Object.assign(paymentData, data);

    // 如果传入了orderId，调用详情接口获取数据
    if (data.orderId) {
      isLoading.value = true;
      await loadOrderDetail(data.orderId);
      isLoading.value = false;
    }
  }
  visible.value = true;
};

const handleConfirm = async () => {
  if (!paymentData.auditBillId || !paymentData.auditBillTaskId) {
    ElMessage.error('缺少审核单据信息，无法确认');
    return;
  }

  isLoading.value = true;
  try {
    // 使用统一的审核通过接口
    await approveAudit({
      auditId: String(paymentData.auditBillId),
      taskId: String(paymentData.auditBillTaskId),
      message: '确认支付凭证' // 可选的审批意见
    });
    ElMessage.success('支付确认成功');
    visible.value = false;
    emit('success');
  } catch (error) {
    ElMessage.error(error?.msg || '操作失败');
  } finally {
    isLoading.value = false;
  }
};

const handleReject = async () => {
  visible.value = false;
  rejectPageRef.value.open({
    orderId: paymentData.orderId,
    orderNo: paymentData.orderNo,
    buyer: paymentData.buyer,
    amount: paymentData.amount,
    // 传递审核单据信息
    auditBillId: paymentData.auditBillId,
    auditBillTaskId: paymentData.auditBillTaskId
  });
};

// 驳回成功回调
const handleRejectSuccess = () => {
  emit('success');
};

// 预览文件
const handlePreview = () => {
  if (!paymentData.voucherUrl) {
    ElMessage.warning('暂无文件可预览');
    return;
  }
  // 使用fileUrl而不是ossId
  previewFileUrl.value = paymentData.voucherUrl;
  previewFileName.value = paymentData.voucherName || '支付凭证';
  previewVisible.value = true;
};

defineExpose({ open });
</script>

<template>
  <el-dialog v-model="visible" title="确认支付凭证" width="550px" :close-on-click-modal="false" :close-on-press-escape="false" v-loading="isLoading">
    <div class="payment-content">
      <div class="info-row">
        <span class="label">订单编号</span>
        <span class="value">{{ paymentData.orderNo }}</span>
      </div>
      <div class="info-row">
        <span class="label">产品名称</span>
        <span class="value">{{ paymentData.productName }}</span>
      </div>
      <div class="info-row">
        <span class="label">使用方/需求方</span>
        <span class="value">{{ paymentData.buyer }}</span>
      </div>
      <div class="info-row">
        <span class="label">订单金额</span>
        <span class="value amount">{{ paymentData.amount }}</span>
      </div>
      <div class="info-row">
        <span class="label">备注</span>
        <span class="value">{{ paymentData.remark }}</span>
      </div>
      <div class="info-row">
        <span class="label">上传时间</span>
        <span class="value">{{ paymentData.uploadTime }}</span>
      </div>

      <div class="voucher-section">
        <span class="label">支付凭证</span>
        <div class="voucher-card">
          <div class="voucher-icon">
            <svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="#409eff" stroke-width="1.5">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <path d="M14 2v6h6M16 13H8M16 17H8M10 9H8" />
            </svg>
          </div>
          <div class="voucher-info">
            <div class="voucher-name">{{ paymentData.voucherName || '付款凭证.PDF' }}</div>
            <div class="voucher-type">{{ voucherTypeText }}</div>
          </div>
          <div class="voucher-actions">
            <a @click.prevent="handlePreview" class="action-link">在线预览</a>
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleReject" :loading="isLoading" type="primary" plain>驳回</el-button>
        <el-button @click="handleConfirm" :loading="isLoading" type="primary">确定</el-button>
      </div>
    </template>
  </el-dialog>

  <!-- 驳回弹窗 -->
  <RejectPage ref="rejectPageRef" @success="handleRejectSuccess" />

  <!-- 文件预览弹窗 -->
  <FileViewer v-model="previewVisible" :file-url="previewFileUrl" :file-name="previewFileName" :show-download="true" />
</template>

<style lang="scss" scoped>
.payment-content {
  padding: 5px 0;
}

.info-row {
  display: flex;
  padding: 12px 0;
  gap: 12px;

  .label {
    width: 96px;
    flex-shrink: 0;
    white-space: nowrap;
    text-align: right;
    color: #333333;
    font-size: 14px;
  }

  .value {
    color: #262626;
    font-size: 14px;

    &.amount {
      color: #f56c6c;
      font-size: 16px;
    }
  }
}

.voucher-section {
  margin-top: 20px;

  .label {
    width: 96px;
    text-align: right;
    color: #333333;
    font-size: 14px;
    display: block;
    margin-bottom: 12px;
    white-space: nowrap;
  }
}

.voucher-card {
  background: #fafafa;
  border-radius: 7px 7px 7px 7px;
  border: 1px solid #dddbdb;
  padding: 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;

  .voucher-icon {
    flex-shrink: 0;
  }

  .voucher-info {
    flex: 1;

    .voucher-name {
      font-size: 14px;
      color: #262626;
      margin-bottom: 4px;
    }

    .voucher-type {
      text-align: center;
      font-size: 12px;
      color: #999;
    }
  }

  .voucher-actions {
    display: flex;
    gap: 8px;

    .action-link {
      font-size: 13px;
      color: #177fff;
      cursor: pointer;
    }
  }
}

.dialog-footer {
  display: flex;
  justify-content: center;
  gap: 12px;

  :deep(.el-button) {
    width: 100px;
  }
}
</style>
