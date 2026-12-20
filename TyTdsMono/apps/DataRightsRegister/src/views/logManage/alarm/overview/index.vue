<!--
  标题：         logManage/alarm/overview/index.vue
  功能：         告警总览
  说明：         基础支撑平台-日志管理-日志告警-告警总览
  当前版本：     1.6
  创建信息：     Created by  郭旭东 on 2026-08-03
  修改记录：
  修改人：        杨一良
    -  2026-08-03：搭建页面
    -  2026-08-11：样式与日志可视化分析页对齐
    -  2026-08-11：替换告警总览切片图标并右置对齐原型
    -  2026-08-14：联调 /alert/record/statistics/*
    -  2026-08-14：快捷时间改为近1月/近3月/近1年
    -  2026-08-15：兼容 alertLevel 为「P0紧急」等完整文案时的级别计数
    -  2026-08-18：监控指标改用字典 metric_code
    -  2026-09-01：环形图无数据时不画灰环，保留卡片外框
    -  2026-09-10：图表无坐标数据时居中「暂无数据」；全为 0 但 x 轴有返回仍正常展示
    -  2026-09-11：无数据改用 emptyEcharts 占位图，对齐连接器使用分析空态
    -  2026-09-11：数据全为 0 时也展示空状态占位图
    -  2026-09-17：顶部筛选改为圆角白底卡片，与图表区左右对齐
  修改人：        沈鑫
    -  2026-12-08：从基础支撑平台复制日志管理模块至数据交易平台；接口网关前缀适配为 /data-trade，并按目标平台规范格式化及补充 lint 兼容注释（功能逻辑保持一致）；从数据交易平台复刻至产权登记系统（接口前缀沿用 /data-trade）
-->
<template>
  <div ref="statPageRef" class="stat-page">
    <div class="stat-page__filter-row">
      <div class="stat-page__quick-range">
        <button
          v-for="item in quickRangeOptions"
          :key="item.value"
          type="button"
          class="stat-page__quick-btn"
          :class="{ 'is-active': activeQuickRange === item.value }"
          @click="handleQuickRange(item.value)"
        >
          {{ item.label }}
        </button>
      </div>
      <span class="stat-page__date-label">时间范围</span>
      <el-date-picker
        v-model="queryParams.dateRange"
        class="stat-date-range"
        type="daterange"
        format="YYYY/MM/DD"
        value-format="YYYY-MM-DD"
        start-placeholder="开始时间"
        end-placeholder="结束时间"
        range-separator="-"
        clearable
        @change="handleDateChange"
      />
    </div>

    <div class="stat-page__summary">
      <div class="stat-page__cards">
        <div v-for="item in summaryCards" :key="item.key" class="stat-card">
          <div class="stat-card-body">
            <div class="stat-card__main">
              <div class="stat-card__info">
                <div class="stat-card__title">{{ item.label }}</div>
                <div class="stat-card__value" :class="item.valueClass">{{ overviewData[item.key] }}</div>
              </div>
              <div class="stat-card__icon-wrap">
                <img :src="item.icon" class="stat-card__icon" :alt="item.label" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="stat-page__charts stat-page__charts--double">
      <div class="chart-panel">
        <div class="chart-panel__header">
          <span class="chart-panel__title">告警数量趋势分析</span>
        </div>
        <div v-loading="loading" class="chart-panel__body">
          <div v-show="hasTrendChartData" ref="trendChartRef" class="chart-panel__chart"></div>
          <div v-show="!hasTrendChartData" class="chart-empty">
            <img class="chart-empty__image" :src="emptyEchartsImg" alt="暂无数据" />
            <span class="chart-empty__text">暂无数据</span>
          </div>
        </div>
      </div>
      <div class="chart-panel">
        <div class="chart-panel__header">
          <span class="chart-panel__title">告警来源分布分析</span>
        </div>
        <div v-loading="loading" class="chart-panel__body">
          <div v-show="hasSourceChartData" ref="sourceChartRef" class="chart-panel__chart"></div>
          <div v-show="!hasSourceChartData" class="chart-empty">
            <img class="chart-empty__image" :src="emptyEchartsImg" alt="暂无数据" />
            <span class="chart-empty__text">暂无数据</span>
          </div>
        </div>
      </div>
    </div>

    <div class="stat-page__charts stat-page__charts--double">
      <div class="chart-panel">
        <div class="chart-panel__header">
          <span class="chart-panel__title">各监控指标告警数量分析</span>
        </div>
        <div v-loading="loading" class="chart-panel__body">
          <div v-show="hasMetricChartData" ref="metricChartRef" class="chart-panel__chart"></div>
          <div v-show="!hasMetricChartData" class="chart-empty">
            <img class="chart-empty__image" :src="emptyEchartsImg" alt="暂无数据" />
            <span class="chart-empty__text">暂无数据</span>
          </div>
        </div>
      </div>
      <div class="chart-panel">
        <div class="chart-panel__header">
          <span class="chart-panel__title">各级别告警占比分布</span>
        </div>
        <div v-loading="loading" class="chart-panel__body">
          <div v-show="hasLevelChartData" ref="levelChartRef" class="chart-panel__chart"></div>
          <div v-show="!hasLevelChartData" class="chart-empty">
            <img class="chart-empty__image" :src="emptyEchartsImg" alt="暂无数据" />
            <span class="chart-empty__text">暂无数据</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup name="AlarmOverview">
import { computed, reactive, ref, onMounted, onBeforeUnmount, nextTick, watch, getCurrentInstance, toRefs } from 'vue';
import { useDebounceFn } from '@vueuse/core';
import { useAppStore } from '@/store/modules/app';
import * as echarts from 'echarts';
import iconTotal from '@/assets/images/alarmOverview/alarmOverviewTotal.png';
import iconP0 from '@/assets/images/alarmOverview/alarmOverviewP0.png';
import iconP1 from '@/assets/images/alarmOverview/alarmOverviewP1.png';
import iconP2 from '@/assets/images/alarmOverview/alarmOverviewP2.png';
import emptyEchartsImg from '@/assets/images/emptyEcharts.png';
import {
  getAlarmOverview,
  getAlarmTrend,
  getAlarmSourceStat,
  getAlarmMetricStat,
  getAlarmLevelStat,
  type AlarmOverviewQuery,
  type AlarmOverviewVo,
  type AlarmTrendPointVo,
  type AlarmSourceStatVo,
  type AlarmMetricStatVo,
  type AlarmLevelStatVo
} from '@/api/logManage/alarm/overview';
import { METRIC_CODE_DICT_TYPE, getMetricLabel as resolveMetricLabel } from '../rule/constants';
import { ALERT_LEVEL_DICT_TYPE, SERVICE_CODE_DICT_TYPE } from '../record/constants';

type QuickRangeValue = 'month' | 'quarter' | 'year';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { alert_level, service_code, metric_code } = toRefs<any>(proxy?.useDict(ALERT_LEVEL_DICT_TYPE, SERVICE_CODE_DICT_TYPE, METRIC_CODE_DICT_TYPE));

const formatDateStr = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/** 结束日次日 00:00:00（接口 endTime 不包含） */
const getExclusiveEndTime = (endDate: string) => {
  const date = new Date(endDate.replace(/-/g, '/'));
  date.setDate(date.getDate() + 1);
  return `${formatDateStr(date)} 00:00:00`;
};

