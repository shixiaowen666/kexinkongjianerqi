<!--
  标题：         WarningCompareBarChart.vue
  功能：         预警风险等级对比柱状图
  说明：         按日期对比高、中、低风险预警数量
  当前版本：     1.0
  创建信息：     Created by anran on 2026-08-10
  修改记录：
  修改人：       anran
    - 2026-08-10：补充组件注释
    - 2026-09-11：无数据时展示空态图片（emptyEcharts + 暂无数据）
-->
<template>
  <el-card class="chart-card" shadow="never">
    <template #header>
      <div class="chart-title">
        <span class="chart-title-mark"></span>
        <span>{{ title }}</span>
      </div>
    </template>
    <div class="chart-body-wrap" :style="{ height: chartHeight }">
      <ChartEmpty v-if="!hasData" />
      <div v-show="hasData" ref="chartRef" class="chart-body"></div>
    </div>
  </el-card>
</template>

<script lang="ts" setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import * as echarts from 'echarts';
import ChartEmpty from '@/components/ChartEmpty/index.vue';
import type { AlarmTrendVO } from '@/api/statisticsIndex/types';

/** 图表数据与尺寸参数 */
const props = defineProps<{
  title: string;
  data: AlarmTrendVO[];
  chartHeight?: number;
}>();

/** 图表容器高度 */
const chartHeight = computed(() => `${props.chartHeight ?? 180}px`);
/** 是否有可绘制数据：各风险等级数量全为 0 时展示空态 */
const hasData = computed(() =>
  props.data.some((item) => Number(item.highCount ?? 0) > 0 || Number(item.mediumCount ?? 0) > 0 || Number(item.lowCount ?? 0) > 0)
);
/** ECharts 挂载元素 */
const chartRef = ref<HTMLDivElement | null>(null);
/** ECharts 实例 */
let chartInstance: echarts.ECharts | null = null;

/** 适配窗口尺寸变化 */
const resizeChart = () => {
  chartInstance?.resize();
};

/** 根据风险等级趋势数据绘制柱状图 */
const renderChart = async () => {
  await nextTick();
  if (!hasData.value) {
    chartInstance?.clear();
    return;
  }
  if (!chartRef.value) return;
  chartInstance ??= echarts.init(chartRef.value);
  chartInstance.setOption({
    color: ['#72db8d', '#2f89f8', '#d61111'],
    tooltip: { trigger: 'axis' },
    legend: {
      top: 0,
      right: 8,
      itemWidth: 10,
      itemHeight: 8,
      textStyle: { color: '#606266', fontSize: 10 },
      data: ['高风险预警', '中风险预警', '低风险预警']
    },
    grid: { top: 34, left: 30, right: 12, bottom: 18, containLabel: true },
    xAxis: {
      type: 'category',
      data: props.data.map((item) => item.date),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#d9dfe8' } },
      axisLabel: { color: '#606266', fontSize: 10 }
    },
    yAxis: {
      type: 'value',
      minInterval: 1,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: '#909399', fontSize: 10 },
      splitLine: { lineStyle: { color: '#edf1f6' } }
    },
    series: [
      {
        name: '低风险预警',
        type: 'bar',
        barWidth: 18,
        label: {
          show: true,
          position: 'top',
          color: '#72db8d',
          fontSize: 10
        },
        data: props.data.map((item) => item.lowCount ?? 0)
      },
      {
        name: '中风险预警',
        type: 'bar',
        barWidth: 18,
        label: {
          show: true,
          position: 'top',
          color: '#2f89f8',
          fontSize: 10
        },
        data: props.data.map((item) => item.mediumCount ?? 0)
      },
      {
        name: '高风险预警',
        type: 'bar',
        barWidth: 18,
        label: {
          show: true,
          position: 'top',
          color: '#d61111',
          fontSize: 10
        },
        data: props.data.map((item) => item.highCount ?? 0)
      }
    ]
  });
};

/** 数据变化后重绘图表 */
watch(() => props.data, renderChart, { deep: true });

/** 初始化图表并监听窗口尺寸 */
onMounted(() => {
  renderChart();
  window.addEventListener('resize', resizeChart);
});

/** 释放图表资源和事件监听 */
onBeforeUnmount(() => {
  window.removeEventListener('resize', resizeChart);
  chartInstance?.dispose();
  chartInstance = null;
});
</script>

<style lang="scss" scoped>
.chart-card {
  border: 0;
  border-radius: 8px;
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

.chart-body-wrap {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.chart-body {
  height: 100%;
}

:deep(.el-card__header) {
  padding: 8px 16px 0;
  border-bottom: 0;
}

:deep(.el-card__body) {
  padding: 10px !important;
}
</style>
