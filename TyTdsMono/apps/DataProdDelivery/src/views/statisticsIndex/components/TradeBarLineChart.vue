<!--
  标题：         TradeBarLineChart.vue
  功能：         交易数据双轴柱状折线图
  说明：         用于对比交易调用量、流量或金额等两组指标
  当前版本：     1.0
  创建信息：     Created by anran on 2026-08-10
  修改记录：
  修改人：       anran
    - 2026-08-10：补充组件注释
    - 2026-09-11：无数据时展示空态图片（emptyEcharts + 暂无数据）
-->
<template>
  <el-card class="chart-card" :class="{ 'is-fill-container': fillContainer }" shadow="never">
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

/** 双轴图表的展示数据项 */
interface TradeBarLineItem {
  label: string;
  barValue: number;
  lineValue: number;
}

/** 图表数据、图例和样式参数 */
const props = defineProps<{
  title: string;
  data: TradeBarLineItem[];
  barName: string;
  lineName: string;
  barColor: string;
  lineColor: string;
  barUnit?: string;
  lineUnit?: string;
  chartHeight?: number;
  showValueLabel?: boolean;
  fillContainer?: boolean;
}>();

/** 图表容器高度 */
const chartHeight = computed(() => `${props.chartHeight ?? 160}px`);
/** 是否有可绘制数据：柱、线数值全为 0 时展示空态 */
const hasData = computed(() => props.data.some((item) => Number(item.barValue) > 0 || Number(item.lineValue) > 0));
/** ECharts 挂载元素 */
const chartRef = ref<HTMLDivElement | null>(null);
/** ECharts 实例 */
let chartInstance: echarts.ECharts | null = null;

/** 适配窗口尺寸变化 */
const resizeChart = () => {
  chartInstance?.resize();
};

/** 根据交易指标绘制双轴柱状折线图 */
const renderChart = async () => {
  await nextTick();
  if (!hasData.value) {
    chartInstance?.clear();
    return;
  }
  if (!chartRef.value) return;
  chartInstance ??= echarts.init(chartRef.value);
  chartInstance.setOption({
    color: [props.barColor, props.lineColor],
    tooltip: {
      trigger: 'axis'
    },
    legend: {
      top: 0,
      right: 8,
      itemWidth: 10,
      itemHeight: 8,
      textStyle: { color: '#606266', fontSize: 10 }
    },
    grid: { top: 34, left: 30, right: 28, bottom: 18, containLabel: true },
    xAxis: {
      type: 'category',
      data: props.data.map((item) => item.label),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#d9dfe8' } },
      axisLabel: { color: '#606266', fontSize: 10 }
    },
    yAxis: [
      {
        type: 'value',
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: '#909399',
          fontSize: 10,
          formatter: props.barUnit ? `{value}${props.barUnit}` : '{value}'
        },
        splitLine: { lineStyle: { color: '#edf1f6' } }
      },
      {
        type: 'value',
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: '#909399',
          fontSize: 10,
          formatter: props.lineUnit ? `{value}${props.lineUnit}` : '{value}'
        },
        splitLine: { show: false }
      }
    ],
    series: [
      {
        name: props.barName,
        type: 'bar',
        barWidth: 18,
        label: {
          show: props.showValueLabel ?? true,
          position: 'top',
          color: props.barColor,
          fontSize: 10
        },
        data: props.data.map((item) => item.barValue)
      },
      {
        name: props.lineName,
        type: 'line',
        yAxisIndex: 1,
        smooth: false,
        symbol: 'circle',
        symbolSize: 5,
        label: {
          show: props.showValueLabel ?? true,
          position: 'top',
          distance: 6,
          color: props.lineColor,
          fontSize: 10,
          formatter: ({ value }: { value: number }) => `${value}`
        },
        data: props.data.map((item) => item.lineValue)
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
  border: 0;
  border-radius: 10px;
  box-shadow: 0 1px 4px rgba(18, 38, 63, 0.05);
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
  height: v-bind(chartHeight);
}

.chart-body {
  height: 100%;
}

.chart-card.is-fill-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;

  .chart-body-wrap {
    flex: 1;
    height: auto;
    min-height: 0;
  }
}

:deep(.el-card__header) {
  padding: 12px 14px 0;
  border-bottom: 0;
}

:deep(.el-card__body) {
  padding: 10px !important;
}

.is-fill-container :deep(.el-card__body) {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
}
</style>
