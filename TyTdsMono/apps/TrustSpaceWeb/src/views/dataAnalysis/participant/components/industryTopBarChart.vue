<!--
  标题：         industryTopBarChart.vue
  功能：         行业领域 top10 横向条形图
  说明：         参与主体分析-行业领域 top10，右侧为日期范围选择（快捷一月/三月/一年）
  当前版本：     1.2
  创建信息：     Created by 郭旭东 on 2026-08-04
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-08-07
  修改内容：      按蓝湖稿细化多色条/周期切换/标题文案，一屏自适应
  修改人：        郭旭东
  修改时间：      2026-08-10
  修改内容：      月季年切换改为日期范围选择器
  修改人：        郭旭东
  修改时间：      2026-08-10
  修改内容：      按蓝湖 1920 稿对齐卡片内边距与标题行高
  修改人：        郭旭东
  修改时间：      2026-09-11
  修改内容：      无数据时展示 ChartEmpty（emptyEcharts + 暂无数据）
  修改人：        郭旭东
  修改时间：      2026-09-11
  修改内容：      接口返回数值全为 0 时也展示 ChartEmpty
  修改人：        郭旭东
  修改时间：      2026-09-22
  修改内容：      Y 轴标签宽度改为 108px，超出截断并显示省略号
-->
<template>
  <el-card class="chart-card" shadow="never">
    <template #header>
      <div class="chart-header">
        <div class="chart-title">行业领域top10</div>
        <AnalysisDateRangePicker @change="handleRangeChange" />
      </div>
    </template>
    <div class="chart-body-wrap">
      <ChartEmpty v-if="!hasData" />
      <div v-show="hasData" ref="chartRef" class="chart-body"></div>
    </div>
  </el-card>
</template>

<script lang="ts" setup name="IndustryTopBarChart">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import * as echarts from 'echarts';
import type { ChartNameValueVO } from '@/api/dataAnalysis/participant/types';
import ChartEmpty from '@/components/ChartEmpty/index.vue';
import { hasNameValueChartData } from '@/utils/chartHasData';
import AnalysisDateRangePicker, { type AnalysisDateRangeValue } from './analysisDateRangePicker.vue';

/** 行业 TOP10 区间数据（由父组件按 startDate/endDate 请求后传入） */
const props = withDefaults(defineProps<{ data?: ChartNameValueVO[] }>(), {
  data: () => []
});

const emit = defineEmits<{
  /** 时间范围变更，父组件据此重新请求柱状图接口 */
  (e: 'range-change', value: AnalysisDateRangeValue): void;
}>();

const chartRef = ref<HTMLDivElement | null>(null);
let chartInstance: echarts.ECharts | null = null;
let resizeObserver: ResizeObserver | null = null;

/** 条形配色（对齐蓝湖稿自上而下） */
const BAR_COLORS = [
  '#177FFF',
  '#71DD8C',
  '#6BE6D3',
  '#A0BCE8',
  '#A0BCE8',
  '#A0BCE8',
  '#A0BCE8',
  '#A0BCE8',
  '#A0BCE8',
  '#A0BCE8'
];

const chartData = computed(() => props.data || []);

/** 是否有可绘制数据：无条目或数值全为 0 时展示 ChartEmpty */
const hasData = computed(() => hasNameValueChartData(chartData.value));

const resizeChart = () => chartInstance?.resize();

const renderChart = async () => {
  await nextTick();
  if (!hasData.value) {
    chartInstance?.clear();
    return;
  }
  if (!chartRef.value) return;
  if (!chartInstance) {
    chartInstance = echarts.init(chartRef.value);
  }

  const list = chartData.value;
  const names = list.map((item) => item.name);
  const values = list.map((item, index) => ({
    value: item.value,
    itemStyle: {
      color: BAR_COLORS[index % BAR_COLORS.length],
      borderRadius: [0, 2, 2, 0]
    }
  }));

  const maxValue = Math.max(...list.map((item) => Number(item.value) || 0), 0);
  const xMax = Math.max(Math.ceil(maxValue / 4) * 4, 4);

  chartInstance.setOption(
    {
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      grid: { top: 8, left: 4, right: 36, bottom: 4, containLabel: true },
      xAxis: {
        type: 'value',
        min: 0,
        max: xMax,
        interval: xMax / 4,
        splitLine: { lineStyle: { color: '#F0F0F0' } },
        axisLabel: { color: '#999', fontSize: 12 },
        axisTick: { show: false },
        axisLine: { show: false }
      },
      yAxis: {
        type: 'category',
        data: names,
        inverse: true,
        axisTick: { show: false },
        axisLine: { show: false },
        axisLabel: {
          color: '#999',
          fontSize: 12,
          width: 108,
          overflow: 'truncate',
          ellipsis: '...'
        }
      },
      series: [
        {
          type: 'bar',
          data: values,
          barWidth: 9,
          label: {
            show: true,
            position: 'right',
            color: '#999',
            fontSize: 12,
            distance: 6
          }
        }
      ]
    },
    true
  );
  resizeChart();
};

const handleRangeChange = (value: AnalysisDateRangeValue) => {
  emit('range-change', value);
};

watch(
  () => props.data,
  () => {
    renderChart();
  },
  { deep: true }
);

onMounted(() => {
  renderChart();
  window.addEventListener('resize', resizeChart);
  if (chartRef.value && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => resizeChart());
    resizeObserver.observe(chartRef.value);
  }
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', resizeChart);
  resizeObserver?.disconnect();
  resizeObserver = null;
  chartInstance?.dispose();
  chartInstance = null;
});
</script>

<style lang="scss" scoped>
.chart-card {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  border: none;
  border-radius: 4px;
  background: #fff;

  :deep(.el-card__header) {
    flex-shrink: 0;
    padding: 16px 16px 8px;
    border-bottom: none;
  }

  :deep(.el-card__body) {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
    padding: 0 16px 16px;
  }
}

.chart-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 32px;
}

.chart-title {
  flex-shrink: 0;
  color: #000;
  font-size: 16px;
  font-weight: 400;
  line-height: 28px;
}

.chart-body-wrap {
  display: flex;
  flex: 1;
  flex-direction: column;
  width: 100%;
  min-height: 0;
}

.chart-body {
  flex: 1;
  width: 100%;
  height: 100%;
  min-height: 0;
}
</style>
