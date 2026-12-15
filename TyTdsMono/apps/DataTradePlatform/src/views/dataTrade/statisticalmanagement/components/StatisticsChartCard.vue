<!--
  标题：      StatisticsChartCard.vue
  功能：      统计图表卡片
  说明：      统一封装图表标题及图表内容容器
  当前版本：   1.0
  开发信息：   Created by anran 2026-08-08
  修改记录：
    -  2026-10-15：去掉卡片右上角徽标
-->
<template>
  <div class="chart-card">
    <div class="chart-card-header">
      <div class="chart-title">
        <span class="chart-title-mark"></span>
        <span>{{ title }}</span>
      </div>
    </div>
    <slot v-if="$slots.default" />
    <StatisticsChart
      v-else
      class="chart-body"
      :type="type"
      :data="data"
      :color="color"
      :colors="colors"
      :category-key="categoryKey"
      :value-key="valueKey"
      :show-label="showLabel"
    />
  </div>
</template>

<script lang="ts" setup>
// ECharts 通用图表组件及数据类型。
import StatisticsChart, { type StatisticsChartItem, type StatisticsChartType } from './StatisticsChart.vue';

// 图表卡片入参；默认渲染柱状图，传入插槽时承载排行表等自定义内容。
withDefaults(
  defineProps<{
    title: string;
    type?: StatisticsChartType;
    data?: StatisticsChartItem[];
    color?: string;
    colors?: string[];
    categoryKey?: string;
    valueKey?: string;
    showLabel?: boolean;
  }>(),
  { type: 'bar', data: () => [], color: undefined, colors: undefined, categoryKey: 'label', valueKey: 'value', showLabel: true }
);
</script>

<style lang="scss" scoped>
.chart-card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  height: 380px;
  min-height: 0;
  padding: 10px 12px 8px;
  overflow: hidden;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgb(42 75 106 / 4%);
}

.chart-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
  color: #303133;
  font-size: 16px;
  font-weight: 500;
}

.chart-title {
  display: flex;
  align-items: center;
  gap: 7px;
}

.chart-title-mark {
  width: 3px;
  height: 14px;
  background: #1677ff;
}

.chart-body {
  flex: 1;
  min-height: 130px;
}

@media (max-width: 900px) {
  .chart-card {
    min-height: 220px;
  }
}

@media (max-width: 640px) {
  .chart-card {
    grid-column: span 2;
  }
}
</style>
