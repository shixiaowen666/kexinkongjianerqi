<!--
  标题：         typeProportionDonutChart.vue
  功能：         连接器类型占比环形图
  说明：         设计稿 545×414；中心总数 + 标注线；右侧日期范围选择
  当前版本：     2.2
  创建信息：     Created by 郭旭东 on 2026-08-04
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-08-07
  修改内容：      按蓝湖稿细化中心总数、配色与图例
  修改人：        郭旭东
  修改时间：      2026-08-12
  修改内容：      改为接收扁平 PieVo 列表，对接真实 pie 接口
  修改人：        郭旭东
  修改时间：      2026-08-12
  修改内容：      增加日期范围选择，父组件按区间请求 pie
  修改人：        郭旭东
  修改时间：      2026-08-18
  修改内容：      第三方连接器改为同色系中蓝，与 SAAS/硬件区分
  修改人：        郭旭东
  修改时间：      2026-09-01
  修改内容：      类型占比改为高对比多色，避免各项颜色相近
  修改人：        郭旭东
  修改时间：      2026-09-04
  修改内容：      数值为 0 时不画扇区/标注；自定义图例保留类型名、隐藏色块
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
        <div class="chart-title">连接器类型占比</div>
        <AnalysisDateRangePicker @change="handleRangeChange" />
      </div>
    </template>
    <div class="donut-wrap">
      <ChartEmpty v-if="!hasData" />
      <template v-else>
        <div class="chart-legend">
          <div v-for="item in legendItems" :key="item.name" class="chart-legend__item">
            <span v-if="item.showIcon" class="chart-legend__icon" :style="{ background: item.color }" />
            <span class="chart-legend__name">{{ item.name }}</span>
          </div>
        </div>
        <div ref="chartRef" class="chart-body"></div>
      </template>
    </div>
  </el-card>
</template>

<script lang="ts" setup name="TypeProportionDonutChart">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import * as echarts from 'echarts';
import type { ChartNameValueVO } from '@/api/dataAnalysis/connectorAccess/types';
import ChartEmpty from '@/components/ChartEmpty/index.vue';
import { DATA_ANALYSIS_DONUT_COLORS } from '@/utils/dataAnalysisChartColors';
import AnalysisDateRangePicker, {
  type AnalysisDateRangeValue
} from '@/views/dataAnalysis/participant/components/analysisDateRangePicker.vue';

/** 类型占比数据（由父组件按 startDate/endDate 请求后传入） */
const props = withDefaults(defineProps<{ data?: ChartNameValueVO[] }>(), {
  data: () => []
});

const emit = defineEmits<{
  (e: 'range-change', value: AnalysisDateRangeValue): void;
}>();

const chartRef = ref<HTMLDivElement | null>(null);
let chartInstance: echarts.ECharts | null = null;
let resizeObserver: ResizeObserver | null = null;

/** 按类型名固定配色（设计稿色板）：主蓝 / 薄荷绿 / 浅紫 */
const COLOR_BY_NAME: Record<string, string> = {
  SAAS连接器: '#177FFF',
  硬件连接器: '#71DD8C',
  第三方连接器: '#B899EB'
};
const FALLBACK_COLORS = [...DATA_ANALYSIS_DONUT_COLORS];

const resolveItemColor = (name: string, index: number) =>
  COLOR_BY_NAME[name] || FALLBACK_COLORS[index % FALLBACK_COLORS.length];

/** 全量类型（图例标题用，含 0） */
const allData = computed(() => props.data || []);

/** 仅 value > 0 进入环形扇区与标注线 */
const pieData = computed(() => allData.value.filter((item) => Number(item.value) > 0));

/** 自定义图例：0 值只展示名称，不展示色块 */
const legendItems = computed(() =>
  allData.value.map((item, index) => {
    const name = String(item.name || '-');
    const value = Number(item.value) || 0;
    return {
      name,
      value,
      showIcon: value > 0,
      color: resolveItemColor(name, index)
    };
  })
);

const totalCount = computed(() =>
  allData.value.reduce((sum, item) => sum + (Number(item.value) || 0), 0)
);

/** 是否有可绘制扇区（无有效数据时隐藏灰色空心圈） */
const hasData = computed(() => pieData.value.length > 0);

const resizeChart = () => chartInstance?.resize();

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

  const list = pieData.value;
  const total = totalCount.value;

  chartInstance.setOption(
    {
      tooltip: {
        trigger: 'item',
        formatter: (params: any) => {
          const pct = total > 0 ? ((params.value / total) * 100).toFixed(1) : '0.0';
          return `${params.marker}${params.name}<br/>数量：${params.value}<br/>占比：${pct}%`;
        }
      },
      // 使用页面自定义图例，避免 ECharts 对无 series 项不渲染
      legend: { show: false },
      series: [
        {
          type: 'pie',
          radius: ['42%', '68%'],
          center: ['50%', '56%'],
          label: {
            show: true,
            formatter: (params: any) => `${params.name}：\n${params.value}`,
            color: '#262626',
            fontSize: 12,
            lineHeight: 18
          },
          labelLine: {
            length: 16,
            length2: 20,
            lineStyle: { color: '#DDDBDB' }
          },
          data: list.map((item, index) => ({
            name: item.name,
            value: item.value,
            itemStyle: { color: resolveItemColor(String(item.name || ''), index) }
          }))
        }
      ],
      graphic: [
        {
          type: 'group',
          left: 'center',
          top: '50%',
          bounding: 'raw',
          children: [
            {
              type: 'text',
              style: {
                text: String(total || '0'),
                fill: '#000',
                fontSize: 36,
                fontWeight: 700,
                textAlign: 'center',
                textVerticalAlign: 'middle'
              },
              left: 'center',
              top: -22
            },
            {
              type: 'text',
              style: {
                text: '总数',
                fill: '#404040',
                fontSize: 14,
                textAlign: 'center',
                textVerticalAlign: 'middle'
              },
              left: 'center',
              top: 18
            }
          ]
        }
      ]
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
  flex-shrink: 0;
  color: #000;
  font-size: 16px;
  font-weight: 400;
  line-height: 24px;
}

.donut-wrap {
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;

  :deep(.chart-empty) {
    flex: 1;
  }
}

.chart-legend {
  position: absolute;
  top: 0;
  right: 0;
  z-index: 2;
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 16px;
  max-width: 100%;
  pointer-events: none;
}

.chart-legend__item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #000;
  font-size: 14px;
  line-height: 20px;
  white-space: nowrap;
}

.chart-legend__icon {
  display: inline-block;
  width: 19px;
  height: 10px;
  flex-shrink: 0;
  border-radius: 1px;
}

.chart-legend__name {
  color: #000;
}

.chart-body {
  flex: 1;
  width: 100%;
  min-height: 0;
}
</style>
