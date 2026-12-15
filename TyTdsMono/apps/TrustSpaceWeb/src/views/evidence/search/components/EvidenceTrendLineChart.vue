<!--
  标题：      EvidenceTrendLineChart.vue
  功能：      存证检索与分析-折线图
  说明：      展示当前筛选结果在近 6 个月内的新增趋势
  当前版本：   1.0
  开发信息：   Created by anran 2026-08-03
  修改记录：
  修改人：        anran
  修改时间：      2026-08-03
  修改内容：      为存证检索与分析页新增近 6 月趋势折线图组件
  修改人：        anran
  修改时间：      2026-08-19
  修改内容：      补充图表状态、交互及销毁维护注释
  修改人：        anran
  修改时间：      2026-09-11
  修改内容：      无数据时展示空态图片（emptyEcharts + 暂无数据）
// 修改人：        anran
// 修改时间：      2026-09-16
// 修改内容：      仅单条数据时展示圆点，多条数据保持不显示圆点的现状
-->
<template>
  <el-card class="chart-card" shadow="never">
    <template #header>
      <div class="chart-title">
        <span class="chart-title-mark"></span>
        <span>近6月存证新增趋势</span>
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

// 折线图直接使用统计接口的 name/value 数据结构。
interface ChartItem {
  name?: string;
  value?: number;
}

// 趋势数据由搜索页计算后传入，组件只负责渲染。
const props = defineProps<{
  data: ChartItem[];
}>();

// 是否有可绘制数据：列表为空或数值全为 0 时展示空态。
const hasData = computed(() => hasNameValueChartData(props.data));

// 图表容器 DOM 引用。
const chartRef = ref<HTMLDivElement | null>(null);
// ECharts 实例在首次渲染后复用，避免重复创建。
let chartInstance: echarts.ECharts | null = null;
// 当前悬停的数据点索引，用于显示与参考图一致的数值气泡。
const activeIndex = ref<number | null>(null);
let handleMouseMove: ((event: { offsetX: number; offsetY: number }) => void) | null = null;
let handleMouseLeave: (() => void) | null = null;
// 鼠标事件是否已绑定，空态恢复后实例重建时补绑，避免悬停交互丢失。
let handlersBound = false;
// 是否只有一条数据：单条数据画不出线段，需要展示圆点才能看见数据。
const isSinglePoint = computed(() => props.data.length === 1);

// 自适应卡片宽度变化。
const resizeChart = () => {
  chartInstance?.resize();
};

/** 生成当前悬停点的高亮标记。 */
const getHighlightData = () => {
  if (activeIndex.value === null) return [];
  const currentItem = props.data[activeIndex.value];
  if (!currentItem) return [];

  return [
    {
      value: [activeIndex.value, currentItem.value ?? 0],
      label: {
        show: true,
        position: 'top',
        distance: -2,
        align: 'center',
        formatter: `{value|${currentItem.value ?? 0}}\n{arrow|▼}`,
        rich: {
          value: {
            color: '#ffffff',
            fontSize: 10,
            fontWeight: 600,
            padding: [4, 8],
            borderRadius: 4,
            backgroundColor: '#2f89f8',
            lineHeight: 18
          },
          arrow: {
            color: '#2f89f8',
            fontSize: 10,
            lineHeight: 10,
            padding: [-5, 0, 0, 0]
          }
        }
      }
    }
  ];
};

/** 在图表实例就绪时绑定悬停事件，保证空态恢复后交互仍可用。 */
const bindChartEvents = () => {
  if (handlersBound || !chartInstance || !handleMouseMove || !handleMouseLeave) return;
  chartInstance.getZr().on('mousemove', handleMouseMove);
  chartInstance.getZr().on('globalout', handleMouseLeave);
  handlersBound = true;
};