const getRangeByQuick = (range: QuickRangeValue) => {
  const end = new Date();
  const start = new Date();
  if (range === 'month') {
    start.setMonth(end.getMonth() - 1);
  } else if (range === 'quarter') {
    start.setMonth(end.getMonth() - 3);
  } else {
    start.setFullYear(end.getFullYear() - 1);
  }
  return [formatDateStr(start), formatDateStr(end)];
};

const buildAnalysisQuery = (dateRange?: string[] | null): AlarmOverviewQuery => {
  if (!dateRange || dateRange.length !== 2 || !dateRange[0] || !dateRange[1]) {
    return { beginTime: '', endTime: '' };
  }
  return {
    beginTime: `${dateRange[0]} 00:00:00`,
    endTime: getExclusiveEndTime(dateRange[1])
  };
};

/** 兼容接口返回 P0 / P0紧急 等不同 alertLevel 文案 */
const getLevelCount = (levels: AlarmLevelStatVo[] | undefined, code: string) => {
  const normalized = code.toUpperCase();
  const hit = (levels || []).find((item) => {
    const level = String(item.alertLevel || '')
      .trim()
      .toUpperCase();
    return level === normalized || level.startsWith(normalized);
  });
  return Number(hit?.count) || 0;
};

/** 兼容 level 接口返回数组或 { levels: [] } */
const normalizeLevelList = (raw: unknown): AlarmLevelStatVo[] => {
  if (Array.isArray(raw)) return raw as AlarmLevelStatVo[];
  if (raw && typeof raw === 'object' && Array.isArray((raw as AlarmOverviewVo).levels)) {
    return (raw as AlarmOverviewVo).levels || [];
  }
  return [];
};

