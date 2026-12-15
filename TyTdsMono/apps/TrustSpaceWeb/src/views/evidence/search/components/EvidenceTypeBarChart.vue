<!--
  标题：      EvidenceTypeBarChart.vue
  功能：      存证检索与分析-柱状图
  说明：      展示当前筛选结果中各类存证类型的数量分布
  当前版本：   1.0
  开发信息：   Created by anran 2026-08-03
  修改记录：
  修改人：        anran
  修改时间：      2026-08-03
  修改内容：      为存证检索与分析页新增类型分布柱状图组件
  修改人：        anran
  修改时间：      2026-08-19
  修改内容：      补充图表状态、更新及销毁维护注释
  修改人：        anran
  修改时间：      2026-09-11
  修改内容：      无数据时展示空态图片（emptyEcharts + 暂无数据）
-->
<template>
  <el-card class="chart-card" shadow="never">
    <template #header>
      <div class="chart-title">
        <span class="chart-title-mark"></span>
        <span>统计类型分布</span>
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
import { hasNameValueChartData } from '@/utils/chartHasData';
import { shouldShowAxisLabel } from './chartAxisLabel';

// 柱状图直接使用统计接口的 name/value 数据结构。
interface ChartItem {
  name?: string;
  value?: number;
}

// 图表数据由搜索页按当前筛选结果实时传入。
const props = defineProps<{
  data: ChartItem[];
}>();

// 是否有可绘制数据：列表为空或数值全为 0 时展示空态。
const hasData = computed(() => hasNameValueChartData(props.data));

// 图表容器 DOM 引用。
const chartRef = ref<HTMLDivElement | null>(null);
// ECharts 实例在首次挂载时初始化，后续仅更新 option。
let chartInstance: echarts.ECharts | null = null;

// 窗口尺寸变化时同步调整图表大小，避免卡片缩放后显示错位。
const resizeChart = () => {
  chartInstance?.resize();
};

// 渲染或更新柱状图配置；组件不缓存业务数据，只消费 props。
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

  chartInstance.setOption({
    color: ['#2184f4'],
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' }
    },
    grid: {
      top: 40,
      left: 20,
      right: 12,
      bottom: 10,
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: props.data.map((item) => item.name),
      axisTick: { show: false },
      axisLine: { show: false },
      axisLabel: {
        color: '#8c9199',
        fontSize: 12,
        interval: (index: number) => shouldShowAxisLabel(index, props.data.length),
        margin: 20
      }
    },
    yAxis: {
      type: 'value',
      minInterval: 1,
      splitNumber: 5,
      splitLine: {
        lineStyle: {
          color: '#edf0f4',
          type: 'dashed'
        }
      },
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        color: '#a0a5ad',
        fontSize: 12,
        margin: 16
      }
    },
    series: [
      {
        type: 'bar',
        barWidth: '48%',
        data: props.data.map((item) => item.value),
        label: {
          show: false,
          position: 'top',
          color: '#8c9199',
          fontSize: 12,
          distance: 6
        },
        itemStyle: {
          color: '#2184f4',
          borderRadius: [4, 4, 0, 0]
        }
      }
    ]
  });
};

// 监听外部数据变化并刷新图表，保证筛选条件变化后统计同步。
watch(
  () => props.data,
  () => {
    renderChart();
  },
  { deep: true }
);

// 页面挂载后初始化图表并注册 resize 监听。
onMounted(() => {
  renderChart();
  window.addEventListener('resize', resizeChart);
});

// 组件销毁时释放实例和监听器，避免重复挂载造成内存泄漏。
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
  font-size: 14px;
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
}

.chart-body {
  min-width: 0;
  height: 220px;
}

:deep(.el-card__header) {
  padding: 8px 14px 0;
  border-bottom: 0;
}

:deep(.el-card__body) {
  padding: 6px 10px 10px !important;
}
</style>
