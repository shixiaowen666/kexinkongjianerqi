<!--
  标题：         logManage/visualAnalysis/index.vue
  功能：         日志可视化分析
  说明：         基础支撑平台-日志管理-日志可视化分析
  当前版本：     1.6
  创建信息：     Created by  郭旭东 on 2026-08-03
  修改记录：
  修改人：        杨一良
    -  2026-08-03：搭建页面
    -  2026-08-11：按原型调整标题/筛选/指标卡与图表样式
    -  2026-08-11：替换指标卡切片图标
    -  2026-08-14：联调 /operLog/*logStatistics
    -  2026-08-14：指标卡仅展示接口实际返回字段
    -  2026-08-15：统计接口不再传 dateType，仅传 startTime/endTime
    -  2026-09-01：环形图无数据时不画灰环，保留卡片外框
    -  2026-09-07：协议占比图例百分比与 tooltip 对齐（保留 1 位小数）
    -  2026-09-10：图表无坐标数据时居中「暂无数据」
    -  2026-09-10：快捷时间改为近1月/近3月/近1年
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
              <div class="stat-card__icon-wrap">
                <img :src="item.icon" class="stat-card__icon" :alt="item.label" />
              </div>
              <div class="stat-card__info">
                <div class="stat-card__title">{{ item.label }}</div>
                <div class="stat-card__value">{{ overviewData[item.key] }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="stat-page__charts stat-page__charts--double">
      <div class="chart-panel">
        <div class="chart-panel__header">
          <span class="chart-panel__title">日志数量趋势分析</span>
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
          <span class="chart-panel__title">各采集源日志数量对比</span>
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
          <span class="chart-panel__title">各协议类型日志占比分布</span>
        </div>
        <div v-loading="loading" class="chart-panel__body">
          <div v-show="hasProtocolChartData" ref="protocolChartRef" class="chart-panel__chart"></div>
          <div v-show="!hasProtocolChartData" class="chart-empty">
            <img class="chart-empty__image" :src="emptyEchartsImg" alt="暂无数据" />
            <span class="chart-empty__text">暂无数据</span>
          </div>
        </div>
      </div>
      <div class="chart-panel">
        <div class="chart-panel__header">
          <span class="chart-panel__title">各日志类型数量对比分析</span>
        </div>
        <div v-loading="loading" class="chart-panel__body">
          <div v-show="hasTypeChartData" ref="typeChartRef" class="chart-panel__chart"></div>
          <div v-show="!hasTypeChartData" class="chart-empty">
            <img class="chart-empty__image" :src="emptyEchartsImg" alt="暂无数据" />
            <span class="chart-empty__text">暂无数据</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup name="LogVisualAnalysis">
import { computed, reactive, ref, onMounted, onBeforeUnmount, nextTick, watch } from 'vue';
import { useDebounceFn } from '@vueuse/core';
import { useAppStore } from '@/store/modules/app';
import * as echarts from 'echarts';
import iconTotal from '@/assets/images/logVisual/logVisualTotal.png';
import iconSystem from '@/assets/images/logVisual/logVisualSystem.png';
import iconAccess from '@/assets/images/logVisual/logVisualAccess.png';
import iconSecurity from '@/assets/images/logVisual/logVisualSecurity.png';
import iconOperation from '@/assets/images/logVisual/logVisualOperation.png';
import iconAudit from '@/assets/images/logVisual/logVisualAudit.png';
import emptyEchartsImg from '@/assets/images/emptyEcharts.png';
import {
  getLogStatistics,
  getLogTendencyStatistics,
  getLogSourceStatistics,
  getLogAgreementStatistics,
  type LogVisualAnalysisQuery,
  type LogStatisticsVo,
  type LogTendencyStatisticsVo,
  type LogSourceStatisticsVo,
  type LogAgreementStatisticsVo
} from '@/api/logManage/visualAnalysis';

type QuickRangeValue = 'month' | 'quarter' | 'year';

const SOURCE_LABEL_MAP: Record<keyof LogSourceStatisticsVo, string> = {
  basicSupport: '基础支撑平台',
  dataTransaction: '数据交易平台',
  productDelivery: '数据产品交付平台'
};

const AGREEMENT_LABEL_MAP: Record<keyof LogAgreementStatisticsVo, string> = {
  api: 'API',
  monitoring: '文件监听'
};

const formatDateStr = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/** 按快捷范围计算日期区间（近1月/近3月/近1年） */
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