const getMetricLabel = (code?: string) => resolveMetricLabel(code, metric_code.value || []);

const getServiceLabel = (code?: string) => {
  if (!code) return '无';
  const hit = (service_code.value || []).find((item: any) => String(item.value) === String(code));
  return hit?.label || code;
};

const getAlertLevelLabel = (code?: string) => {
  if (!code) return '无';
  const hit = (alert_level.value || []).find(
    (item: any) => String(item.value).toUpperCase() === String(code).toUpperCase() || String(item.label) === String(code)
  );
  return hit?.label || code;
};

const quickRangeOptions: Array<{ label: string; value: QuickRangeValue }> = [
  { label: '近1月', value: 'month' },
  { label: '近3月', value: 'quarter' },
  { label: '近1年', value: 'year' }
];

const summaryCards = [
  { key: 'totalCount', label: '告警总数', icon: iconTotal, valueClass: '' },
  { key: 'p0Count', label: 'P0紧急', icon: iconP0, valueClass: 'is-p0' },
  { key: 'p1Count', label: 'P1重要', icon: iconP1, valueClass: 'is-p1' },
  { key: 'p2Count', label: 'P2一般', icon: iconP2, valueClass: 'is-p2' }
] as const;

const activeQuickRange = ref<QuickRangeValue | ''>('quarter');
const initDateRange = getRangeByQuick('quarter');
const queryParams = reactive({
  dateRange: initDateRange as string[],
  params: buildAnalysisQuery(initDateRange)
});

const appStore = useAppStore();
const statPageRef = ref<HTMLElement>();
const loading = ref(false);

const overviewData = reactive<Record<string, number>>({
  totalCount: 0,
  p0Count: 0,
  p1Count: 0,
  p2Count: 0
});

const trendData = ref<{ dates: string[]; values: number[] }>({ dates: [], values: [] });
const sourceData = ref<Array<{ name: string; value: number }>>([]);
const metricData = ref<Array<{ name: string; value: number }>>([]);
const levelData = ref<Array<{ name: string; value: number }>>([]);

const trendChartRef = ref<HTMLElement>();
const sourceChartRef = ref<HTMLElement>();
const metricChartRef = ref<HTMLElement>();
const levelChartRef = ref<HTMLElement>();
let trendChart: echarts.ECharts | null = null;
let sourceChart: echarts.ECharts | null = null;
let metricChart: echarts.ECharts | null = null;
let levelChart: echarts.ECharts | null = null;

const levelColors = ['#A0BCE8', '#FFE999', '#95A4FC', '#7DBBFF', '#B899EB', '#71DD8C', '#177FFF', '#FF8585'];

/** 折线/柱状/环形：需存在大于 0 的数值才画图；全为 0 或无数据时展示空状态图 */
const hasPositiveValues = (values: Array<number | string | undefined | null>) => values.some((item) => Number(item) > 0);

/** 各图表是否有可绘制数据（无数据或全 0 时由模板展示 emptyEcharts 占位） */
const hasTrendChartData = computed(() => hasPositiveValues(trendData.value.values));
const hasSourceChartData = computed(() => hasPositiveValues(sourceData.value.map((item) => item.value)));
const hasMetricChartData = computed(() => hasPositiveValues(metricData.value.map((item) => item.value)));
const hasLevelChartData = computed(() => hasPositiveValues(levelData.value.map((item) => item.value)));

const clearAllCharts = () => {
  trendChart?.clear();
  sourceChart?.clear();
  metricChart?.clear();
  levelChart?.clear();
};

const mapOverview = (data?: AlarmOverviewVo) => {
  overviewData.totalCount = Number(data?.totalCount) || 0;
  overviewData.p0Count = getLevelCount(data?.levels, 'P0');
  overviewData.p1Count = getLevelCount(data?.levels, 'P1');
  overviewData.p2Count = getLevelCount(data?.levels, 'P2');
};

const mapTrend = (list: AlarmTrendPointVo[] = []) => ({
  dates: list.map((item) => {
    const date = item.month || '';
    return date.length >= 10 ? date.slice(5, 10) : date;
  }),
  values: list.map((item) => Number(item.count) || 0)
});

