<!--
  标题：      MerchantAnalysisPanel.vue
  功能：      数商分析面板
  说明：      展示数商摘要、产品排行、类型分布及综合排行表
  当前版本：   1.0
  开发信息：   Created by anran 2026-08-08
-->
<template>
  <div class="merchant-analysis">
    <StatisticsSummaryCards :items="summaryCards" />

    <div class="content-grid">
      <StatisticsChartCard
        title="数商上架产品"
        :data="props.data.merchantRegisterRankList ?? []"
        category-key="merchantName"
        value-key="productCount"
        color="#76b1f3"
        :show-label="false"
      />

      <StatisticsChartCard
        title="数商交易产品"
        :data="props.data.merchantTradeRankList ?? []"
        category-key="merchantName"
        value-key="productCount"
        color="#61d9c6"
        :show-label="false"
      />

      <StatisticsChartCard
        title="数商类型分类"
        type="donut"
        :data="props.data.merchantTypeDistribution ?? []"
        category-key="name"
        value-key="value"
        :colors="['#177fff', '#93d2ef', '#68d985', '#61d9c6']"
      />

      <StatisticsChartCard title="数商综合排名" class="ranking-card">
        <el-table :data="merchantRanking" class="ranking-table" height="100%">
          <el-table-column prop="merchantName" label="数商名称" min-width="120" :formatter="emptyCellFormatter" />
          <el-table-column prop="registerCount" label="登记产品" min-width="80" :formatter="emptyCellFormatter" />
          <el-table-column prop="tradeCount" label="交易产品" min-width="80" :formatter="emptyCellFormatter" />
          <el-table-column label="活跃度" min-width="72">
            <template #default="{ row }">
              <span class="activity-tag">{{ row.activityScore ?? '无' }}</span>
            </template>
          </el-table-column>
        </el-table>
      </StatisticsChartCard>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue';
import { Box, DataAnalysis, Star, UserFilled } from '@element-plus/icons-vue';
import type { MerchantStatisticsVo } from '@/api/dataTrade/statisticalmanagement/types';
import merchantCountIcon from '@/assets/images/rzss.png';
import productTotalIcon from '@/assets/images/sjcpzs.png';
import tradeProductIcon from '@/assets/images/jycpzs.png';
import activeMerchantIcon from '@/assets/images/hyss.png';
// 数商图表卡片与统计摘要卡片组件。
import StatisticsChartCard from './StatisticsChartCard.vue';
import StatisticsSummaryCards, { type StatisticsSummaryItem } from './StatisticsSummaryCards.vue';

// 父页面传入的数商统计数据。
const props = withDefaults(defineProps<{ data?: MerchantStatisticsVo }>(), {
  data: () => ({})
});

// 数商分析摘要指标及其主题色。
const summaryCards = computed<StatisticsSummaryItem[]>(() => [
  { label: '入驻数商', value: props.data.merchantCount ?? 0, color: '#177fff', icon: UserFilled, image: merchantCountIcon },
  { label: '上架产品总数', value: props.data.productTotal ?? 0, color: '#00b7d8', icon: Box, image: productTotalIcon },
  { label: '交易产品总数', value: props.data.tradeProductCount ?? 0, color: '#f2ae19', icon: DataAnalysis, image: tradeProductIcon },
  { label: '活跃数商', value: props.data.activeMerchantCount ?? 0, color: '#177fff', icon: Star, image: activeMerchantIcon }
]);

// 数商综合排行表数据。
const merchantRanking = computed(() => props.data.merchantComprehensiveRankList ?? []);

/** 单元格空值占位：接口未返回值时统一显示「无」 */
const emptyCellFormatter = (_row: unknown, _column: unknown, value: unknown) =>
  value === undefined || value === null || value === '' ? '无' : String(value);
</script>

<style lang="scss" scoped>
.merchant-analysis {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
}

.content-grid {
  display: grid;
  flex: none;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-template-rows: repeat(2, 380px);
  gap: 16px;
}

.ranking-table {
  flex: 1;
  min-height: 0;
  height: 100%;
  margin-top: 6px;
  color: #253246;
  font-size: 11px;

  :deep(.el-table__inner-wrapper::before) {
    display: none;
  }

  :deep(.el-table__header-wrapper th.el-table__cell) {
    height: 28px !important;
    padding: 0 !important;
    color: #253246;
    font-size: 10px;
    font-weight: 500;
    background: #f2f2f2;
  }

  :deep(.el-table__header-wrapper tr) {
    height: 28px !important;
  }

  :deep(.el-table__body-wrapper tr) {
    height: 26px !important;
  }

  :deep(.el-table__body-wrapper td.el-table__cell) {
    height: 26px !important;
    padding: 0 !important;
    border-bottom-color: #edf0f3;
  }

  :deep(.el-table__cell .cell) {
    height: 26px;
    padding: 0 12px;
    line-height: 26px;
  }
}

.activity-tag {
  display: inline-block;
  min-width: 0;
  padding: 0;
  color: #606266;
  background: transparent;
  border-radius: 0;
}

.activity-high {
  color: #3576cf;
  background: #e1efff;
}

.activity-medium {
  color: #b58000;
  background: #fff0bf;
}

@media (max-width: 900px) {
  .merchant-analysis {
    overflow: auto;
  }

  .content-grid {
    grid-template-rows: none;
  }
}

@media (max-width: 640px) {
  .content-grid {
    grid-template-columns: 1fr 1fr;
  }
}
</style>
