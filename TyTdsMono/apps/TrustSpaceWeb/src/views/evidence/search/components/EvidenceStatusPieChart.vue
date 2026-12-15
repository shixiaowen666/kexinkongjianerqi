<!--
  标题：      EvidenceStatusPieChart.vue
  功能：      存证检索与分析-饼图
  说明：      展示当前筛选结果中存证状态的占比情况
  当前版本：   1.0
  开发信息：   Created by anran 2026-08-03
  修改记录：
  修改人：        anran
  修改时间：      2026-08-03
  修改内容：      为存证检索与分析页新增状态占比饼图组件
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
        <span>存证状态占比</span>
      </div>
    </template>
    <div class="chart-content">
      <ChartEmpty v-if="!hasData" />
      <template v-else>
        <div ref="chartRef" class="chart-body"></div>
        <div class="chart-legend">
          <div v-for="(item, index) in data" :key="item.name" class="legend-item">
            <span class="legend-dot" :style="{ backgroundColor: chartColors[index % chartColors.length] }"></span>
            <span class="legend-text">{{ item.name }}</span>
            <span class="legend-value">{{ item.value }}</span>
          </div>
        </div>
      </template>
    </div>
  </el-card>
</template>

<script lang="ts" setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import * as echarts from 'echarts';
import ChartEmpty from '@/components/ChartEmpty/index.vue';
import { hasNameValueChartData } from '@/utils/chartHasData';

// 饼图直接使用统计接口的 name/value 数据结构。
interface ChartItem {
  name?: string;
  value?: number;
}

// 父页面传入三类状态数量，组件仅负责可视化。
const props = defineProps<{
  data: ChartItem[];
}>();

// 是否有可绘制数据：数值全为 0 时展示空态。
const hasData = computed(() => hasNameValueChartData(props.data));

/** 饼图分段颜色，与交付失败原因分布保持一致。 */
const chartColors = ['#2f7fec', '#34c759', '#75aef7', '#62ddc8', '#b7c6df', '#e8edf5'];

// 图表容器 DOM 引用。
const chartRef = ref<HTMLDivElement | null>(null);
// ECharts 实例在首次渲染时创建，后续复用。
let chartInstance: echarts.ECharts | null = null;

// 响应窗口变化，保持饼图和图例布局稳定。
const resizeChart = () => {
  chartInstance?.resize();
};

// 渲染或更新饼图配置，颜色和图例顺序与页面设计稿保持一致。
const renderChart = async () => {
  await nextTick();
  if (!hasData.value) {
    // 空态时图表容器已被移除，需同步销毁实例，数据恢复后重新初始化。
    chartInstance?.clear();
    chartInstance?.dispose();
    chartInstance = null;
    return;
  }
  if (!chartRef.value) return;
  if (!chartInstance) {
    chartInstance = echarts.init(chartRef.value);
  }

  chartInstance.setOption({
    color: chartColors,
    tooltip: { trigger: 'item' },
    series: [
      {
        type: 'pie',
        radius: ['40%', '68%'],
        center: ['58%', '50%'],
        avoidLabelOverlap: true,
        itemStyle: {
          borderColor: '#ffffff',
          borderWidth: 2
        },
        label: { show: false },
        labelLine: { show: false },
        data: props.data
      }
    ]
  });
};

// 外部统计数据变化时重新设置图表 option。
watch(
  () => props.data,
  () => {
    renderChart();
  },
  { deep: true }
);

// 首次挂载时初始化图表并监听窗口尺寸。
onMounted(() => {
  renderChart();
  window.addEventListener('resize', resizeChart);
});

// 页面离开时销毁图表实例，避免重复初始化残留。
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

.chart-body {
  flex: 0 0 54%;
  height: 220px;
}

.chart-content {
  display: flex;
  align-items: center;
  min-width: 0;

  :deep(.chart-empty) {
    flex: 1;
  }
}

.chart-legend {
  display: flex;
  flex: 0 0 156px;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.legend-dot {
  width: 9px;
  height: 9px;
  border-radius: 2px;
}

.legend-text {
  flex: 1;
  max-width: 110px;
  overflow: hidden;
  color: #606266;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.legend-value {
  color: #606266;
  font-size: 12px;
}

:deep(.el-card__header) {
  padding: 8px 14px 0;
  border-bottom: 0;
}

:deep(.el-card__body) {
  padding: 6px 10px 10px !important;
}
</style>