/** 日期范围转为接口查询参数（仅 startTime/endTime，不再传 dateType） */
const buildAnalysisQuery = (dateRange?: string[] | null): LogVisualAnalysisQuery => {
  const query: LogVisualAnalysisQuery = {};
  if (dateRange?.length === 2 && dateRange[0] && dateRange[1]) {
    query.startTime = `${dateRange[0]} 00:00:00`;
    query.endTime = `${dateRange[1]} 23:59:59`;
  }
  return query;
};

/** 解析可能为 JSON 字符串 / 逗号分隔 / 数组的轴数据 */
const parseAxisData = (raw?: string | string[] | number[] | null): Array<string | number> => {
  if (raw == null || raw === '') return [];
  if (Array.isArray(raw)) return raw;
  const text = String(raw).trim();
  if (!text) return [];
  try {
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // ignore
  }
  return text
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
};

const unwrapData = <T,>(res: unknown): T | undefined => {
  const raw = res as { data?: T } & T;
  return (raw?.data ?? raw) as T | undefined;
};

const quickRangeOptions: Array<{ label: string; value: QuickRangeValue }> = [
  { label: '近1月', value: 'month' },
  { label: '近3月', value: 'quarter' },
  { label: '近1年', value: 'year' }
];

/** 指标卡元数据：apiKey 为接口字段，key 为页面取值字段 */
const SUMMARY_CARD_META = [
  { apiKey: 'total', key: 'totalCount', label: '日志总量', icon: iconTotal },
  { apiKey: 'system', key: 'system', label: '系统日志', icon: iconSystem },
  { apiKey: 'visit', key: 'access', label: '访问日志', icon: iconAccess },
  { apiKey: 'security', key: 'security', label: '安全日志', icon: iconSecurity },
  { apiKey: 'operation', key: 'operation', label: '操作日志', icon: iconOperation },
  { apiKey: 'audit', key: 'audit', label: '审计日志', icon: iconAudit }
] as const;

/** 类型对比柱状图元数据（不含总量） */
const TYPE_CHART_META = [
  { apiKey: 'system', name: '系统日志' },
  { apiKey: 'visit', name: '访问日志' },
  { apiKey: 'operation', name: '操作日志' },
  { apiKey: 'security', name: '安全日志' },
  { apiKey: 'audit', name: '审计日志' }
] as const;

const hasOwnField = (data: object | undefined, key: string) => !!data && Object.prototype.hasOwnProperty.call(data, key);

const activeQuickRange = ref<QuickRangeValue | ''>('quarter');
const initDateRange = getRangeByQuick('quarter');
const queryParams = reactive({
  dateRange: initDateRange as string[],
  params: buildAnalysisQuery(initDateRange)
});

const appStore = useAppStore();
const statPageRef = ref<HTMLElement>();
const loading = ref(false);

/** 接口实际返回的统计字段（用于控制卡片显隐） */
const overviewRaw = ref<LogStatisticsVo | undefined>();
const overviewData = reactive<Record<string, number>>({});

/** 仅展示接口返回了对应字段的指标卡 */
const summaryCards = computed(() =>
  SUMMARY_CARD_META.filter((item) => hasOwnField(overviewRaw.value, item.apiKey)).map((item) => ({
    key: item.key,
    label: item.label,
    icon: item.icon
  }))
);

const trendData = ref<{ dates: string[]; values: number[] }>({ dates: [], values: [] });
const sourceData = ref<Array<{ name: string; value: number }>>([]);
const protocolData = ref<Array<{ name: string; value: number }>>([]);
const typeData = ref<Array<{ name: string; value: number }>>([]);

