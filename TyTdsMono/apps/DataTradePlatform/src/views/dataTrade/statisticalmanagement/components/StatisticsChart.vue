<!--
  标题：      StatisticsChart.vue
  功能：      统计图表
  说明：      基于 ECharts 统一渲染柱状图、横向柱状图、折线图和环形图
  当前版本：   1.0
  开发信息：   Created by anran 2026-08-08
  修改记录：
     - 2026-09-11：无数据时展示空态图片（emptyEcharts + 暂无数据）
     - 2026-09-16：横向柱状图分类轴设置 inverse，数值大的排在上方
     - 2026-09-16：竖向柱状图分类轴名称统一倾斜展示，支持截断与悬停查看完整名称
    - 2026-09-16：倾斜标签改为按可用空间自动抽稀，修复分类过多时 x 轴名称相互重叠
    - 2026-09-16：折线图仅单条数据时展示圆点，避免无线段时数据看不见
    - 2026-10-13：折线图加大 grid.right 内边距，避免最右侧刻度标签贴边被截断
-->
<template>
  <div class="statistics-chart">
    <ChartEmpty v-if="!hasData" />
    <div v-show="hasData" ref="chartRef" class="statistics-chart__canvas"></div>
  </div>
</template>

<script lang="ts" setup>
// Vue 生命周期与响应式 API。
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
// ECharts 图表引擎。
import * as echarts from 'echarts';
// 图表无数据空态组件。
import ChartEmpty from '@/components/ChartEmpty/index.vue';

// 图表数据使用字段索引，支持不同接口返回结构复用同一图表组件。
export type StatisticsChartItem = Record<string, string | number | undefined>;
// 环形图数据项类型。
export type StatisticsPieItem = Record<string, string | number | undefined>;

// 支持的图表类型。
export type StatisticsChartType = 'bar' | 'horizontalBar' | 'line' | 'donut';

// 图表入参及默认字段映射。
const props = withDefaults(
  defineProps<{
    type: StatisticsChartType;
    data: StatisticsChartItem[] | StatisticsPieItem[];
    color?: string;
    colors?: string[];
    categoryKey?: string;
    valueKey?: string;
    showLabel?: boolean;
  }>(),
  { color: '#1677ff', colors: undefined, categoryKey: 'label', valueKey: 'value', showLabel: true }
);

// ECharts 容器 DOM 引用。
const chartRef = ref<HTMLDivElement | null>(null);
// ECharts 实例，在组件销毁时释放。
let chartInstance: echarts.ECharts | null = null;

// 竖向柱状图分类轴名称展示规则：倾斜角度、与轴线的间距、截断字符数。
const CATEGORY_LABEL = { rotate: 30, margin: 8, maxLength: 5 };

// ECharts 元素事件类型。
type AxisLabelEvent = echarts.ECElementEvent & {
  componentType?: string;
  targetType?: string;
  value?: string | number;
};

// 环形图使用 categoryKey/valueKey 转换为 ECharts 饼图数据结构。
const isPieData = (data: StatisticsChartItem[] | StatisticsPieItem[]) => props.type === 'donut' && data.length > 0;
/** 是否有可绘制数据：列表为空或数值全为 0 时展示空态。 */
const hasData = computed(() => props.data.some((item) => Number(item[props.valueKey] ?? 0) > 0));

// 转义数据中的标签文本，避免自定义 HTML tooltip 注入标签。
const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

// 按字符数截断分类轴名称，短名称保持原样。
const formatCategoryLabel = (value: string) => {
  const characters = Array.from(value);
  return characters.length > CATEGORY_LABEL.maxLength ? `${characters.slice(0, CATEGORY_LABEL.maxLength).join('')}...` : value;
};

// 悬停分类轴标签时，展示截断前的完整名称。
const handleAxisLabelMouseOver = (params: AxisLabelEvent) => {
  if (params.componentType !== 'xAxis' || params.targetType !== 'axisLabel') return;
  chartInstance?.dispatchAction({
    type: 'showTip',
    x: params.event.offsetX,
    y: params.event.offsetY,
    tooltip: { formatter: escapeHtml(String(params.value ?? '')) }
  });
};

