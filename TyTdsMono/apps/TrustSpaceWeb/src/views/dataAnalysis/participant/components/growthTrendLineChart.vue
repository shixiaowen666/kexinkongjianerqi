<!--
  标题：         growthTrendLineChart.vue
  功能：         主体增长趋势折线图
  说明：         参与主体分析-增长趋势，右侧为日期范围选择（快捷一月/三月/一年）
  当前版本：     1.2
  创建信息：     Created by 郭旭东 on 2026-08-04
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-08-07
  修改内容：      按蓝湖稿细化配色/平滑折线/周期切换，一屏自适应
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
-->
<template>
  <el-card class="chart-card" shadow="never">
    <template #header>
      <div class="chart-header">
        <div class="chart-title">主体增长趋势</div>
        <AnalysisDateRangePicker @change="handleRangeChange" />
      </div>
    </template>
    <div class="chart-body-wrap">
      <ChartEmpty v-if="!hasData" />
      <div v-show="hasData" ref="chartRef" class="chart-body"></div>
    </div>
  </el-card>
</template>

<script lang="ts" setup name="GrowthTrendLineChart">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import * as echarts from 'echarts';
import type { ParticipantAxisChartVO } from '@/api/dataAnalysis/participant/types';
import ChartEmpty from '@/components/ChartEmpty/index.vue';
import { hasAxisChartData } from '@/utils/chartHasData';
import AnalysisDateRangePicker, { type AnalysisDateRangeValue } from './analysisDateRangePicker.vue';

/** 当前区间折线数据（由父组件按 startDate/endDate 请求后传入） */
const props = withDefaults(defineProps<{ data?: ParticipantAxisChartVO }>(), {
  data: () => ({ categories: [], series: [] })
});

const emit = defineEmits<{
  /** 时间范围变更，父组件据此重新请求折线接口 */
  (e: 'range-change', value: AnalysisDateRangeValue): void;
}>();

const chartRef = ref<HTMLDivElement | null>(null);
let chartInstance: echarts.ECharts | null = null;
let resizeObserver: ResizeObserver | null = null;

/** 折线配色：主体总数 / 增长数 / 注销数量 */
const LINE_COLORS = ['#177FFF', '#6BD793', '#B899EB'];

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
      color: LINE_COLORS,
      tooltip: {
        trigger: 'axis',
        backgroundColor: '#177FFF',
        borderWidth: 0,
        padding: [6, 10],
        textStyle: { color: '#fff', fontSize: 12 },
        // 指示条置于折线之上，避免被曲线/网格线截成虚线；宽度保持较细
        axisPointer: {
          type: 'line',
          z: 10,
          lineStyle: {
            color: 'rgba(23, 127, 255, 0.22)',
            width: 32,
            type: 'solid'
          }
        },
        formatter: (params: any) => {
          if (!Array.isArray(params) || !params.length) return '';
          const title = params[0].axisValueLabel || params[0].name;
          const lines = params.map((item: any) => `${item.marker}${item.seriesName}：${item.value}`);
          return `${title}<br/>${lines.join('<br/>')}`;
        }
      },
      legend: {
        top: 0,
        left: 'center',
        itemWidth: 8,
        itemHeight: 8,
        itemGap: 24,
        icon: 'circle',
        textStyle: { color: '#000', fontSize: 12 }
      },
      grid: {
        top: 36,
        left: 12,
        right: 16,
        bottom: 8,
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: categories,
        boundaryGap: false,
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
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        showSymbol: false,
        lineStyle: {
          width: 2,
          color: LINE_COLORS[index % LINE_COLORS.length]
        },
        itemStyle: {
          color: LINE_COLORS[index % LINE_COLORS.length]
        },
        emphasis: {
          scale: false,
          itemStyle: {
            borderWidth: 0
          }
        },
        data: item.data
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