const trendChartRef = ref<HTMLElement>();
const sourceChartRef = ref<HTMLElement>();
const protocolChartRef = ref<HTMLElement>();
const typeChartRef = ref<HTMLElement>();
let trendChart: echarts.ECharts | null = null;
let sourceChart: echarts.ECharts | null = null;
let protocolChart: echarts.ECharts | null = null;
let typeChart: echarts.ECharts | null = null;

const protocolColors = ['#A0BCE8', '#FFE999', '#95A4FC', '#7DBBFF', '#B899EB', '#71DD8C', '#177FFF', '#FF8585'];

/** 折线/柱状/环形：需存在大于 0 的数值才画图；全为 0 或无数据时展示空状态图 */
const hasPositiveValues = (values: Array<number | string | undefined | null>) => values.some((item) => Number(item) > 0);

/** 各图表是否有可绘制数据（无数据或全 0 时由模板展示 emptyEcharts 占位） */
const hasTrendChartData = computed(() => hasPositiveValues(trendData.value.values));
const hasSourceChartData = computed(() => hasPositiveValues(sourceData.value.map((item) => item.value)));
const hasProtocolChartData = computed(() => hasPositiveValues(protocolData.value.map((item) => item.value)));
const hasTypeChartData = computed(() => hasPositiveValues(typeData.value.map((item) => item.value)));

const clearAllCharts = () => {
  trendChart?.clear();
  sourceChart?.clear();
  protocolChart?.clear();
  typeChart?.clear();
};

const mapOverview = (data?: LogStatisticsVo) => {
  overviewRaw.value = data;
  Object.keys(overviewData).forEach((key) => {
    delete overviewData[key];
  });
  if (!data) return;
  SUMMARY_CARD_META.forEach((item) => {
    if (!hasOwnField(data, item.apiKey)) return;
    overviewData[item.key] = Number((data as Record<string, unknown>)[item.apiKey]) || 0;
  });
};

const mapTrend = (data?: LogTendencyStatisticsVo) => {
  const dates = parseAxisData(data?.xData ?? data?.xAxis).map((item) => {
    const text = String(item);
    return text.length >= 10 ? text.slice(5, 10) : text;
  });
  const values = parseAxisData(data?.yData ?? data?.yAxis).map((item) => Number(item) || 0);
  return { dates, values };
};

const mapSource = (data?: LogSourceStatisticsVo) =>
  (Object.keys(SOURCE_LABEL_MAP) as Array<keyof LogSourceStatisticsVo>)
    .filter((key) => hasOwnField(data, key))
    .map((key) => ({
      name: SOURCE_LABEL_MAP[key],
      value: Number(data?.[key]) || 0
    }));

const mapProtocol = (data?: LogAgreementStatisticsVo) =>
  (Object.keys(AGREEMENT_LABEL_MAP) as Array<keyof LogAgreementStatisticsVo>)
    .filter((key) => hasOwnField(data, key))
    .map((key) => ({
      name: AGREEMENT_LABEL_MAP[key],
      value: Number(data?.[key]) || 0
    }));

const mapTypeList = (data?: LogStatisticsVo) =>
  TYPE_CHART_META.filter((item) => hasOwnField(data, item.apiKey)).map((item) => ({
    name: item.name,
    value: Number((data as Record<string, unknown> | undefined)?.[item.apiKey]) || 0
  }));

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
  if (!hasSourceChartData.value) {
    sourceChart?.clear();
    return;
  }
  if (!sourceChartRef.value) return;
  if (!sourceChart) sourceChart = echarts.init(sourceChartRef.value);

  sourceChart.setOption(
    {
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      grid: { left: 40, right: 16, top: 36, bottom: 48 },
      xAxis: {
        type: 'category',
        data: sourceData.value.map((item) => item.name),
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
          data: sourceData.value.map((item) => item.value),
          itemStyle: {
            borderRadius: [4, 4, 0, 0],
            color: '#177fff'
          }
        }
      ]
    },
    true
  );
  sourceChart.resize();
};

