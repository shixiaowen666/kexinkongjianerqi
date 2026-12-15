<!--
  标题：         registerTrendLineChart.vue
  功能：         数据资源登记趋势折线图
  说明：         数据资源登记分析-登记趋势，右侧日期范围选择（快捷一月/三月/一年）
  当前版本：     2.1
  创建信息：     Created by 郭旭东 on 2026-08-04
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-08-06
  修改内容：      按蓝湖稿调整配色、平滑曲线、轴指针与月季年切换
  修改人：        郭旭东
  修改时间：      2026-08-11
  修改内容：      改为单周期数据 + period-change，对接真实 line 接口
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
        <div class="chart-title">数据资源登记趋势</div>
        <AnalysisDateRangePicker @change="handleRangeChange" />
      </div>
    </template>
    <div class="chart-body-wrap">
      <ChartEmpty v-if="!hasData" />
      <div v-show="hasData" ref="chartRef" class="chart-body"></div>
    </div>
  </el-card>
</template>

<script lang="ts" setup name="RegisterTrendLineChart">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import * as echarts from 'echarts';
import type { DataResourceAxisChartVO } from '@/api/dataAnalysis/dataResourceRegister/types';
import ChartEmpty from '@/components/ChartEmpty/index.vue';
import { hasAxisChartData } from '@/utils/chartHasData';
import AnalysisDateRangePicker, {
  type AnalysisDateRangeValue
} from '@/views/dataAnalysis/participant/components/analysisDateRangePicker.vue';

/** 当前区间登记趋势数据（由父组件按 startDate/endDate 请求后传入） */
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

/** 折线系列配色：新增 / 更新 / 注销 */
const LINE_COLORS = ['#177FFF', '#6BD793', '#B899EB'];

/** 当前图表数据 */
const chartData = computed(() => props.data || { categories: [], series: [] });

/** 是否有可绘制数据：无分类或数值全为 0 时展示 ChartEmpty */
const hasData = computed(() => hasAxisChartData(chartData.value));

/** 窗口尺寸变化时自适应图表 */
const resizeChart = () => {
  chartInstance?.resize();
};

/** Y 轴标签：大数值显示为 K */
const formatAxisValue = (value: number) => {
  if (value >= 1000) {
    const k = value / 1000;
    return Number.isInteger(k) ? `${k}K` : `${k.toFixed(1)}K`;
  }
  return String(value);
};

/** 渲染/更新登记趋势折线图 */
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
        top: 44,
        left: 16,
        right: 24,
        bottom: 12,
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
