<!--
  标题：         DeliveryStatusPieChart.vue
  功能：         数据产品交付失败原因饼图
  说明：         使用接口失败原因分布数据绘制饼图和图例
  当前版本：     1.0
  创建信息：     Created by anran on 2026-08-10
  修改记录：
  修改人：       anran
    - 2026-08-10：补充组件注释
    - 2026-09-11：无数据时展示空态图片（emptyEcharts + 暂无数据）
-->
<template>
  <el-card class="chart-card" shadow="never">
    <template #header>
      <div class="chart-title">
        <span class="chart-title-mark"></span>
        <span>交付类型分布</span>
      </div>
    </template>
    <div class="chart-content">
      <ChartEmpty v-if="!hasData" :style="{ height: chartHeight }" />
      <div v-show="hasData" ref="chartRef" class="chart-body"></div>
      <div v-if="hasData" class="chart-legend">
        <div v-for="(item, index) in data" :key="item.name" class="legend-item">
          <span class="legend-dot" :style="{ backgroundColor: chartColors[index % chartColors.length] }"></span>
          <span class="legend-text">{{ item.name }}</span>
          <span class="legend-value">{{ item.value }}</span>
        </div>
      </div>
    </div>
  </el-card>
</template>

<script lang="ts" setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import * as echarts from 'echarts';
import ChartEmpty from '@/components/ChartEmpty/index.vue';
import type { DeliveryPieVO } from '@/api/statisticsIndex/types';

/** 图表数据与尺寸参数 */
const props = defineProps<{
  data: DeliveryPieVO[];
  chartHeight?: number;
}>();

/** 饼图分段颜色 */
const chartColors = ['#A0BCE8', '#FFE999', '#95A4FC', '#7DBBFF', '#B899EB', '#71DD8C', '#177FFF', '#FF8585'];
/** 图表容器高度 */
const chartHeight = computed(() => `${props.chartHeight ?? 160}px`);
/** 是否有可绘制数据：列表为空或数值全为 0 时展示空态 */
const hasData = computed(() => props.data.some((item) => Number(item.value) > 0));
/** ECharts 挂载元素 */
const chartRef = ref<HTMLDivElement | null>(null);
/** ECharts 实例 */
let chartInstance: echarts.ECharts | null = null;

/** 根据失败原因数据绘制饼图 */
const renderChart = async () => {
  await nextTick();
  if (!hasData.value) {
    chartInstance?.clear();
    return;
  }
  if (!chartRef.value) return;
  chartInstance ??= echarts.init(chartRef.value);
  chartInstance.setOption({
    color: chartColors,
    tooltip: { trigger: 'item' },
    series: [
      {
        type: 'pie',
        radius: ['40%', '68%'],
        // 将圆环靠近右侧图例，避免宽卡片中图文距离过大。
        center: ['58%', '50%'],
        avoidLabelOverlap: true,
        itemStyle: {
          borderColor: '#ffffff',
          borderWidth: 2
        },
        label: {
          show: false
        },
        labelLine: { show: false },
        data: props.data
      }
    ]
  });
};

/** 适配窗口尺寸变化 */
const resizeChart = () => {
  chartInstance?.resize();
};

/** 数据变化后重绘图表 */
watch(() => props.data, renderChart, { deep: true });

/** 初始化图表并监听窗口尺寸 */
onMounted(() => {
  renderChart();
  window.addEventListener('resize', resizeChart);
});

/** 释放图表资源和事件监听 */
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
  font-size: 13px;
  font-weight: 500;
}

.chart-title-mark {
  width: 3px;
  height: 14px;
  background: #1677ff;
}

.chart-body {
  flex: 0 0 54%;
  height: v-bind(chartHeight);
}

.chart-content {
  display: flex;
  align-items: center;
  min-width: 0;
}

.chart-legend {
  display: flex;
  flex: 0 0 186px;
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
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.legend-text {
  flex: 1;
  max-width: 120px;
  overflow: hidden;
  color: #606266;
  font-size: 16px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.legend-value {
  color: #606266;
  font-size: 16px;
}

:deep(.el-card__header) {
  padding: 8px 14px 0;
  border-bottom: 0;
}

:deep(.el-card__body) {
  padding: 6px 10px 10px !important;
}
</style>
