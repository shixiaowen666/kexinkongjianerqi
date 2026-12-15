<!--
  标题：         DeliveryTrendLineChart.vue
  功能：         交付与交易趋势折线图
  说明：         支持订单数量、成功率和交易趋势数据展示
  当前版本：     1.1
  创建信息：     Created by anran on 2026-08-10
  修改记录：
  修改人：       anran
    - 2026-08-10：补充组件注释
    - 2026-09-11：无数据时展示空态图片（emptyEcharts + 暂无数据）
    - 2026-09-16：仅单条数据时展示圆点，多条数据保持不显示圆点的现状
    - 2026-10-21：趋势图改为坐标轴悬浮提示，回显日期、系列名和该点统计值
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
import type { DeliveryTrendVO } from '@/api/statisticsIndex/types';

/** 通用趋势图数据项 */
interface ChartItem {
  label: string;
  value: number;
}

/** 图表数据与展示参数 */
const props = defineProps<{
  title: string;
  data: ChartItem[] | DeliveryTrendVO[];
  valueField?: 'totalCount' | 'successRate';
  color: string;
  seriesName?: string;
  percent?: boolean;
  chartHeight?: number;
  smooth?: boolean;
  area?: boolean;
  showPointLabel?: boolean;
}>();

/** 图表容器高度 */
const chartHeight = computed(() => `${props.chartHeight ?? 160}px`);
/** 是否有可绘制数据：分类为空或数值全为 0 时展示空态 */
const hasData = computed(() =>
  props.data.some((item) => Number(props.valueField ? ((item as DeliveryTrendVO)[props.valueField] ?? 0) : (item as ChartItem).value) > 0)
);
/** ECharts 挂载元素 */
const chartRef = ref<HTMLDivElement | null>(null);
/** ECharts 实例 */
let chartInstance: echarts.ECharts | null = null;
/** 是否只有一条数据：单条数据画不出线段，需要展示圆点才能看见数据 */
const isSinglePoint = computed(() => props.data.length === 1);

/** 取出折线数值，悬浮提示和图形共用 */
const getPointValue = (item: ChartItem | DeliveryTrendVO) => {
  const raw = props.valueField ? ((item as DeliveryTrendVO)[props.valueField] ?? 0) : (item as ChartItem).value;
  const numeric = Number(raw);
  return Number.isFinite(numeric) ? numeric : 0;
};

/** 悬浮提示中的统计值。成功率追加百分号，金额和次数保持原值 */
const formatTooltipValue = (value: unknown) => {
  const numeric = Number(value);
  const text = Number.isFinite(numeric) ? `${numeric}` : value == null ? '' : `${value}`;
  return props.percent ? `${text}%` : text;
};

/** 适配窗口尺寸变化 */
const resizeChart = () => {
  chartInstance?.resize();
};

/** 提取折线系列数值 */
const getSeriesData = () => props.data.map((item) => getPointValue(item));

/** 根据传入趋势数据渲染折线图 */
const renderChart = async () => {
  await nextTick();
  if (!hasData.value) {
    chartInstance?.clear();
    return;
  }
  if (!chartRef.value) return;
  chartInstance ??= echarts.init(chartRef.value);
  chartInstance.setOption({
    color: [props.color],
    legend: props.seriesName
      ? {
          top: 0,
          right: 8,
          itemWidth: 18,
          itemHeight: 8,
          textStyle: {
            color: '#606266',
            fontSize: 10
          },
          data: [props.seriesName]
        }
      : undefined,
    tooltip: {
      trigger: 'axis',
      valueFormatter: (value) => formatTooltipValue(value)
    },
    grid: { top: props.seriesName ? 26 : 16, left: 14, right: 14, bottom: 10, containLabel: true },
    xAxis: {
      type: 'category',
      data: props.data.map((item) => (props.valueField ? (item as DeliveryTrendVO).date : (item as ChartItem).label)),
      // 单条数据保留轴间距，保证圆点居中且不会被坐标轴截断。
      boundaryGap: isSinglePoint.value,
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#edf1f6' } },
      axisLabel: { color: '#a7b0bf', fontSize: 10, margin: 10 }
    },
    yAxis: {
      type: 'value',
      // 单条数据时顶部留白，避免圆点贴住图表上边缘。
      max: ({ max, min }: { max: number; min: number }) =>
        isSinglePoint.value ? max + Math.max(max * 0.2, 1) : max + Math.max((max - min) * 0.12, 1),
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        color: '#c2c9d4',
        fontSize: 10,
        formatter: props.percent ? '{value}%' : '{value}'
      },
      splitLine: { lineStyle: { color: '#f1f4f8' } }
    },
    series: [
      {
        id: 'trend-line',
        name: props.seriesName,
        type: 'line',
        smooth: props.smooth ?? false,
        symbol: 'circle',
        symbolSize: 6,
        showSymbol: true,
        data: getSeriesData(),
        lineStyle: { color: props.color, width: 2, cap: 'round', join: 'round' },
        // 多条数据不显示圆点；单条数据无线段，圆点保持可见。
        itemStyle: { color: props.color, borderColor: '#fff', borderWidth: isSinglePoint.value ? 1 : 0, opacity: isSinglePoint.value ? 1 : 0 },
        areaStyle: props.area
          ? {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: 'rgba(47, 137, 248, 0.14)' },
                { offset: 1, color: 'rgba(47, 137, 248, 0.02)' }
              ])
            }
          : undefined,
        label: {
          show: props.showPointLabel ?? true,
          position: 'top',
          color: props.color,
          fontSize: 10,
          formatter: (params: { value: number }) => (props.percent ? `${params.value}%` : `${params.value}`)
        },
        emphasis: {
          focus: 'series',
          scale: false,
          itemStyle: { color: props.color, opacity: 1 }
        }
      }
    ]
  }, { replaceMerge: ['series'] });
};

/** 数据变化后重绘图表 */
watch(() => props.data, renderChart, { deep: true });

/** 初始化图表并监听窗口尺寸 */
onMounted(async () => {
  await renderChart();
  window.addEventListener('resize', resizeChart);
});

/** 释放图表与事件监听 */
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
  color: #2f3640;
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

:deep(.el-card__header) {
  padding: 14px 14px 0;
  border-bottom: 0;
}

:deep(.el-card__body) {
  padding: 10px !important;
}
</style>
