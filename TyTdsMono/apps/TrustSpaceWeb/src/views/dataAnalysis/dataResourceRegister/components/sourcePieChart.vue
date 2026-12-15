<!--
  标题：         sourcePieChart.vue
  功能：         数据资源来源分布环形图
  说明：         设计稿 545×414；环形 186×186 + 右侧自定义图例 + 查看详情
  当前版本：     1.5
  创建信息：     Created by 郭旭东 on 2026-08-04
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-08-06
  修改内容：      按蓝湖稿改为环形图 + 右侧图例与设计配色
  修改人：        郭旭东
  修改时间：      2026-08-11
  修改内容：      按蓝湖 1920 稿校正扇区色序、图例排版与一屏自适应
  修改人：        郭旭东
  修改时间：      2026-08-11
  修改内容：      环形图比例与布局对齐数据产品来源分布（自定义图例 + radius 46%/72%）
  修改人：        郭旭东
  修改时间：      2026-08-11
  修改内容：      标题栏新增「查看详情」入口
  修改人：        郭旭东
  修改时间：      2026-09-10
  修改内容：      接口无有效数据时隐藏环形图灰色占位圈
  修改人：        郭旭东
  修改时间：      2026-09-11
  修改内容：      无数据时展示 ChartEmpty（emptyEcharts + 暂无数据）
  修改人：        郭旭东
  修改时间：      2026-09-17
  修改内容：      环形图改用设计稿色板
-->
<template>
  <el-card class="chart-card" shadow="never">
    <template #header>
      <div class="chart-header">
        <div class="chart-title">数据资源来源分布</div>
        <button type="button" class="detail-link" @click="handleViewDetail">查看详情</button>
      </div>
    </template>
    <div class="donut-layout">
      <ChartEmpty v-if="!hasData" />
      <template v-else>
        <div ref="chartRef" class="donut-chart"></div>
        <ul class="donut-legend">
          <li v-for="(item, index) in legendList" :key="item.name" class="donut-legend__item">
            <span class="donut-legend__dot" :style="{ background: COLORS[index % COLORS.length] }"></span>
            <span class="donut-legend__name" :title="item.name">{{ item.name }}</span>
            <span class="donut-legend__pct">{{ item.percent }}%</span>
            <span class="donut-legend__val">{{ item.value }}</span>
          </li>
        </ul>
      </template>
    </div>
  </el-card>
</template>

<script lang="ts" setup name="SourcePieChart">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import * as echarts from 'echarts';
import type { ChartNameValueVO } from '@/api/dataAnalysis/dataResourceRegister/types';
import ChartEmpty from '@/components/ChartEmpty/index.vue';
import { DATA_ANALYSIS_DONUT_COLORS } from '@/utils/dataAnalysisChartColors';

/** 来源分布数据（名称-数量） */
const props = withDefaults(
  defineProps<{
    data?: ChartNameValueVO[];
  }>(),
  {
    data: () => []
  }
);

const emit = defineEmits<{
  /** 点击查看详情 */
  (e: 'view-detail'): void;
}>();

/** 图表 DOM 引用 */
const chartRef = ref<HTMLDivElement | null>(null);
/** ECharts 实例 */
let chartInstance: echarts.ECharts | null = null;
let resizeObserver: ResizeObserver | null = null;

/** 环形图配色（设计稿色板） */
const COLORS = [...DATA_ANALYSIS_DONUT_COLORS];

/** 右侧图例：名称 / 占比 / 数量 */
/** 是否有可绘制数据（无数据时不展示灰色空心圈） */
const hasData = computed(() => (props.data || []).some((item) => Number(item.value) > 0));

const legendList = computed(() => {
  const list = props.data || [];
  const total = list.reduce((sum, item) => sum + (Number(item.value) || 0), 0);
  return list.map((item) => ({
    name: item.name,
    value: item.value,
    percent: total > 0 ? ((item.value / total) * 100).toFixed(1) : '0.0'
  }));
});

/** 窗口尺寸变化时自适应图表 */
const resizeChart = () => {
  chartInstance?.resize();
};

/** 渲染/更新来源分布环形图 */
const renderChart = async () => {
  await nextTick();
  if (!hasData.value) {
    chartInstance?.clear();
    chartInstance?.dispose();
    chartInstance = null;
    resizeObserver?.disconnect();
    resizeObserver = null;
    return;
  }
  if (!chartRef.value) return;
  if (!chartInstance) {
    chartInstance = echarts.init(chartRef.value);
    if (!resizeObserver && typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => resizeChart());
      resizeObserver.observe(chartRef.value);
    }
  }

  const list = props.data || [];

  chartInstance.setOption(
    {
      color: COLORS,
      tooltip: {
        trigger: 'item',
        formatter: (params: any) => {
          const row = legendList.value.find((item) => item.name === params.name);
          return `${params.marker}${params.name}<br/>数量：${params.value}<br/>占比：${row?.percent ?? '-'}%`;
        }
      },
      series: [
        {
          type: 'pie',
          /** 与数据产品来源分布一致：内环 46% / 外环 72%，居中 */
          radius: ['46%', '72%'],
          center: ['50%', '50%'],
          label: { show: false },
          labelLine: { show: false },
          data: list.map((item) => ({ name: item.name, value: item.value }))
        }
      ]
    },
    true
  );
  resizeChart();
};

/** 查看详情 */
const handleViewDetail = () => {
  emit('view-detail');
};

/** 数据变更时重绘图表 */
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
  color: #000;
  font-size: 16px;
  font-weight: 400;
  line-height: 24px;
}

.detail-link {
  padding: 0;
  color: #999;
  font-size: 14px;
  line-height: 28px;
  background: none;
  border: none;
  cursor: pointer;

  &:hover {
    color: #177fff;
  }
}

.donut-layout {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 16px;
  min-height: 0;
  overflow: hidden;

  :deep(.chart-empty) {
    flex: 1;
  }
}

.donut-chart {
  flex: 0 1 auto;
  width: min(186px, 42%, 100%);
  max-width: 186px;
  max-height: 100%;
  aspect-ratio: 1 / 1;
  height: auto;
}

.donut-legend {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: clamp(8px, 1.2vh, 14px);
  min-width: 0;
  margin: 0;
  padding: 0;
  list-style: none;
}

.donut-legend__item {
  display: grid;
  grid-template-columns: 12px minmax(0, 1.4fr) 48px 36px;
  gap: 6px;
  align-items: center;
  color: #000;
  font-size: 12px;
  line-height: 1.4;
}

.donut-legend__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.donut-legend__name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.donut-legend__pct,
.donut-legend__val {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
</style>
