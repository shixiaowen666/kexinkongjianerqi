<!--
  标题：         TradeCategoryBarChart.vue
  功能：         交易分类金额柱状图
  说明：         按交付类型展示交易金额与平台方分成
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
    <div class="chart-body-wrap">
      <ChartEmpty v-if="!hasData" />
      <div v-show="hasData" ref="chartRef" class="chart-body"></div>
    </div>
  </el-card>
</template>

<script lang="ts" setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import * as echarts from 'echarts';
import ChartEmpty from '@/components/ChartEmpty/index.vue';

/** 分类柱状图的展示数据项 */
interface TradeCategoryItem {
  label: string;
  amount: number;
  share: number;
}

/** 图表数据与尺寸参数 */
const props = defineProps<{
  title: string;
  data: TradeCategoryItem[];
  chartHeight?: number;
  showValueLabel?: boolean;
}>();

/** 图表容器高度 */
const chartHeight = computed(() => `${props.chartHeight ?? 220}px`);
/** 是否有可绘制数据：金额与分成全为 0 时展示空态 */
const hasData = computed(() => props.data.some((item) => Number(item.amount) > 0 || Number(item.share) > 0));
/** ECharts 挂载元素 */
const chartRef = ref<HTMLDivElement | null>(null);
/** ECharts 实例 */
let chartInstance: echarts.ECharts | null = null;

/** 适配窗口尺寸变化 */
const resizeChart = () => {
  chartInstance?.resize();
};

/** 根据分类金额数据绘制柱状图 */
const renderChart = async () => {
  await nextTick();
  if (!hasData.value) {
    chartInstance?.clear();
    return;
  }
  if (!chartRef.value) return;
  chartInstance ??= echarts.init(chartRef.value);
  chartInstance.setOption({
    color: ['#4c88ff', '#72db8d'],
    tooltip: { trigger: 'axis' },
    legend: {
      top: 0,
      right: 8,
      itemWidth: 10,
      itemHeight: 8,
      textStyle: { color: '#606266', fontSize: 10 }
    },
    grid: { top: 40, left: 30, right: 12, bottom: 24, containLabel: true },
    xAxis: {
      type: 'category',
      data: props.data.map((item) => item.label),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#d9dfe8' } },
      axisLabel: { color: '#606266', fontSize: 10 }
    },
    yAxis: {
      type: 'value',
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: '#909399', fontSize: 10 },
      splitLine: { lineStyle: { color: '#edf1f6' } }
    },
    series: [
      {
        name: '交易金额',
        type: 'bar',
        barWidth: 18,
        label: {
          show: props.showValueLabel ?? true,
          position: 'top',
          color: '#4c88ff',
          fontSize: 10
        },
        data: props.data.map((item) => item.amount)
      },
      {
        name: '平台方分成',
        type: 'bar',
        barWidth: 18,
        label: {
          show: props.showValueLabel ?? true,
          position: 'top',
          color: '#72db8d',
          fontSize: 10
        },
        data: props.data.map((item) => item.share)
      }
    ]
  });
};

/** 数据变化后重绘图表 */
watch(() => [props.data, props.showValueLabel], renderChart, { deep: true });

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
  display: flex;
  flex-direction: column;
  height: 100%;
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
  flex: 1;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  height: v-bind(chartHeight);
}

.chart-body {
  flex: 1;
  min-height: 0;
  height: 100%;
  overflow: hidden;
}

:deep(.el-card__header) {
  padding: 8px 16px 0;
  border-bottom: 0;
}

:deep(.el-card__body) {
  display: flex;
  flex: 1;
  min-height: 0;
  padding: 10px !important;
}
</style>
