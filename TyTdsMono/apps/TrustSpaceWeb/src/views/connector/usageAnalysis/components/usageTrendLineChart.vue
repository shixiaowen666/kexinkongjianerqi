<!--
  标题：         usageTrendLineChart.vue
  功能：         连接器使用分析-使用趋势折线图
  说明：         按月展示数据产品交付、数据产品登记、数据资源登记三条趋势曲线
  当前版本：     1.2
  创建信息：     Created by 曹奇虎 on 2026-08-07
  修改记录：
  修改人：        曹奇虎
    - 2026-08-07：新增使用趋势折线图组件
    - 2026-08-07：纵轴标签仅千级以上缩写为 K，适配真实数据量级
    - 2026-08-07：横轴首尾标签向内对齐，修复最后一个日期被裁切
    - 2026-09-11：数据为空时展示暂无数据占位图
-->
<template>
  <div class="usage-trend-wrapper">
    <!-- ECharts 挂载容器 -->
    <div v-show="hasData" ref="chartRef" class="usage-trend-chart"></div>
    <!-- 无数据占位 -->
    <div v-show="!hasData" class="usage-trend-empty">
      <img class="usage-trend-empty__image" :src="emptyEchartsImg" alt="暂无数据" />
      <span class="usage-trend-empty__text">暂无数据</span>
    </div>
  </div>
</template>

<script lang="ts" setup name="UsageTrendLineChart">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import * as echarts from 'echarts';
import type { ConnectorUsageTrendVO } from '@/api/connector/usageAnalysis/types';
import emptyEchartsImg from '@/assets/images/emptyEcharts.png';

/** 使用趋势数据：月份 + 多系列 */
const props = withDefaults(defineProps<{ data?: ConnectorUsageTrendVO }>(), {
  data: () => ({ months: [], series: [] })
});

/** ECharts 容器 DOM */
const chartRef = ref<HTMLDivElement | null>(null);
/** ECharts 实例 */
let chartInstance: echarts.ECharts | null = null;
/** 折线配色（数据产品交付 / 数据产品登记 / 数据资源登记） */
const LINE_COLORS = ['#177fff', '#5bc08d', '#a98bf0'];

/** 横轴月份 */
const months = computed(() => props.data?.months || []);
/** 多系列数据 */
const seriesList = computed(() => props.data?.series || []);
/** 是否有可绘制数据：存在月份且任一系列存在大于 0 的数据，否则展示暂无数据占位 */
const hasData = computed(() => {
  if (!months.value.length || !seriesList.value.length) return false;
  return seriesList.value.some((item) => (item.data || []).some((value) => Number(value) > 0));
});

/** 窗口缩放时重绘图表 */
const resizeChart = () => chartInstance?.resize();

/** 渲染使用趋势折线图 */
const renderChart = async () => {
  await nextTick();
  // 无数据时清空画布，占位图由模板切换展示
  if (!hasData.value) {
    chartInstance?.clear();
    return;
  }
  if (!chartRef.value) return;
  if (!chartInstance) {
    chartInstance = echarts.init(chartRef.value);
  }

  chartInstance.setOption({
    color: LINE_COLORS,
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(23, 127, 255, 0.06)' } }
    },
    legend: {
      top: 0,
      left: 'center',
      icon: 'circle',
      itemWidth: 8,
      itemHeight: 8,
      itemGap: 32,
      textStyle: { color: '#606266', fontSize: 14 }
    },
    grid: { top: 44, left: 16, right: 24, bottom: 8, containLabel: true },
    xAxis: {
      type: 'category',
      data: months.value,
      boundaryGap: false,
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#e8eaee' } },
      splitLine: { show: false },
      // boundaryGap 为 false 时首尾标签居中于轴端点会被裁掉，改为向内对齐
      axisLabel: { color: '#909399', fontSize: 12, alignMinLabel: 'left', alignMaxLabel: 'right' }
    },
    yAxis: {
      type: 'value',
      splitLine: { show: false },
      axisLine: { show: true, lineStyle: { color: '#e8eaee' } },
      axisTick: { show: false },
      axisLabel: {
        color: '#909399',
        fontSize: 12,
        // 真实数据量级较小，仅超过千级才缩写为 K
        formatter: (value: number) => (value >= 1000 ? `${value / 1000}K` : `${value}`)
      }
    },
    series: seriesList.value.map((item, index) => ({
      name: item.name,
      type: 'line',
      smooth: true,
      showSymbol: false,
      symbolSize: 8,
      lineStyle: { width: 2, color: LINE_COLORS[index % LINE_COLORS.length] },
      itemStyle: { color: LINE_COLORS[index % LINE_COLORS.length] },
      data: item.data
    }))
  });
  // 占位图与图表切换后容器尺寸可能变化，强制重算
  resizeChart();
};

/** 数据变更时重绘 */
watch(
  () => props.data,
  () => {
    renderChart();
  },
  { deep: true }
);

/** 初始化图表并监听窗口缩放 */
onMounted(() => {
  renderChart();
  window.addEventListener('resize', resizeChart);
});

/** 卸载时销毁实例、移除监听 */
onBeforeUnmount(() => {
  window.removeEventListener('resize', resizeChart);
  chartInstance?.dispose();
  chartInstance = null;
});
</script>

<style lang="scss" scoped>
/* 图表与占位共用同一高度 */
.usage-trend-wrapper {
  width: 100%;
  height: 340px;
}

/* ECharts 绘图区域 */
.usage-trend-chart {
  width: 100%;
  height: 100%;
}

/* 无数据占位 */
.usage-trend-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
}

.usage-trend-empty__image {
  width: 128px;
  height: 128px;
}

.usage-trend-empty__text {
  margin-top: 8px;
  color: #999999;
  font-size: 16px;
  font-weight: 400;
}
</style>
