<!--
  标题：      StatisticsChartGrid.vue
  功能：      统计图表栅格
  说明：      根据图表配置批量渲染统一的图表卡片
  当前版本：   1.0
  开发信息：   Created by anran 2026-08-08
-->
<template>
  <div class="chart-grid">
    <StatisticsChartCard v-for="chart in charts" :key="chart.title" v-bind="chart" />
  </div>
</template>

<script lang="ts" setup>
// 图表数据定义。
import type { StatisticsChartItem, StatisticsChartType } from './StatisticsChart.vue';
// 单个图表卡片组件。
import StatisticsChartCard from './StatisticsChartCard.vue';

export interface StatisticsChartCardItem {
  /** 图表标题 */
  title: string;
  /** 图表类型及数据 */
  type: StatisticsChartType;
  data: StatisticsChartItem[];
  /** 图表颜色配置 */
  color?: string;
  colors?: string[];
  /** 数据分类字段与数值字段 */
  categoryKey: string;
  valueKey: string;
  /** 是否显示图表中的常驻数值标签 */
  showLabel?: boolean;
}

// 图表配置由分析面板传入，栅格负责统一布局。
defineProps<{ charts: StatisticsChartCardItem[] }>();
</script>

<style lang="scss" scoped>
.chart-grid {
  display: grid;
  flex: none;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-template-rows: repeat(2, 380px);
  gap: 16px;
}

@media (max-width: 900px) {
  .chart-grid {
    grid-template-rows: none;
  }
}
</style>
