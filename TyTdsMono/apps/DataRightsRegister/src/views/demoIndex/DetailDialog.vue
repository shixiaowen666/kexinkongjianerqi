<!--
  标题：         demoIndex.vue
  功能：         [demo测试页面]
  说明：         数据资源、详情弹窗功能
  当前版本：     1.4
  创建信息：     Created by  曹奇虎 on 2026-06-08
  修改记录：
  修改人：        曹奇虎

 -->
<template>
  <el-dialog v-model="visible" title="订单详情" width="720px" append-to-body destroy-on-close class="order-detail-dialog">
    <div v-if="detail" class="detail-content">
      <el-descriptions :column="2" border>
        <el-descriptions-item label="数据资源">{{ detail.dataSource }}</el-descriptions-item>
        <el-descriptions-item label="数据产品">{{ detail.dataProduct }}</el-descriptions-item>
        <el-descriptions-item label="产品来源">{{ detail.productSource }}</el-descriptions-item>
        <el-descriptions-item label="行业分类">{{ detail.industry }}</el-descriptions-item>
        <el-descriptions-item label="数字合约标识">{{ detail.digitalContractNo }}</el-descriptions-item>
        <el-descriptions-item label="交付方式">{{ detail.paymentType }}</el-descriptions-item>
        <el-descriptions-item label="状态">
          <template v-if="detail.status != null && detail.status !== ''">
            <span class="status-dot" :class="`status-dot-${detail.status}`"></span>
            <span class="status-text" :class="`status-text-${detail.status}`">{{ getStatusLabel(detail.status) }}</span>
          </template>
          <span v-else>无</span>
        </el-descriptions-item>
        <el-descriptions-item label="创建时间">{{ detail.createTime }}</el-descriptions-item>
      </el-descriptions>
    </div>
    <template #footer>
      <el-button @click="visible = false">关闭</el-button>
    </template>
  </el-dialog>
</template>

<script lang="ts" setup>
import { ref } from 'vue';

interface OrderDetail {
  id: number;
  dataSource: string;
  dataProduct: string;
  productSource: string;
  industry: string;
  digitalContractNo: string;
  paymentType: string;
  status: 'pending' | 'signing' | 'opening' | 'opened';
  createTime: string;
}

const statusOptions = [
  { label: '待审核', value: 'pending' },
  { label: '数字合约签署中', value: 'signing' },
  { label: '待开通', value: 'opening' },
  { label: '已开通', value: 'opened' }
];

const visible = ref(false);
const detail = ref<OrderDetail>();

const getStatusLabel = (status: OrderDetail['status']) => {
  return statusOptions.find((item) => item.value === status)?.label || status;
};

const open = (row: OrderDetail) => {
  detail.value = { ...row };
  visible.value = true;
};

const close = () => {
  visible.value = false;
};

defineExpose({
  open,
  close
});
</script>

<style lang="scss" scoped>
.detail-content {
  padding: 4px 0;
}

:deep(.el-descriptions__label) {
  width: 120px;
  color: #1f2937;
  font-weight: 600;
  background: #f8fafc;
}

:deep(.el-descriptions__content) {
  color: #334155;
}

.status-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  margin-right: 8px;
  vertical-align: middle;
  border-radius: 50%;
}

.status-text {
  font-size: 14px;
  vertical-align: middle;
}

.status-dot-pending,
.status-dot-opening {
  background: #ffbf36;
}

.status-dot-signing {
  background: #2fc0a8;
}

.status-dot-opened {
  background: #177fff;
}

.status-text-pending,
.status-text-opening {
  color: #ffbf36;
}

.status-text-signing {
  color: #2fc0a8;
}

.status-text-opened {
  color: #177fff;
}
</style>
