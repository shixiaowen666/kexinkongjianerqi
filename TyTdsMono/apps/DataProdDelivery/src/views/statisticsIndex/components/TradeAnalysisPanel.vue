<!--
  标题：         TradeAnalysisPanel.vue
  功能：         交易数据分析面板
  说明：         展示交易汇总、趋势、分类及热门产品分页数据
  当前版本：     1.0
  创建信息：     Created by anran on 2026-08-10
  修改记录：
  修改人：       anran
    - 2026-08-10：补充组件注释
-->
<template>
  <div class="trade-tab-panel">
    <DeliverySummaryCards :items="tradeSummaryCards" scene="trade" />

    <div class="chart-grid">
      <TradeBarLineChart
        class="chart-span-1"
        title="产品调用次数环比分析"
        :data="tradeCallAnalysis"
        :chart-height="250"
        bar-name="调用次数（次）"
        line-name="环比（%）"
        bar-color="#2f89f8"
        line-color="#6ea8ff"
        line-unit="%"
        :show-value-label="false"
      />
      <DeliveryTrendLineChart
        class="chart-span-1"
        title="交易金额趋势分析"
        :data="tradeAmountTrend"
        :chart-height="250"
        color="#92e6aa"
        series-name="金额（元）"
        smooth
        area
        :show-point-label="false"
      />
      <TradeCategoryBarChart
        class="chart-span-1"
        title="交易金额 / 平台方分成分析"
        :data="tradeAmountShareByType"
        :chart-height="250"
        :show-value-label="false"
      />
    </div>

    <div class="trade-bottom-grid">
      <TradeBarLineChart
        class="bottom-panel-item"
        title="产品调用流量环比分析"
        :data="tradeFlowAnalysis"
        bar-name="流量（mb）"
        line-name="环比（%）"
        bar-color="#72db8d"
        line-color="#22b84b"
        bar-unit="mb"
        line-unit="%"
        :show-value-label="false"
        fill-container
      />

      <el-card class="table-card bottom-panel-item" shadow="never">
        <template #header>
          <div class="table-card-header">
            <div class="chart-title">
              <span class="chart-title-mark"></span>
              <span>热门产品调用量排行Top10</span>
            </div>
            <div class="trade-filter-tabs">
              <button
                v-for="item in tradeMethodTabs"
                :key="item.value"
                type="button"
                class="trade-filter-button"
                :class="{ 'is-active': activeTradeMethod === item.value }"
                @click="activeTradeMethod = item.value"
              >
                {{ item.label }}
              </button>
            </div>
          </div>
        </template>

        <div class="table-scroll">
          <el-table :data="pagedTradeTopProducts" class="trade-table" row-key="sortNo" border stripe height="100%" table-layout="fixed">
            <el-table-column prop="sortNo" label="序号" width="64" align="center" />
            <el-table-column prop="productName" label="数据产品名称" min-width="110" show-overflow-tooltip />
            <el-table-column prop="productId" label="数据产品标识" min-width="220" show-overflow-tooltip />
            <el-table-column prop="deliveryMethod" label="交付方式" min-width="88" show-overflow-tooltip />
            <el-table-column prop="totalCalls" label="周期调用总用量" min-width="110" align="center" />
          </el-table>
        </div>

        <pagination
          v-show="filteredTradeTopProducts.length > 0"
          v-model:page="queryParams.pageNum"
          v-model:limit="queryParams.pageSize"
          :total="filteredTradeTopProducts.length"
          @pagination="changePage"
        />
      </el-card>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed, reactive, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { getTradeStatistics } from '@/api/statisticsIndex';
import type { TradeChartItemVO, TradeProductTopVO, TradeStatisticsVO } from '@/api/statisticsIndex/types';
import DeliverySummaryCards from './DeliverySummaryCards.vue';
import DeliveryTrendLineChart from './DeliveryTrendLineChart.vue';
import TradeBarLineChart from './TradeBarLineChart.vue';
import TradeCategoryBarChart from './TradeCategoryBarChart.vue';

/** 顶部筛选条件由统计首页统一维护 */
const props = defineProps<{
  beginTime?: string;
  endTime?: string;
}>();

/** 交付方式筛选项 */
const tradeMethodTabs = [
  { label: 'API/文件交付', value: 'default' },
  { label: '数据流交付', value: '数据流交付' }
] as const;

