<!--
  标题：      SettlementBillDialog.vue
  功能：      结算账单弹框
  说明：      展示交付订单的结算账单详情，包含基本信息和周期用量计量列表
  当前版本：  1.0
  创建信息：  Created by 李杰 on 2026-08-11
-->
<template>
  <el-dialog
    v-model="visible"
    title="结算账单"
    width="1200px"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
    destroy-on-close
    @close="handleClose"
  >
    <div v-loading="loading" class="settlement-bill-dialog">
      <!-- 基本信息 -->
      <section class="info-section">
        <div class="section-title">基本信息</div>
        <div class="info-panel">
          <div class="info-row">
            <div class="info-item">
              <span class="info-label">产品名称：</span>
              <span class="info-value">{{ billData?.productName || '-' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">订单编号：</span>
              <span class="info-value">{{ billData?.orderNo || '-' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">绑定数字合约编号：</span>
              <span class="info-value">{{ billData?.contractNo || '-' }}</span>
            </div>
          </div>
          <div class="info-row">
            <div class="info-item">
              <span class="info-label">产品标识：</span>
              <span class="info-value">{{ billData?.productNo || '-' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">交付方式：</span>
              <span class="info-value">{{ billData?.deliveryMethodName || '-' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">数据供方：</span>
              <span class="info-value">{{ billData?.sellerCompanyName || '-' }}</span>
            </div>
          </div>
          <div class="info-row">
            <div class="info-item">
              <span class="info-label">数据需方：</span>
              <span class="info-value">{{ billData?.buyerName || '-' }}</span>
            </div>
          </div>
        </div>
      </section>

      <!-- 周期用量计量 -->
      <section class="table-section">
        <div class="section-title">周期用量计量</div>
        <el-table :data="tableData" border stripe style="width: 100%">
          <el-table-column type="index" label="序号" width="60" />
          <el-table-column prop="billPeriod" label="周期" min-width="120" show-overflow-tooltip />
          <el-table-column label="合约约定最大使用限额" min-width="180" show-overflow-tooltip>
            <template #default="{ row }">
              {{ row.billUseCountLimit || '-' }}
            </template>
          </el-table-column>
          <el-table-column prop="totalUsage" label="本次周期实际使用" min-width="140" show-overflow-tooltip />
          <el-table-column prop="useCountCheckStateName" label="用量校验状态" min-width="130" show-overflow-tooltip>
            <template #default="{ row }">
              <span :class="getCheckStateClass(row.useCountCheckState)">
                {{ row.useCountCheckStateName || '-' }}
              </span>
            </template>
          </el-table-column>
          <el-table-column prop="syncStateName" label="结算同步状态" min-width="160" show-overflow-tooltip>
            <template #default="{ row }">
              <span :class="getSyncStateClass(row.syncState)">
                {{ row.syncStateName || '-' }}
              </span>
            </template>
          </el-table-column>
          <el-table-column prop="billCallBackTime" label="账单回传时间" min-width="180" show-overflow-tooltip />
        </el-table>

        <!-- 分页 -->
        <pagination
          v-show="total > 0"
          v-model:page="queryParams.pageNum"
          v-model:limit="queryParams.pageSize"
          :total="total"
          @pagination="loadBillData"
        />
      </section>
    </div>

    <template #footer>
      <el-button @click="handleClose" type="primary" plain>关闭</el-button>
    </template>
  </el-dialog>
</template>

<script lang="ts" setup name="SettlementBillDialog">
import { ref, watch, reactive } from 'vue';
import { ElMessage } from 'element-plus';
import { getDeliveryOrderBill } from '@/api/deliveryOrder';
import type { DeliveryOrderBillInfo, BillPeriodItem } from '@/api/deliveryOrder/types';

// Props
interface Props {
  modelValue: boolean;
  orderId?: string | number;
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: false,
  orderId: ''
});

// Emits
const emit = defineEmits<{
  'update:modelValue': [value: boolean];
}>();

// Data
const visible = ref(false);
const loading = ref(false);
const billData = ref<DeliveryOrderBillInfo | null>(null);
const tableData = ref<BillPeriodItem[]>([]);
const total = ref(0);

// 分页参数
const queryParams = reactive({
  pageNum: 1,
  pageSize: 10
});

// Watch
watch(
  () => props.modelValue,
  (newVal) => {
    visible.value = newVal;
    if (newVal && props.orderId) {
      // 重置分页
      queryParams.pageNum = 1;
      queryParams.pageSize = 10;
      loadBillData();
    }
  },
  { immediate: true }
);

watch(visible, (newVal) => {
  if (!newVal) {
    emit('update:modelValue', false);
  }
});

// Methods
/**
 * 加载结算账单数据
 */
const loadBillData = async () => {
  if (!props.orderId) {
    ElMessage.warning('订单ID不能为空');
    return;
  }

  loading.value = true;
  try {
    const response: any = await getDeliveryOrderBill(props.orderId);

    // axios拦截器已解包，数据结构：{ code, msg, data: {...}, total, rows }
    const data = response.data || response;

    // 基本信息（不包含rows和total）
    billData.value = {
      code: data.code,
      msg: data.msg,
      total: data.total || 0,
      rows: data.rows || [],
      orderId: data.orderId,
      productId: data.productId,
      productName: data.productName,
      orderNo: data.orderNo,
      productNo: data.productNo,
      contractNo: data.contractNo,
      deliveryMethod: data.deliveryMethod,
      deliveryMethodName: data.deliveryMethodName,
      sellerCompanyName: data.sellerCompanyName,
      buyerName: data.buyerName
    };

    // 分页数据
    tableData.value = data.rows || [];
    total.value = data.total || 0;
  } catch (error) {
    console.error('获取结算账单数据失败:', error);
    tableData.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

/**
 * 获取用量校验状态样式类
 */
const getCheckStateClass = (state: number) => {
  // 所有状态统一使用蓝色
  return 'status-primary';
};

/**
 * 获取结算同步状态样式类
 */
const getSyncStateClass = (state: number) => {
  // 所有状态统一使用蓝色
  return 'status-primary';
};

/**
 * 关闭弹框
 */
const handleClose = () => {
  visible.value = false;
  billData.value = null;
  tableData.value = [];
  total.value = 0;
  queryParams.pageNum = 1;
  queryParams.pageSize = 10;
};
</script>

<style lang="scss" scoped>
.settlement-bill-dialog {
  .info-section,
  .table-section {
    margin-bottom: 24px;

    &:last-child {
      margin-bottom: 0;
    }
  }

  .section-title {
    position: relative;
    margin-bottom: 16px;
    padding-left: 12px;
    color: #1f2937;
    font-size: 14px;
    font-weight: 600;
    line-height: 22px;

    &::before {
      position: absolute;
      top: 50%;
      left: 0;
      width: 3px;
      height: 14px;
      background: #177fff;
      border-radius: 1px;
      transform: translateY(-50%);
      content: '';
    }
  }

  .info-panel {
    padding: 20px;
    background: #f9fafe;
    border-radius: 4px;
  }

  .info-row {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 16px 24px;
    margin-bottom: 16px;

    &:last-child {
      margin-bottom: 0;
    }
  }

  .info-item {
    display: flex;
    align-items: flex-start;
    color: #111827;
    font-size: 14px;
    line-height: 22px;
  }

  .info-label {
    flex-shrink: 0;
    color: #6b7280;
    font-weight: 400;
  }

  .info-value {
    flex: 1;
    color: #111827;
    font-weight: 400;
    word-break: break-all;
  }

  .status-primary {
    color: #177fff;
  }
}

:deep(.el-dialog__header) {
  padding: 20px 24px;
  border-bottom: 1px solid #e5e7eb;
}

:deep(.el-dialog__body) {
  padding: 24px;
}

:deep(.el-dialog__footer) {
  padding: 16px 24px;
  border-top: 1px solid #e5e7eb;
}

:deep(.el-table) {
  font-size: 13px;

  .el-table__header-wrapper th {
    background: #fbfcfe;
    color: #111827;
    font-weight: 600;
  }
}

@media (max-width: 1400px) {
  .info-row {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 768px) {
  .info-row {
    grid-template-columns: 1fr;
  }
}
</style>
