<!--
  标题：      TradeAnalysisPanel.vue
  功能：      交易分析面板
  说明：      展示交易摘要、行业/区域分布、交易排行及趋势图表
  当前版本：   1.0
  开发信息：   Created by anran 2026-08-08
-->
<template>
  <div class="trade-analysis">
    <StatisticsSummaryCards :items="summaryCards" />
    <StatisticsChartGrid :charts="charts" />
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue';
import { Box, Coin, DataAnalysis, UserFilled } from '@element-plus/icons-vue';
import type { TradeStatisticsVo } from '@/api/dataTrade/statisticalmanagement/types';
import orderTotalIcon from '@/assets/images/jyddzs.png';
import totalAmountIcon from '@/assets/images/jyze.png';
import tradeProductIcon from '@/assets/images/jycps.png';
import tradeMerchantIcon from '@/assets/images/jyss.png';
// 交易图表栅格及统计摘要卡片组件。
import StatisticsChartGrid, { type StatisticsChartCardItem } from './StatisticsChartGrid.vue';
import StatisticsSummaryCards, { type StatisticsSummaryItem } from './StatisticsSummaryCards.vue';

// 父页面传入的交易统计数据。
const props = withDefaults(defineProps<{ data?: TradeStatisticsVo }>(), {
  data: () => ({})
});

// 交易分析摘要指标及其主题色。
const summaryCards = computed<StatisticsSummaryItem[]>(() => [
  { label: '交易订单总数', value: props.data.orderTotal ?? 0, color: '#177fff', icon: DataAnalysis, image: orderTotalIcon },
  { label: '交易总额（元）', value: props.data.totalAmount ?? 0, color: '#177fff', icon: Coin, image: totalAmountIcon },
  { label: '交易产品数', value: props.data.tradeProductCount ?? 0, color: '#f2ae19', icon: Box, image: tradeProductIcon },
  { label: '交易数商', value: props.data.tradeMerchantCount ?? 0, color: '#177fff', icon: UserFilled, image: tradeMerchantIcon }
]);

// 交易分析图表数据与接口字段映射。
const charts = computed<StatisticsChartCardItem[]>(() => [
  {
    title: '行业交易次数',
    type: 'bar',
    color: '#76b1f3',
    data: props.data.industryDistribution ?? [],
    categoryKey: 'name',
    valueKey: 'value',
    showLabel: false
  },
  {
    title: '区域交易次数',
    type: 'bar',
    color: '#61d9c6',
    data: props.data.regionDistribution ?? [],
    categoryKey: 'name',
    valueKey: 'value',
    showLabel: false
  },
  {
    title: '交易排行',
    type: 'horizontalBar',
    color: '#177fff',
    data: props.data.tradeRankList ?? [],
    categoryKey: 'merchantName',
    valueKey: 'tradeCount',
    showLabel: false
  },
  {
    title: '交易趋势',
    type: 'line',
    color: '#177fff',
    data: props.data.monthlyTrend ?? [],
    categoryKey: 'month',
    valueKey: 'count',
    showLabel: false
  }
]);
</script>

<style lang="scss" scoped>
.trade-analysis {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
}

@media (max-width: 900px) {
  .trade-analysis {
    overflow: auto;
  }
}
</style>
