<!--
  标题：         ProductRegistrationChart.vue
  功能：         数据产品登记与上架数量柱状统计图
  说明：         驾驶舱左侧顶部区域使用；支持通过 data 属性替换默认展示数据
  当前版本：     1.0
  创建信息：     Created by anran on 2026-08-11
  修改记录：
  修改人：       anran
  - 2026-08-11：创建驾驶舱产品数量双系列柱状图组件
-->
<template>
  <div ref="chartRef" class="product-registration-chart" />
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import * as echarts from 'echarts';

/** 单月产品登记与上架数量。 */
export interface ProductRegistrationChartItem {
  month: string;
  registered: number;
  listed: number;
}

const props = withDefaults(
  defineProps<{
    data?: ProductRegistrationChartItem[];
  }>(),
  {
    data: () => [
      { month: '2026-01', registered: 1600, listed: 2200 },
      { month: '2026-02', registered: 3900, listed: 1150 },
      { month: '2026-03', registered: 2200, listed: 3900 },
      { month: '2026-04', registered: 1150, listed: 2200 },
      { month: '2026-05', registered: 3900, listed: 1150 },
      { month: '2026-06', registered: 2200, listed: 3900 }
    ]
  }
);

const chartRef = ref<HTMLDivElement>();
let chartInstance: echarts.ECharts | undefined;
let resizeObserver: ResizeObserver | undefined;

/** 初始化或刷新 ECharts 配置。 */
const renderChart = async () => {
  await nextTick();
  if (!chartRef.value) return;

  chartInstance ??= echarts.init(chartRef.value);
  chartInstance.setOption(
    {
      animation: false,
      title: {
        text: '单位：个',
        left: '2.5%',
        top: '2%',
        textStyle: { color: '#f5f7ff', fontSize: 16, fontWeight: 'normal' }
      },
      legend: {
        top: '2%',
        right: '2.5%',
        itemWidth: 10,
        itemHeight: 10,
        icon: 'circle',
        textStyle: { color: '#f5f7ff', fontSize: 14 },
        data: ['产品登记数量', '产品上架数量']
      },
      grid: { top: '20%', right: '6%', bottom: '16%', left: '10%' },
      xAxis: {
        type: 'category',
        data: props.data.map((item) => item.month),
        axisTick: { show: false },
        axisLine: { lineStyle: { color: '#9cc7e1', width: 1 } },
        axisLabel: { color: '#b9bac5', fontSize: 14, margin: 15 }
      },
      yAxis: {
        type: 'value',
        min: 0,
        max: 4000,
        interval: 1000,
        axisTick: { show: false },
        axisLine: { show: false },
        axisLabel: { color: '#afb1bf', fontSize: 14 },
        splitLine: { lineStyle: { color: 'rgb(190 190 190 / 55%)', type: 'dashed' } }
      },
      series: [
        {
          name: '产品登记数量',
          type: 'bar',
          barWidth: '14%',
          data: props.data.map((item) => item.registered),
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#ffe27a' },
              { offset: 1, color: '#1d1b2a' }
            ])
          }
        },
        {
          name: '产品上架数量',
          type: 'bar',
          barWidth: '14%',
          data: props.data.map((item) => item.listed),
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#58f1f4' },
              { offset: 1, color: '#09213e' }
            ])
          }
        }
      ]
    },
    true
  );
};

onMounted(() => {
  renderChart();
  resizeObserver = new ResizeObserver(() => chartInstance?.resize());
  if (chartRef.value) resizeObserver.observe(chartRef.value);
});

watch(() => props.data, renderChart, { deep: true });

onBeforeUnmount(() => {
  resizeObserver?.disconnect();
  chartInstance?.dispose();
  chartInstance = undefined;
});
</script>

<style lang="scss" scoped>
.product-registration-chart {
  width: 100%;
  height: 100%;
  min-height: 0;
  background: #00042d;
}
</style>