const renderProtocolChart = () => {
  if (!hasProtocolChartData.value) {
    protocolChart?.clear();
    return;
  }
  if (!protocolChartRef.value) return;
  if (!protocolChart) protocolChart = echarts.init(protocolChartRef.value);

  protocolChart.setOption(
    {
      richInheritPlainLabel: false,
      color: protocolColors,
      tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
      legend: buildPieLegend(protocolData.value),
      series: [
        {
          type: 'pie',
          radius: ['42%', '68%'],
          center: ['38%', '52%'],
          label: { show: false },
          labelLine: { show: false },
          data: protocolData.value
        }
      ]
    },
    { notMerge: true, replaceMerge: ['legend'] }
  );
  protocolChart.resize();
};

const renderTypeChart = () => {
  if (!hasTypeChartData.value) {
    typeChart?.clear();
    return;
  }
  if (!typeChartRef.value) return;
  if (!typeChart) typeChart = echarts.init(typeChartRef.value);

  typeChart.setOption(
    {
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      grid: { left: 40, right: 16, top: 36, bottom: 40 },
      xAxis: {
        type: 'category',
        data: typeData.value.map((item) => item.name),
        axisLabel: {
          color: '#909399',
          fontSize: 11,
          interval: 0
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
          data: typeData.value.map((item) => item.value),
          itemStyle: {
            borderRadius: [4, 4, 0, 0],
            color: '#69b1ff'
          }
        }
      ]
    },
    true
  );
  typeChart.resize();
};

const renderCharts = async () => {
  await nextTick();
  renderTrendChart();
  renderSourceChart();
  renderProtocolChart();
  renderTypeChart();
};

const resetOverview = () => {
  overviewRaw.value = undefined;
  Object.keys(overviewData).forEach((key) => {
    delete overviewData[key];
  });
  trendData.value = { dates: [], values: [] };
  sourceData.value = [];
  protocolData.value = [];
  typeData.value = [];
  clearAllCharts();
};

const loadOverviewData = async () => {
  loading.value = true;
  resetOverview();
  try {
    const query = queryParams.params;
    const [overviewResult, trendResult, sourceResult, protocolResult] = await Promise.allSettled([
      getLogStatistics(query),
      getLogTendencyStatistics(query),
      getLogSourceStatistics(query),
      getLogAgreementStatistics(query)
    ]);

    let statistics: LogStatisticsVo | undefined;
    if (overviewResult.status === 'fulfilled') {
      statistics = unwrapData<LogStatisticsVo>(overviewResult.value);
      mapOverview(statistics);
      typeData.value = mapTypeList(statistics);
    }

    if (trendResult.status === 'fulfilled') {
      trendData.value = mapTrend(unwrapData<LogTendencyStatisticsVo>(trendResult.value));
    }

    if (sourceResult.status === 'fulfilled') {
      sourceData.value = mapSource(unwrapData<LogSourceStatisticsVo>(sourceResult.value));
    }

    if (protocolResult.status === 'fulfilled') {
      protocolData.value = mapProtocol(unwrapData<LogAgreementStatisticsVo>(protocolResult.value));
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
  queryParams.params = buildAnalysisQuery(dateRange);
  loadOverviewData();
};

const handleDateChange = (value: string[] | null) => {
  activeQuickRange.value = '';
  queryParams.params = buildAnalysisQuery(value);
  loadOverviewData();
};

const refreshCharts = () => {
  renderTrendChart();
  renderSourceChart();
  renderProtocolChart();
  renderTypeChart();
  trendChart?.resize();
  sourceChart?.resize();
  protocolChart?.resize();
  typeChart?.resize();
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
  protocolChart?.dispose();
  typeChart?.dispose();
  trendChart = null;
  sourceChart = null;
  protocolChart = null;
  typeChart = null;
});
</script>

<style lang="scss" scoped src="./index.scss"></style>
