<!--
  标题：         productFormatBarChart.vue
  功能：         数据产品格式分组柱状图
  说明：         设计稿 1107×414；右侧日期范围选择（快捷一月/三月/一年）
  当前版本：     2.0
  创建信息：     Created by 郭旭东 on 2026-08-07
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-08-07
  修改内容：      按蓝湖稿实现数据集/数据接口/数据服务/其他柱图
  修改人：        郭旭东
  修改时间：      2026-08-12
  修改内容：      月季年切换改为日期范围选择，对接 bar 接口
  修改人：        郭旭东
  修改时间：      2026-09-11
  修改内容：      无数据时展示 ChartEmpty（emptyEcharts + 暂无数据）
  修改人：        郭旭东
  修改时间：      2026-09-11
  修改内容：      接口返回数值全为 0 时也展示 ChartEmpty
-->
<template>
  <el-card class="chart-card" shadow="never">
    <template #header>
      <div class="chart-header">
        <div class="chart-title">数据产品类型</div>
        <AnalysisDateRangePicker @change="handleRangeChange" />
      </div>
    </template>
    <div class="chart-body-wrap">
      <ChartEmpty v-if="!hasData" />
      <div v-show="hasData" ref="chartRef" class="chart-body"></div>
    </div>
  </el-card>
</template>

<script lang="ts" setup name="ProductFormatBarChart">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import * as echarts from 'echarts';
import type { DataProductAxisChartVO } from '@/api/dataAnalysis/dataProductRegister/types';
import ChartEmpty from '@/components/ChartEmpty/index.vue';
import { hasAxisChartData } from '@/utils/chartHasData';
import AnalysisDateRangePicker, { type AnalysisDateRangeValue } from '@/views/dataAnalysis/participant/components/analysisDateRangePicker.vue';

/** 当前区间产品格式数据（由父组件按 startDate/endDate 请求后传入） */
const props = withDefaults(defineProps<{ data?: DataProductAxisChartVO }>(), {
  data: () => ({ categories: [], series: [] })
});

const emit = defineEmits<{
  (e: 'range-change', value: AnalysisDateRangeValue): void;
}>();

const chartRef = ref<HTMLDivElement | null>(null);
let chartInstance: echarts.ECharts | null = null;
let resizeObserver: ResizeObserver | null = null;

/** 数据集 / 数据接口 / 数据服务 / 其他 */
const BAR_COLORS = ['#6BE6D3', '#177FFF', '#7DBBFF', '#B8EEC5'];

const chartData = computed(() => props.data || { categories: [], series: [] });

/** 是否有可绘制数据：无分类或数值全为 0 时展示 ChartEmpty */
const hasData = computed(() => hasAxisChartData(chartData.value));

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

  const categories = chartData.value.categories || [];
  const seriesList = chartData.value.series || [];

  chartInstance.setOption(
    {
      color: BAR_COLORS,
      tooltip: { trigger: 'axis' },
      legend: {
        top: 0,
        left: 'center',
        itemWidth: 19,
        itemHeight: 10,
        itemGap: 20,
        icon: 'roundRect',
        textStyle: { color: '#000', fontSize: 12 }
      },
      grid: {
        top: 40,
        left: 12,
        right: 16,
        bottom: 8,
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: categories,
        axisTick: { show: false },
        axisLine: { lineStyle: { color: '#E8E8E8' } },
        axisLabel: { color: '#999', fontSize: 12 }
      },
      yAxis: {
        type: 'value',
        min: 0,
        splitNumber: 5,
        splitLine: { lineStyle: { color: '#F0F0F0' } },
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: '#999', fontSize: 12 }
      },
      series: seriesList.map((item, index) => ({
        name: item.name,
        type: 'bar',
        barMaxWidth: 14,
        barGap: '20%',
        data: item.data,
        itemStyle: {
          color: BAR_COLORS[index % BAR_COLORS.length],
          borderRadius: [2, 2, 0, 0]
        },
        label: { show: false }
      }))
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
    padding: 12px 16px 4px;
    border-bottom: none;
  }

  :deep(.el-card__body) {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
    padding: 0 12px 12px;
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
  line-height: 24px;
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
