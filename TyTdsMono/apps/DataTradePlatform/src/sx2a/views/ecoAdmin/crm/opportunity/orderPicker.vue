<!--
  标题：      ecoAdmin/crm/opportunity/orderPicker.vue
  功能：      一期订单选择器（关联订单 / 赢单共用）：按订单号 / 买方 / 产品名远程搜索（/trustspace/opportunity/orders/search，经 Phase1OrderGateway），
              以表格单选（点击行 / 单选列）方式选中，v-model 为订单号并 emit picked(订单对象) 供带出金额。
  说明：      【阶段 2 UI】按墨刀 _materials/ui/modao/eco/097_P11-104-关联订单.png：ts-section-title「选择已生成的交易订单」+ 搜索行 + ts-table（选择 / 订单编号 / 订单内容 / 客户 / 状态 / 订单金额 / 下单时间；稿中「供方」列一期订单 DTO 无该字段，以状态列代替）。
              保留根类名 .order-picker（e2e_w5_crm.py 依赖：.order-picker input 搜索、.order-picker .el-table__row 选行）。
  当前版本：   3.0
  创建信息：   AI研发 2026-12-12
  修改记录：
    - 2026-12-13：阶段 2 UI 改版（W5 R6）：下拉选择 → 表格单选
-->
<template>
  <div class="order-picker">
    <div class="ts-section-title">选择已生成的交易订单</div>
    <div class="order-picker__search">
      <el-input v-model="keyword" placeholder="输入订单号 / 买方 / 产品名搜索一期订单" clearable maxlength="50" @keyup.enter="search(keyword)" @clear="search('')">
        <template #append><el-button :loading="loading" @click="search(keyword)">搜索</el-button></template>
      </el-input>
    </div>
    <el-table ref="tableRef" v-loading="loading" :data="options" class="ts-table order-picker__table" highlight-current-row size="small" max-height="240" row-key="orderNo"
      :current-row-key="modelValue" @current-change="onCurrent">
      <el-table-column label="选择" width="56" align="center">
        <template #default="{ row }"><el-radio :model-value="modelValue" :value="row.orderNo" class="order-picker__radio" @change="onChange(row.orderNo)"><span /></el-radio></template>
      </el-table-column>
      <el-table-column prop="orderNo" label="订单编号" width="170"><template #default="{ row }"><b>{{ row.orderNo }}</b></template></el-table-column>
      <el-table-column prop="productName" label="订单内容" min-width="180" show-overflow-tooltip />
      <el-table-column prop="buyerName" label="客户" min-width="140" show-overflow-tooltip />
      <el-table-column prop="orderStatus" label="状态" width="90"><template #default="{ row }"><span class="ts-tag" :class="orderStatusClass(row.orderStatus)">{{ orderStatusLabel(row.orderStatus) }}</span></template></el-table-column>
      <el-table-column label="订单金额" width="120" align="right"><template #default="{ row }">{{ fmtAmount(row.amount) }} 元</template></el-table-column>
      <el-table-column label="下单时间" width="110"><template #default="{ row }">{{ fmtTime(row.orderTime)?.slice(0, 10) || '—' }}</template></el-table-column>
      <template #empty><div class="ts-empty" style="padding: 12px 0">{{ searched ? '未找到匹配订单' : '输入关键字搜索，或直接点「搜索」查看最近订单' }}</div></template>
    </el-table>
    <div v-if="picked" class="order-picker__picked">
      已选：<b>{{ picked.orderNo }}</b>　产品：{{ picked.productName || '—' }}　买方：{{ picked.buyerName || '—' }}　金额：{{ fmtAmount(picked.amount) }} 元　状态：{{ orderStatusLabel(picked.orderStatus) }}
    </div>
  </div>
</template>

<script setup lang="ts" name="CrmOrderPicker">
// 2026-12-14 R8-C（UA-69）：订单状态中文化 + 表格 max-height 240；三处调用（标记赢单 / 关联订单 / 新建项目）共用本组件
import { searchP1Orders } from '@sx2a/api/trustspace/opportunity';
import type { P1OrderVo } from '@sx2a/api/trustspace/opportunity/types';
import { fmtAmount, fmtTime } from '@sx2a/utils/trustspace/format';

const props = defineProps<{ modelValue: string }>();
const emit = defineEmits<{ (e: 'update:modelValue', v: string): void; (e: 'picked', o: P1OrderVo): void }>();

// R8-C（UA-69）：一期订单状态码 → 中文（trader_order.order_status 枚举，未知码原样显示）
const ORDER_STATUS_LABEL: Record<string, string> = {
  CREATED: '已创建',
  PENDING: '待支付',
  PAID: '已支付',
  DELIVERING: '交付中',
  DELIVERED: '已交付',
  FINISHED: '已完成',
  CLOSED: '已关闭',
  CANCELLED: '已取消',
  REFUNDED: '已退款'
};
const orderStatusLabel = (v?: string | null) => (v ? ORDER_STATUS_LABEL[v] || v : '—');
const orderStatusClass = (v?: string | null) => (v === 'FINISHED' || v === 'DELIVERED' ? 'ts-tag--success' : v === 'DELIVERING' || v === 'PAID' ? 'ts-tag--primary' : v === 'CLOSED' || v === 'CANCELLED' || v === 'REFUNDED' ? 'ts-tag--danger' : 'ts-tag--grey');

const keyword = ref('');
const options = ref<P1OrderVo[]>([]);
const loading = ref(false);
const searched = ref(false);
const picked = computed(() => options.value.find((o) => o.orderNo === props.modelValue));
const search = async (kw: string) => {
  loading.value = true;
  try {
    options.value = (await searchP1Orders(kw || undefined)).data || [];
    searched.value = true;
  } finally {
    loading.value = false;
  }
};
const onChange = (v: string) => {
  emit('update:modelValue', v || '');
  const o = options.value.find((x) => x.orderNo === v);
  if (o) emit('picked', o);
};
const onCurrent = (row?: P1OrderVo | null) => {
  if (row && row.orderNo !== props.modelValue) onChange(row.orderNo);
};
onMounted(() => {
  if (props.modelValue) {
    keyword.value = props.modelValue;
    search(props.modelValue);
  } else {
    search('');
  }
});
</script>

<style lang="scss" scoped>
.order-picker {
  &__search {
    margin-bottom: 10px;
  }
  &__radio :deep(.el-radio__label) {
    display: none;
  }
  &__picked {
    margin-top: 8px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
    b {
      color: var(--el-text-color-primary);
    }
  }
}
</style>
