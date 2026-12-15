<!--
  标题：         RejectPage.vue
  功能：         驳回支付凭证弹窗
  说明：         卖方驳回买方上传的支付凭证并填写驳回原因
  当前版本：     1.1
  创建信息：     Created by 李杰 on 2026-06-11
  修改记录：
  修改人：       李杰
    -  2026-07-16：初始化组件
    -  2026-07-18：对接卖方驳回支付凭证接口
    -  2026-07-18：确认和驳回使用同一接口，传approved="false"表示驳回，驳回后状态变为-3
    -  2026-07-24：更新为使用统一的v3工作流审核接口（auditId + taskId）
 -->
<script setup lang="ts">
import { ref } from 'vue';
import { ElMessage } from 'element-plus';
import { rejectAudit } from '@/api/dataTrade/orderAudit';

interface OrderInfo {
  orderId?: string;
  orderNo: string;
  buyer: string;
  amount: string;
  // 审核单据信息
  auditBillId?: string;
  auditBillTaskId?: string;
}

const emit = defineEmits<{
  (e: 'success'): void;
}>();

const rejectReason = ref('');
const isLoading = ref(false);
const visible = ref(false);
const orderInfo = ref<OrderInfo>({
  orderId: '',
  orderNo: '',
  buyer: '',
  amount: '',
  auditBillId: '',
  auditBillTaskId: ''
});

// 打开驳回弹窗
const open = (info?: Partial<OrderInfo>) => {
  if (info) {
    Object.assign(orderInfo.value, info);
  }
  rejectReason.value = '';
  visible.value = true;
};

// 关闭驳回弹窗
const handleClose = () => {
  visible.value = false;
  rejectReason.value = '';
};

// 确认驳回
const handleConfirm = async () => {
  if (!rejectReason.value.trim()) {
    ElMessage.error('请输入驳回原因');
    return;
  }

  if (!orderInfo.value.auditBillId || !orderInfo.value.auditBillTaskId) {
    ElMessage.error('缺少审核单据信息，无法驳回');
    console.error('auditBillId:', orderInfo.value.auditBillId, 'auditBillTaskId:', orderInfo.value.auditBillTaskId);
    return;
  }

  isLoading.value = true;
  try {
    // 使用统一的审核驳回接口
    await rejectAudit({
      auditId: String(orderInfo.value.auditBillId),
      taskId: String(orderInfo.value.auditBillTaskId),
      message: rejectReason.value.trim()
    });
    ElMessage.success('驳回成功，订单状态已更新为凭证驳回');
    visible.value = false;
    emit('success');
  } catch (error) {
    console.error('驳回支付凭证失败:', error);
    ElMessage.error('操作失败');
  } finally {
    isLoading.value = false;
  }
};

defineExpose({ open });
</script>

<template>
  <el-dialog
    v-model="visible"
    title="驳回支付凭证"
    width="480px"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
    class="signature-dialog"
    @close="handleClose"
  >
    <div class="reject-content">
      <!-- 订单信息 -->
      <div class="order-info">
        <div class="info-item">
          <span class="info-label">订单编号</span>
          <span class="info-value">{{ orderInfo.orderNo }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">使用方/需求方</span>
          <span class="info-value">{{ orderInfo.buyer }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">订单金额</span>
          <span class="info-value amount">{{ orderInfo.amount }}</span>
        </div>
        <div class="info-item">
          <span class="info-label required">驳回原因</span>
        </div>
      </div>
      <!-- 驳回原因 -->
      <el-input
        v-model="rejectReason"
        type="textarea"
        :rows="4"
        class="reason-input"
        placeholder="例如：凭证不清晰，请重新上传银行回单、金额与订单不符，请核对后重新上传"
        resize="none"
      />
      <div class="reason-hint">请详细填写驳回原因，买方/需求方将根据原因重新上传凭证</div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain @click="handleClose">返回</el-button>
        <el-button type="primary" :loading="isLoading" @click="handleConfirm">确认驳回</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<style lang="scss" scoped>
.reject-content {
  .order-info {
    border-radius: 6px;
    padding: 16px;
  }

  .info-item {
    display: flex;
    padding: 8px 0;
    gap: 16px;
  }

  .info-label {
    width: 80px;
    text-align: right;
    font-size: 14px;
    color: #333333;
  }

  .required {
    color: #cc0e0e;
  }

  .info-value {
    font-size: 14px;
    color: #303133;

    &.amount {
      color: #177fff;
      font-weight: 500;
    }
  }
}

.reason-hint {
  font-size: 12px;
  color: #909399;
  margin-bottom: 12px;
  padding: 10px 12px;
  border-radius: 4px;
}

.reason-input {
  width: 100%;

  :deep(.el-textarea__inner) {
    border-radius: 4px;
    resize: none;
    min-height: 100px;
    font-size: 14px;
  }
}

.dialog-footer {
  display: flex;
  justify-content: center;
  gap: 12px;

  :deep(.el-button) {
    width: 100px;
    height: 34px;
    border-radius: 2px;
  }

  .btn-cancel {
    border-color: #d9d9d9;
    color: #606266;

    &:hover {
      background-color: #f5f5f5;
    }
  }
}
</style>