/** 当前选中的交付方式 */
const activeTradeMethod = ref<(typeof tradeMethodTabs)[number]['value']>('default');
/** 热门产品本地分页参数 */
const queryParams = reactive({
  pageNum: 1,
  pageSize: 10
});

/** 交易统计接口原始响应 */
const tradeStatistics = ref<TradeStatisticsVO>();

/** 将接口趋势项转换为双轴图表所需的柱状、折线数值 */
const toBarLineData = (items: TradeChartItemVO[] | undefined) =>
  (items ?? []).map((item) => ({
    label: item.date ?? '',
    barValue: item.value ?? 0,
    lineValue: item.ringRatio ?? 0
  }));

/** 交易汇总卡片直接使用大盘接口的周期统计值；接口未返回时显示「无」 */
const tradeSummaryCards = computed(() => [
  { label: '周期总调用次数', value: tradeStatistics.value?.totalCallCount ?? '无', type: 'total' as const },
  {
    label: '周期总调用流量（数据流交付）',
    value: tradeStatistics.value?.totalFlowMb != null ? `${tradeStatistics.value.totalFlowMb}MB` : '无',
    type: 'success' as const
  },
  {
    label: '周期总交易金额',
    value: tradeStatistics.value?.totalTradeAmount != null ? `¥${tradeStatistics.value.totalTradeAmount}` : '无',
    type: 'duration' as const
  },
  {
    label: '平台方分成（服务费）',
    value: tradeStatistics.value?.platformDivideAmount != null ? `¥${tradeStatistics.value.platformDivideAmount}` : '无',
    type: 'failed' as const
  }
]);

/** 调用次数与流量图都使用接口返回的环比字段 */
const tradeCallAnalysis = computed(() => toBarLineData(tradeStatistics.value?.callCountChartList));
const tradeFlowAnalysis = computed(() => toBarLineData(tradeStatistics.value?.flowChartList));
const tradeAmountTrend = computed(() =>
  (tradeStatistics.value?.tradeAmountChartList ?? []).map((item) => ({ label: item.date ?? '', value: item.value ?? 0 }))
);
const tradeAmountShareByType = computed(() =>
  (tradeStatistics.value?.compareList ?? []).map((item) => ({
    label: formatDeliveryMethod(item.deliverType),
    amount: item.tradeAmount ?? 0,
    share: item.divideAmount ?? 0
  }))
);

/** 接口可能返回编码或文本，统一为页面展示文案；未返回时显示「无」 */
const formatDeliveryMethod = (deliverType?: string) => {
  const methodNameMap: Record<string, string> = {
    '01': '文件交付',
    '02': '数据流交付',
    '03': 'API交付'
  };
  if (deliverType === undefined || deliverType === null || deliverType === '') return '无';
  return methodNameMap[deliverType] ?? deliverType;
};

/** 将接口 Top10 字段规整为表格字段，保留服务端给出的排名；接口未返回的字段显示「无」 */
const tradeTopProducts = computed(() =>
  (tradeStatistics.value?.productTopList ?? []).map((item: TradeProductTopVO, index) => ({
    sortNo: item.sortNo ?? index + 1,
    productName: item.productName ?? '无',
    productId: item.productId ?? '无',
    deliveryMethod: formatDeliveryMethod(item.deliverType),
    totalCalls: item.callCount ?? '无',
    isStream: item.deliverType === '02' || item.deliverType === '数据流交付'
  }))
);

/** 根据交付方式筛选热门产品 */
const filteredTradeTopProducts = computed(() =>
  activeTradeMethod.value === 'default'
    ? tradeTopProducts.value.filter((item) => !item.isStream)
    : tradeTopProducts.value.filter((item) => item.isStream)
);

/** 按分页参数截取热门产品 */
const pagedTradeTopProducts = computed(() => {
  const start = (queryParams.pageNum - 1) * queryParams.pageSize;
  return filteredTradeTopProducts.value.slice(start, start + queryParams.pageSize);
});

/** 更新热门产品分页参数 */
const changePage = ({ page, limit }: { page: number; limit: number }) => {
  queryParams.pageNum = page;
  queryParams.pageSize = limit;
};

/** 切换交付方式后回到第一页 */
watch(activeTradeMethod, () => {
  queryParams.pageNum = 1;
});

