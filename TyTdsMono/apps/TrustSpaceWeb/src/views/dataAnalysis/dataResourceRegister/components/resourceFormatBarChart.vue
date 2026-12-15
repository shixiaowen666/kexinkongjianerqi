<!--
  标题：         resourceFormatBarChart.vue
  功能：         数据资源格式分组柱状图
  说明：         数据资源登记分析-资源格式，右侧日期范围选择（快捷一月/三月/一年）
  当前版本：     2.1
  创建信息：     Created by 郭旭东 on 2026-08-06
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-08-06
  修改内容：      按蓝湖稿实现电子文件/图形图像/流媒体/自描述柱图
  修改人：        郭旭东
  修改时间：      2026-08-11
  修改内容：      改为单周期数据 + period-change，对接真实 bar 接口
  修改人：        郭旭东
  修改时间：      2026-08-11
  修改内容：      按蓝湖稿改为日期范围选择，一屏自适应卡片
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
        <div class="chart-title">数据资源格式</div>
        <AnalysisDateRangePicker @change="handleRangeChange" />
      </div>
    </template>
    <div class="chart-body-wrap">
      <ChartEmpty v-if="!hasData" />
      <div v-show="hasData" ref="chartRef" class="chart-body"></div>
    </div>
  </el-card>
</template>

<script lang="ts" setup name="ResourceFormatBarChart">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import * as echarts from 'echarts';
import type { DataResourceAxisChartVO } from '@/api/dataAnalysis/dataResourceRegister/types';
import ChartEmpty from '@/components/ChartEmpty/index.vue';
import { hasAxisChartData } from '@/utils/chartHasData';
import AnalysisDateRangePicker, {
  type AnalysisDateRangeValue
} from '@/views/dataAnalysis/participant/components/analysisDateRangePicker.vue';

/** 当前区间资源格式数据（由父组件按 startDate/endDate 请求后传入） */
const props = withDefaults(
  defineProps<{
    data?: DataResourceAxisChartVO;
  }>(),
  {
    data: () => ({ categories: [], series: [] })
  }
);

const emit = defineEmits<{
  (e: 'range-change', value: AnalysisDateRangeValue): void;
}>();

/** 图表 DOM 引用 */
const chartRef = ref<HTMLDivElement | null>(null);
/** ECharts 实例 */
let chartInstance: echarts.ECharts | null = null;
let resizeObserver: ResizeObserver | null = null;

/** 柱状图系列配色：电子文件 / 图形图像 / 流媒体 / 自描述 */
const BAR_COLORS = ['#6BE6D3', '#177FFF', '#7DBBFF', '#71DD8C'];

/** 当前图表数据 */
const chartData = computed(() => props.data || { categories: [], series: [] });

/** 是否有可绘制数据：无分类或数值全为 0 时展示 ChartEmpty */
const hasData = computed(() => hasAxisChartData(chartData.value));

/** 窗口尺寸变化时自适应图表 */
const resizeChart = () => {
  chartInstance?.resize();
};

/** 渲染/更新资源格式分组柱状图 */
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
        itemWidth: 14,
        itemHeight: 8,
        itemGap: 20,
        icon: 'roundRect',
        textStyle: { color: '#000', fontSize: 12 }
      },
      grid: {
        top: 40,
        left: 16,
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
        splitLine: { lineStyle: { color: '#F0F0F0', type: 'solid' } },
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