const buildPieLegend = (data: Array<{ name: string; value: number }>) => {
  const total = data.reduce((sum, item) => sum + item.value, 0) || 1;
  const formatLabel = (name: string) => {
    const item = data.find((entry) => entry.name === name);
    if (!item) return name;
    // 与 tooltip {d}% 一致，保留 2 位小数，避免四舍五入成整数百分比
    const percent = ((item.value * 100) / total).toFixed(2);
    return `${name}  ${percent}%`;
  };

  return {
    orient: 'vertical' as const,
    top: 'middle',
    right: 16,
    itemWidth: 10,
    itemHeight: 10,
    itemGap: 14,
    icon: 'circle',
    formatter: (name: string) => formatLabel(name),
    textStyle: { color: '#595959', fontSize: 12 }
  };
};

const renderBarChart = (
  chart: echarts.ECharts | null,
  el: HTMLElement | undefined,
  data: Array<{ name: string; value: number }>,
  options?: { barColor?: string }
) => {
  if (!hasPositiveValues(data.map((item) => item.value))) {
    chart?.clear();
    return chart;
  }
  if (!el) return null;
  const instance = chart || echarts.init(el);
  const barColor = options?.barColor || '#177fff';

  instance.setOption(
    {
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      grid: { left: 40, right: 16, top: 36, bottom: 48 },
      xAxis: {
        type: 'category',
        data: data.map((item) => item.name),
        axisLabel: {
          color: '#909399',
          fontSize: 11,
          interval: 0,
          rotate: 0
        },
        axisLine: { lineStyle: { color: '#e4e7ed' } },
        axisTick: { show: false }
      },
      yAxis: {
        type: 'value',
        minInterval: 1,
        axisLabel: { color: '#909399', fontSize: 11 },
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { lineStyle: { color: '#f0f2f5' } }
      },
      series: [
        {
          type: 'bar',
          barWidth: 28,
          label: { show: true, position: 'top', color: '#8c8c8c', fontSize: 11 },
          data: data.map((item) => item.value),
          itemStyle: {
            borderRadius: [4, 4, 0, 0],
            color: barColor
          }
        }
      ]
    },
    true
  );
  instance.resize();
  return instance;
};

const renderTrendChart = () => {
  if (!hasTrendChartData.value) {
    trendChart?.clear();
    return;
  }
  if (!trendChartRef.value) return;
  if (!trendChart) trendChart = echarts.init(trendChartRef.value);

  trendChart.setOption(
    {
      color: ['#177fff'],
      tooltip: { trigger: 'axis' },
      grid: { left: 40, right: 20, top: 36, bottom: 28 },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: trendData.value.dates,
        axisLabel: { color: '#909399', fontSize: 11 },
        axisLine: { lineStyle: { color: '#e4e7ed' } },
        axisTick: { show: false }
      },
      yAxis: {
        type: 'value',
        minInterval: 1,
        axisLabel: { color: '#909399', fontSize: 11 },
        splitLine: { lineStyle: { color: '#f0f2f5' } }
      },
      series: [
        {
          type: 'line',
          smooth: true,
          symbol: 'circle',
          symbolSize: 6,
          lineStyle: { width: 2 },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(23, 127, 255, 0.28)' },
              { offset: 1, color: 'rgba(23, 127, 255, 0.02)' }
            ])
          },
          data: trendData.value.values
        }
      ]
    },
    true
  );
  trendChart.resize();
};

const renderSourceChart = () => {
  sourceChart = renderBarChart(sourceChart, sourceChartRef.value, sourceData.value);
};

const renderMetricChart = () => {
  metricChart = renderBarChart(metricChart, metricChartRef.value, metricData.value, { barColor: '#69b1ff' });
};

const renderLevelChart = () => {
  if (!hasLevelChartData.value) {
    levelChart?.clear();
    return;
  }
  if (!levelChartRef.value) return;
  if (!levelChart) levelChart = echarts.init(levelChartRef.value);

  levelChart.setOption(
    {
      richInheritPlainLabel: false,
      color: levelColors,
      tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
      legend: buildPieLegend(levelData.value),
      series: [
        {
          type: 'pie',
          radius: ['42%', '68%'],
          center: ['38%', '52%'],
          label: { show: false },
          labelLine: { show: false },
          data: levelData.value
        }
      ]
    },
    { notMerge: true, replaceMerge: ['legend'] }
  );
  levelChart.resize();
};