/** 根据顶层时间条件加载交易大盘；排行榜筛选依赖该响应在前端分组。 */
const loadTradeStatistics = async () => {
  try {
    const res = await getTradeStatistics({
      beginTime: props.beginTime,
      endTime: props.endTime
    });
    tradeStatistics.value = res.data;
    queryParams.pageNum = 1;
  } catch {
    ElMessage.error('交易数据分析加载失败');
  }
};

/** 快捷时间和自定义日期都会触发交易大盘刷新 */
watch(() => [props.beginTime, props.endTime], loadTradeStatistics, { immediate: true });
</script>

<style lang="scss" scoped>
.trade-tab-panel {
  display: flex;
  flex-direction: column;
  height: auto;
  min-height: auto;
}

.chart-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  min-width: 0;
  margin-bottom: 8px;
}

.chart-span-2 {
  grid-column: span 1;
  min-width: 0;
}

.chart-span-1 {
  grid-column: span 1;
  min-width: 0;
}

.trade-bottom-grid {
  display: grid;
  flex: 0 0 auto;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  height: 480px;
  min-height: 480px;
  min-width: 0;
}

.table-card {
  display: flex;
  flex-direction: column;
  height: 100%;
  border: 0;
  border-radius: 10px;
  box-shadow: 0 1px 4px rgba(18, 38, 63, 0.05);
}

.bottom-panel-item {
  min-height: 0;
}

.chart-title {
  display: flex;
  align-items: center;
  gap: 7px;
  color: #303133;
  font-size: 13px;
  font-weight: 500;
}

.chart-title-mark {
  width: 3px;
  height: 14px;
  background: #1677ff;
}

.trade-table {
  flex: 1;
  min-height: 0;
  width: 100%;
  color: #20252b;
  font-size: 12px;
}

.trade-table {
  :deep(.el-table__inner-wrapper::before) {
    display: none;
  }

  :deep(.el-table__header-wrapper th.el-table__cell) {
    height: 30px !important;
    padding: 0 !important;
    color: #253246;
    font-size: 10px;
    font-weight: 500;
    background: #f5f8fb;
  }

  :deep(.el-table__header-wrapper tr) {
    height: 30px !important;
  }

  :deep(.el-table__body-wrapper tr) {
    height: 45px !important;
  }

  :deep(.el-table__body-wrapper td.el-table__cell) {
    height: 45px !important;
    padding: 0 !important;
    border-bottom-color: #edf0f3;
  }

  :deep(.el-table__cell .cell) {
    height: 45px;
    padding: 0 12px;
    overflow: hidden;
    line-height: 45px;
    text-overflow: ellipsis;
    white-space: nowrap;
    word-break: normal;
  }

  :deep(.el-table__body td.el-table__cell > .cell.el-tooltip) {
    height: 45px !important;
    line-height: 45px !important;
  }

  :deep(.el-table__body tr:hover > td.el-table__cell) {
    background: #f7faff;
  }

  :deep(.el-table__body-wrapper),
  :deep(.el-scrollbar__wrap) {
    overflow: auto;
  }
}

.table-scroll {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.trade-table {
  color: #253246;
}

.table-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.trade-filter-tabs {
  display: flex;
  gap: 6px;
  padding: 2px;
  background: #eff4fa;
  border-radius: 6px;
}

.trade-filter-button {
  min-width: 84px;
  height: 24px;
  padding: 0 10px;
  color: #728197;
  font-size: 11px;
  background: transparent;
  border: 0;
  border-radius: 4px;
  cursor: pointer;

  &.is-active {
    color: #2f89f8;
    background: #ffffff;
    box-shadow: 0 1px 2px rgba(18, 38, 63, 0.08);
  }
}

:deep(.el-card__header) {
  padding: 12px 14px 0;
  border-bottom: 0;
}

:deep(.el-card__body) {
  padding: 8px 10px 10px;
}

:deep(.table-card .el-card__body) {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
}

:deep(.trade-table .el-table__inner-wrapper) {
  height: 100%;
}

@media (max-width: 1024px) {
  .chart-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .chart-span-2,
  .chart-span-1 {
    grid-column: span 1;
  }

  .trade-bottom-grid {
    grid-template-columns: 1fr;
    grid-auto-rows: 480px;
    height: auto;
    min-height: auto;
  }
}

@media (max-width: 640px) {
  .chart-grid,
  .trade-bottom-grid {
    grid-template-columns: 1fr;
  }
}
</style>