// 移出分类轴标签时关闭名称提示。
const handleAxisLabelMouseOut = (params: AxisLabelEvent) => {
  if (params.componentType !== 'xAxis' || params.targetType !== 'axisLabel') return;
  chartInstance?.dispatchAction({ type: 'hideTip' });
};

// 环形图图例百分比随接口数据变化，避免展示固定值。
const getPiePercent = (name: string) => {
  if (!isPieData(props.data)) return '0%';
  const total = props.data.reduce((sum, item) => sum + Number(item[props.valueKey] ?? 0), 0);
  const value = Number(props.data.find((item) => item[props.categoryKey] === name)?.[props.valueKey] ?? 0);
  return total ? `${Math.round((value / total) * 100)}%` : '0%';
};

// 根据图表类型生成并更新 ECharts 配置。
const renderChart = async () => {
  await nextTick();
  if (!hasData.value) {
    chartInstance?.clear();
    return;
  }
  if (!chartRef.value) return;
  // 实例化后注册分类轴标签悬停事件，用于展示截断前的完整名称。
  if (!chartInstance) {
    chartInstance = echarts.init(chartRef.value);
    chartInstance.on('mouseover', handleAxisLabelMouseOver);
    chartInstance.on('mouseout', handleAxisLabelMouseOut);
  }

  if (props.type === 'donut') {
    chartInstance.setOption(
      {
        tooltip: { trigger: 'item' },
        legend: {
          orient: 'vertical',
          right: '12%',
          top: 'middle',
          itemWidth: 8,
          itemHeight: 8,
          itemGap: 18,
          icon: 'circle',
          textStyle: { color: '#606266', fontSize: 16, padding: [0, 0, 0, 4] },
          formatter: (name: string) => `${name}    ${getPiePercent(name)}`
        },
        color: props.colors ?? ['#A0BCE8', '#FFE999', '#95A4FC', '#7DBBFF', '#B899EB', '#71DD8C', '#177FFF', '#FF8585'],
        series: [
          {
            type: 'pie',
            radius: ['39%', '64%'],
            center: ['36%', '52%'],
            itemStyle: { borderColor: '#fff', borderWidth: 2 },
            label: { show: false },
            labelLine: { show: false },
            data: isPieData(props.data)
              ? props.data.map((item) => ({
                  name: item[props.categoryKey],
                  value: item[props.valueKey]
                }))
              : []
          }
        ]
      },
      true
    );
    return;
  }

  // 非环形图直接使用传入数据。
  const data = isPieData(props.data) ? [] : props.data;
  // 是否使用横向柱状布局。
  const horizontal = props.type === 'horizontalBar';
  // 是否使用折线图配置。
  const line = props.type === 'line';
  // 竖向柱状图分类轴名称倾斜展示，折线与环形图不受影响。
  const tilted = props.type === 'bar';
  // 折线图只有一条数据时画不出线段，需要展示圆点才能看见数据，多条数据保持不显示圆点。
  const singleLinePoint = line && data.length === 1;
  // 分类轴展示数据。
  const categories = data.map((item) => item[props.categoryKey] ?? '');
  chartInstance.setOption(
    {
      tooltip: { trigger: 'axis', axisPointer: { type: line ? 'line' : 'shadow' } },
      grid: horizontal
        ? { top: 10, left: 20, right: 36, bottom: 10, containLabel: true }
        : {
            top: line ? 26 : 22,
            left: 26,
            // 折线图 boundaryGap=false 时最右侧刻度紧贴绘图区右边缘，标签易被裁断；右侧多预留空间。
            right: line ? 30 : 10,
            bottom: tilted ? 0 : 20,
            containLabel: true
          },
      xAxis: horizontal
        ? {
            type: 'value',
            axisLine: { show: false },
            axisTick: { show: false },
            axisLabel: { color: '#a7b0bf', fontSize: 14 },
            splitLine: { lineStyle: { color: '#f0f3f7' } }
          }
        : {
            type: 'category',
            data: categories,
            // 单条折线数据保留轴间距，保证圆点居中且不会被坐标轴截断。
            boundaryGap: singleLinePoint || !line,
            triggerEvent: tilted,
            axisTick: { show: false },
            axisLine: { lineStyle: { color: '#edf1f6' } },
            axisLabel: tilted
              ? {
                  color: '#a7b0bf',
                  fontSize: 14,
                  rotate: CATEGORY_LABEL.rotate,
                  margin: CATEGORY_LABEL.margin,
                  // 不强制展示全部标签：分类过多时由 ECharts 结合倾斜角度自动抽稀，避免名称相互重叠。
                  formatter: formatCategoryLabel
                }
              : { color: '#a7b0bf', fontSize: 14 }
          },
      yAxis: horizontal
        ? {
            type: 'category',
            data: categories,
            // 数值大的排在上方，与接口返回的降序数据保持一致。
            inverse: true,
            axisTick: { show: false },
            axisLine: { show: false },
            axisLabel: { color: '#a7b0bf', fontSize: 14 }
          }
        : {
            type: 'value',
            minInterval: 1,
            // 单条折线数据时顶部额外下压 20%，避免数据点顶到图表上边缘。
            max: singleLinePoint ? ({ max }: { max: number }) => max + Math.max(max * 0.2, 1) : undefined,
            axisLine: { show: false },
            axisTick: { show: false },
            axisLabel: { color: '#a7b0bf', fontSize: 14 },
            splitLine: { lineStyle: { color: '#edf1f6', type: 'dashed' } }
          },
      series: [
        {
          type: line ? 'line' : 'bar',
          smooth: line,
          barMaxWidth: horizontal ? 8 : 26,
          symbol: line ? (singleLinePoint ? 'circle' : 'none') : undefined,
          symbolSize: line ? (singleLinePoint ? 8 : 0) : undefined,
          itemStyle: {
            color: props.color,
            borderColor: '#fff',
            borderWidth: singleLinePoint ? 2 : 0,
            borderRadius: horizontal ? [0, 2, 2, 0] : [2, 2, 0, 0]
          },
          lineStyle: line ? { color: props.color, width: 2 } : undefined,
          areaStyle: line
            ? {
                color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                  { offset: 0, color: 'rgba(23, 127, 255, 0.18)' },
                  { offset: 1, color: 'rgba(23, 127, 255, 0.02)' }
                ])
              }
            : undefined,
          label: {
            show: props.showLabel,
            position: horizontal ? 'right' : 'top',
            color: '#9ba6b5',
            fontSize: 14,
            formatter: (params: { value: number }) => `${params.value}`
          },
          data: data.map((item) => item[props.valueKey] ?? 0)
        }
      ]
    },
    true
  );
};

// 容器尺寸变化时同步调整图表尺寸。
const resizeChart = () => chartInstance?.resize();

// 初始化图表并监听窗口尺寸变化。
onMounted(() => {
  renderChart();
  window.addEventListener('resize', resizeChart);
});

// 图表配置或数据变化时重新渲染。
watch(() => [props.type, props.data, props.color, props.categoryKey, props.valueKey, props.showLabel], renderChart, { deep: true });

// 移除事件监听并销毁 ECharts 实例。
onBeforeUnmount(() => {
  window.removeEventListener('resize', resizeChart);
  chartInstance?.off('mouseover', handleAxisLabelMouseOver);
  chartInstance?.off('mouseout', handleAxisLabelMouseOut);
  chartInstance?.dispose();
  chartInstance = null;
});
</script>

<style lang="scss" scoped>
.statistics-chart {
  width: 100%;
  height: 100%;
  min-height: 130px;
}

.statistics-chart__canvas {
  width: 100%;
  height: 100%;
  min-height: 130px;
}
</style>