// 渲染或更新折线图配置，使用非平滑折线贴近设计稿样式。
const renderChart = async () => {
  await nextTick();
  if (!hasData.value) {
    activeIndex.value = null;
    chartInstance?.clear();
    return;
  }
  if (!chartRef.value) return;
  if (!chartInstance) {
    chartInstance = echarts.init(chartRef.value);
  }
  bindChartEvents();

  chartInstance.setOption({
    color: ['#2f89f8'],
    tooltip: {
      trigger: 'axis',
      showContent: false,
      axisPointer: {
        type: 'line',
        snap: true,
        lineStyle: { color: 'transparent' }
      }
    },
    grid: {
      top: 16,
      left: 14,
      right: 14,
      bottom: 10,
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: props.data.map((item) => item.name),
      // 单条数据保留轴间距，保证圆点居中且不会被坐标轴截断。
      boundaryGap: isSinglePoint.value,
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#edf1f6' } },
      axisLabel: {
        color: '#a7b0bf',
        fontSize: 10,
        interval: (index: number) => shouldShowAxisLabel(index, props.data.length),
        margin: 10
      },
      axisPointer: {
        show: true,
        snap: true,
        lineStyle: { color: 'transparent' }
      }
    },
    yAxis: {
      type: 'value',
      // 单条数据时顶部额外下压 20%，避免数据点及悬停气泡顶到图表上边缘。
      max: ({ max, min }: { max: number; min: number }) =>
        isSinglePoint.value ? max + Math.max(max * 0.2, 1) : max + Math.max((max - min) * 0.12, 1),
      splitLine: { lineStyle: { color: '#f1f4f8' } },
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        color: '#c2c9d4',
        fontSize: 10
      }
    },
    series: [
      {
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        showSymbol: true,
        lineStyle: {
          color: '#2f89f8',
          width: 2,
          cap: 'round',
          join: 'round'
        },
        // 多条数据不显示圆点；单条数据无线段，圆点保持可见。
        itemStyle: {
          color: '#2f89f8',
          borderColor: '#fff',
          borderWidth: isSinglePoint.value ? 1 : 0,
          opacity: isSinglePoint.value ? 1 : 0
        },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(47, 137, 248, 0.14)' },
            { offset: 1, color: 'rgba(47, 137, 248, 0.02)' }
          ])
        },
        data: props.data.map((item) => item.value),
        emphasis: {
          focus: 'series',
          scale: false,
          itemStyle: { color: '#2f89f8', opacity: 1 }
        }
      },
      {
        type: 'scatter',
        silent: true,
        animation: false,
        coordinateSystem: 'cartesian2d',
        symbol: 'circle',
        symbolSize: 7,
        data: getHighlightData(),
        itemStyle: { color: '#2f89f8', opacity: 1 },
        label: { show: true },
        emphasis: { disabled: true },
        z: 6,
        zlevel: 1
      }
    ]
  });
};

// 监听趋势数据变化，筛选条件变化后及时刷新折线图。
watch(
  () => props.data,
  () => {
    renderChart();
  },
  { deep: true }
);
watch(activeIndex, renderChart);

// 挂载时定义悬停事件、初始化图表并绑定窗口 resize 监听。
onMounted(async () => {
  handleMouseMove = (event) => {
    if (!chartInstance || !chartRef.value) return;
    const pointInGrid = chartInstance.containPixel('grid', [event.offsetX, event.offsetY]);
    if (!pointInGrid) {
      activeIndex.value = null;
      return;
    }

    const axisValue = chartInstance.convertFromPixel({ seriesIndex: 0 }, [event.offsetX, event.offsetY]);
    const rawIndex = Array.isArray(axisValue) ? axisValue[0] : axisValue;
    if (typeof rawIndex !== 'number' || Number.isNaN(rawIndex)) {
      activeIndex.value = null;
      return;
    }

    activeIndex.value = Math.max(0, Math.min(props.data.length - 1, Math.round(rawIndex)));
  };
  handleMouseLeave = () => {
    activeIndex.value = null;
  };
  await renderChart();
  window.addEventListener('resize', resizeChart);
});

// 卸载时销毁实例和监听器，防止资源泄漏。
onBeforeUnmount(() => {
  window.removeEventListener('resize', resizeChart);
  if (handleMouseMove) {
    chartInstance?.getZr().off('mousemove', handleMouseMove);
  }
  if (handleMouseLeave) {
    chartInstance?.getZr().off('globalout', handleMouseLeave);
  }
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
  color: #2f3640;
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
  height: 220px;
}

:deep(.el-card__header) {
  padding: 14px 14px 0;
  border-bottom: 0;
}

:deep(.el-card__body) {
  padding: 10px !important;
}
</style>