const renderCharts = async () => {
  await nextTick();
  renderTrendChart();
  renderSourceChart();
  renderMetricChart();
  renderLevelChart();
};

const resetOverview = () => {
  Object.assign(overviewData, { totalCount: 0, p0Count: 0, p1Count: 0, p2Count: 0 });
  trendData.value = { dates: [], values: [] };
  sourceData.value = [];
  metricData.value = [];
  levelData.value = [];
  clearAllCharts();
};

const unwrapData = <T,>(res: unknown): T | undefined => {
  const raw = res as { data?: T } & T;
  return (raw?.data ?? raw) as T | undefined;
};

const loadOverviewData = async () => {
  loading.value = true;
  resetOverview();
  try {
    const query = queryParams.params;
    if (!query.beginTime || !query.endTime) {
      await renderCharts();
      return;
    }

    const [overviewResult, trendResult, sourceResult, metricResult, levelResult] = await Promise.allSettled([
      getAlarmOverview(query),
      getAlarmTrend(query),
      getAlarmSourceStat(query),
      getAlarmMetricStat(query),
      getAlarmLevelStat(query)
    ]);

    if (overviewResult.status === 'fulfilled') {
      mapOverview(unwrapData<AlarmOverviewVo>(overviewResult.value));
    }

    if (trendResult.status === 'fulfilled') {
      trendData.value = mapTrend(unwrapData<AlarmTrendPointVo[]>(trendResult.value) || []);
    }

    if (sourceResult.status === 'fulfilled') {
      sourceData.value = (unwrapData<AlarmSourceStatVo[]>(sourceResult.value) || []).map((item) => ({
        name: getServiceLabel(item.serviceCode),
        value: Number(item.count) || 0
      }));
    }

    if (metricResult.status === 'fulfilled') {
      metricData.value = (unwrapData<AlarmMetricStatVo[]>(metricResult.value) || []).map((item) => ({
        name: getMetricLabel(item.metricCode),
        value: Number(item.count) || 0
      }));
    }

    if (levelResult.status === 'fulfilled') {
      const levelList = normalizeLevelList(unwrapData(levelResult.value));
      levelData.value = levelList.map((item) => ({
        name: getAlertLevelLabel(item.alertLevel),
        value: Number(item.count) || 0
      }));
      // summary 未返回 levels 时，用 level 接口回填卡片计数
      if (!overviewData.p0Count && !overviewData.p1Count && !overviewData.p2Count && levelList.length) {
        overviewData.p0Count = getLevelCount(levelList, 'P0');
        overviewData.p1Count = getLevelCount(levelList, 'P1');
        overviewData.p2Count = getLevelCount(levelList, 'P2');
      }
    }

    await renderCharts();
  } finally {
    loading.value = false;
  }
};

const handleQuickRange = (range: QuickRangeValue) => {
  activeQuickRange.value = range;
  const dateRange = getRangeByQuick(range);
  queryParams.dateRange = dateRange;
  Object.assign(queryParams.params, buildAnalysisQuery(dateRange));
  loadOverviewData();
};

const handleDateChange = (value: string[] | null) => {
  activeQuickRange.value = '';
  Object.assign(queryParams.params, buildAnalysisQuery(value));
  loadOverviewData();
};

const refreshCharts = () => {
  renderTrendChart();
  renderSourceChart();
  renderMetricChart();
  renderLevelChart();
  trendChart?.resize();
  sourceChart?.resize();
  metricChart?.resize();
  levelChart?.resize();
};

const handleResize = useDebounceFn(() => {
  refreshCharts();
}, 150);

let resizeObserver: ResizeObserver | null = null;

onMounted(() => {
  loadOverviewData();
  window.addEventListener('resize', handleResize);
  resizeObserver = new ResizeObserver(() => {
    handleResize();
  });
  if (statPageRef.value) {
    resizeObserver.observe(statPageRef.value);
  }
});

watch(
  () => appStore.sidebar.opened,
  () => {
    setTimeout(handleResize, 320);
  }
);

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize);
  resizeObserver?.disconnect();
  resizeObserver = null;
  trendChart?.dispose();
  sourceChart?.dispose();
  metricChart?.dispose();
  levelChart?.dispose();
  trendChart = null;
  sourceChart = null;
  metricChart = null;
  levelChart = null;
});
</script>

<style lang="scss" scoped src="./index.scss"></style>
