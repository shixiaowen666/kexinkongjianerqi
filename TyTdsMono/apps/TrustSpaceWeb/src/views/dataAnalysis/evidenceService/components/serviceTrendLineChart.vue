<!--
  标题：         serviceTrendLineChart.vue
  功能：         存证服务趋势折线图
  说明：         存证服务分析-服务趋势，右侧为日期范围选择（快捷一月/三月/一年）
  当前版本：     2.1
  创建信息：     Created by 郭旭东 on 2026-08-04
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-08-07
  修改内容：      高度随一屏弹性布局自适应，ResizeObserver 重绘
  修改人：        郭旭东
  修改时间：      2026-08-21
  修改内容：      改为单周期数据入参，月季年切换 emit 由父组件请求接口
  修改人：        郭旭东
  修改时间：      2026-08-21
  修改内容：      月季年切换改为与其他分析模块一致的日期范围选择器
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
        <div class="chart-title">存证服务趋势</div>
        <AnalysisDateRangePicker @change="handleRangeChange" />
      </div>
    </template>
    <div class="chart-body-wrap">
      <ChartEmpty v-if="!hasData" />
      <div v-show="hasData" ref="chartRef" class="chart-body"></div>
    </div>
  </el-card>
</template>

<script lang="ts" setup name="ServiceTrendLineChart">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import * as echarts from 'echarts';
import type { EvidenceServiceAxisChartVO } from '@/api/dataAnalysis/evidenceService/types';
import ChartEmpty from '@/components/ChartEmpty/index.vue';
import { hasAxisChartData } from '@/utils/chartHasData';
import AnalysisDateRangePicker, {
  type AnalysisDateRangeValue
} from '@/views/dataAnalysis/participant/components/analysisDateRangePicker.vue';

/** 当前区间趋势数据（由父组件按 startDate/endDate 请求后传入） */
const props = withDefaults(defineProps<{ data?: EvidenceServiceAxisChartVO }>(), {
  data: () => ({ categories: [], series: [] })
});

const emit = defineEmits<{
  /** 时间范围变更，父组件据此重新请求折线接口 */
  (e: 'range-change', value: AnalysisDateRangeValue): void;
}>();

const chartRef = ref<HTMLDivElement | null>(null);
let chartInstance: echarts.ECharts | null = null;
let resizeObserver: ResizeObserver | null = null;

/** 折线配色：存证次数 / 存证查询 */
const LINE_COLORS = ['#177FFF', '#6BD793'];

const chartData = computed(() => props.data || { categories: [], series: [] });

/** 是否有可绘制数据：无分类或数值全为 0 时展示 ChartEmpty */
const hasData = computed(() => hasAxisChartData(chartData.value));

const resizeChart = () => chartInstance?.resize();

const formatAxisValue = (value: number) => {
  if (value >= 1000) {
    const k = value / 1000;
    return Number.isInteger(k) ? `${k}K` : `${k.toFixed(1)}K`;
  }
  return String(value);
};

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
          const lines = params.map(
            (item: any) => `${item.marker}${item.seriesName}：${item.value}`
          );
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
        right: 20,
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
        axisLabel: {
          color: '#999',
          fontSize: 12,
          formatter: formatAxisValue
        }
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

/** 时间范围变更：通知父组件重新拉取趋势数据 */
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
}

.chart-title {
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
