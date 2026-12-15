<!--
  标题：      index.vue
  功能：      统计分析
  说明：      展示登记总数、证书、异议等核心指标及登记类型/状态/异议/颁证趋势图表
  当前版本：   1.3
  开发信息：   Created by 杨一良 2026-06-12
  修改记录：
  修改人：        杨一良
    -  2026-06-12：初版
    -  2026-07-24：接入统计分析四个接口
    -  2026-09-10：图表无数据时居中「暂无数据」；饼图需有大于 0 的扇区，折线/柱状有 x 轴仍展示
    -  2026-09-11：无数据改用 emptyEcharts 占位图，对齐连接器使用分析空态
    -  2026-09-11：数据全为 0 时也展示空状态占位图
-->
<template>
  <div ref="statPageRef" class="stat-page">
    <div class="stat-page__summary">
      <div class="stat-page__filter-row">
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

    <div class="stat-page__charts stat-page__charts--triple">
      <div class="chart-panel">
        <div class="chart-panel__header">
          <span class="chart-panel__title">登记类型分布</span>
        </div>
        <div v-loading="loading" class="chart-panel__body">
          <div v-show="hasTypeChartData" ref="typeChartRef" class="chart-panel__chart"></div>
          <div v-show="!hasTypeChartData" class="chart-empty">
            <img class="chart-empty__image" :src="emptyEchartsImg" alt="暂无数据" />
            <span class="chart-empty__text">暂无数据</span>
          </div>
        </div>
      </div>
      <div class="chart-panel">
        <div class="chart-panel__header">
          <span class="chart-panel__title">登记状态分布</span>
        </div>
        <div v-loading="loading" class="chart-panel__body">
          <div v-show="hasStatusChartData" ref="statusChartRef" class="chart-panel__chart"></div>
          <div v-show="!hasStatusChartData" class="chart-empty">
            <img class="chart-empty__image" :src="emptyEchartsImg" alt="暂无数据" />
            <span class="chart-empty__text">暂无数据</span>
          </div>
        </div>
      </div>
      <div class="chart-panel">
        <div class="chart-panel__header">
          <span class="chart-panel__title">异议情况分布</span>
        </div>
        <div v-loading="loading" class="chart-panel__body">
          <div v-show="hasObjectionChartData" ref="objectionChartRef" class="chart-panel__chart"></div>
          <div v-show="!hasObjectionChartData" class="chart-empty">
            <img class="chart-empty__image" :src="emptyEchartsImg" alt="暂无数据" />
            <span class="chart-empty__text">暂无数据</span>
          </div>
        </div>
      </div>
    </div>

    <div class="stat-page__charts stat-page__charts--full">
      <div class="chart-panel chart-panel--trend">
        <div class="chart-panel__header">
          <span class="chart-panel__title">登记与颁证趋势</span>
        </div>
        <div v-loading="loading" class="chart-panel__body chart-panel__body--trend">
          <div v-show="hasTrendChartData" ref="trendChartRef" class="chart-panel__chart"></div>
          <div v-show="!hasTrendChartData" class="chart-empty">
            <img class="chart-empty__image" :src="emptyEchartsImg" alt="暂无数据" />
            <span class="chart-empty__text">暂无数据</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup name="DataPropertyStatisticalAnalysis">
import { computed, reactive, ref, onMounted, onBeforeUnmount, nextTick, watch } from 'vue';
import { useDebounceFn } from '@vueuse/core';
import { useAppStore } from '@/store/modules/app';
import * as echarts from 'echarts';
import iconTotalRegistrations from '@/assets/images/Icon(2).png';
import iconCertificatesIssued from '@/assets/images/Icon(3).png';
import iconTotalObjections from '@/assets/images/Icon.png';
import iconValidObjections from '@/assets/images/Icon(1).png';
import emptyEchartsImg from '@/assets/images/emptyEcharts.png';
import {
  getRegistrationTypePie,
  getDailyStat,
  getPropertyStatusPie,
  getObjectionStat,
  type DataPropertyAnalysisQuery,
  type DataPropertyRegistrationPieVo,
  type DataPropertyStatusPieVo,
  type DataPropertyObjectionStatVo,
  type DataPropertyDailyStatVo
} from '@/api/dataProperty/statisticalAnalysis';

const formatDateStr = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getDefaultWeek = () => {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - 6);
  return [formatDateStr(start), formatDateStr(end)];
};

/** 日期范围转为接口查询参数（endTime 为次日 00:00:00，与后端「不包含」约定一致） */
const buildAnalysisQuery = (dateRange?: string[] | null): DataPropertyAnalysisQuery => {
  if (!dateRange || dateRange.length !== 2 || !dateRange[0] || !dateRange[1]) {
    return { startTime: '', endTime: '' };
  }
  const endDate = new Date(`${dateRange[1]}T00:00:00`);
  endDate.setDate(endDate.getDate() + 1);
  return {
    startTime: `${dateRange[0]} 00:00:00`,
    endTime: `${formatDateStr(endDate)} 00:00:00`
  };
};

const initQuery = () => {
  const dateRange = getDefaultWeek();
  return {
    dateRange,
    params: buildAnalysisQuery(dateRange)
  };
};

const summaryCards = [
  { key: 'totalRegistrations', label: '登记总数', icon: iconTotalRegistrations },
  { key: 'certificatesIssued', label: '已颁证书数', icon: iconCertificatesIssued },
  { key: 'totalObjections', label: '异议总数', icon: iconTotalObjections },
  { key: 'validObjections', label: '有效异议', icon: iconValidObjections }
] as const;

const queryParams = reactive(initQuery());
const appStore = useAppStore();
const statPageRef = ref<HTMLElement>();
const overviewData = reactive<Record<string, number>>({
  totalRegistrations: 0,
  certificatesIssued: 0,
  totalObjections: 0,
  validObjections: 0
});
const typeDistribution = ref<Array<{ name: string; value: number }>>([]);
const statusDistribution = ref<Array<{ name: string; value: number }>>([]);
const objectionDistribution = ref<Array<{ name: string; value: number }>>([]);
const trendData = ref<{
  dates: string[];
  registrations: number[];
  certificates: number[];
}>({
  dates: [],
  registrations: [],
  certificates: []
});
const loading = ref(false);

const typeChartRef = ref<HTMLElement>();
const statusChartRef = ref<HTMLElement>();
const objectionChartRef = ref<HTMLElement>();
const trendChartRef = ref<HTMLElement>();
let typeChart: echarts.ECharts | null = null;
let statusChart: echarts.ECharts | null = null;
let objectionChart: echarts.ECharts | null = null;
let trendChart: echarts.ECharts | null = null;

const typeChartColors = ['#A0BCE8', '#FFE999', '#95A4FC', '#7DBBFF', '#B899EB', '#71DD8C', '#177FFF', '#FF8585'];
const objectionChartColors = ['#A0BCE8', '#FFE999', '#95A4FC', '#7DBBFF', '#B899EB', '#71DD8C', '#177FFF', '#FF8585'];

/** 折线/柱状/饼图：需存在大于 0 的数值才画图；全为 0 或无数据时展示空状态图 */
const hasPositiveValues = (values: Array<number | string | undefined | null>) =>
  values.some((item) => Number(item) > 0);

/** 各图表是否有可绘制数据（无数据或全 0 时由模板展示 emptyEcharts 占位） */
const hasTypeChartData = computed(() => hasPositiveValues(typeDistribution.value.map((item) => item.value)));
const hasStatusChartData = computed(() => hasPositiveValues(statusDistribution.value.map((item) => item.value)));
const hasObjectionChartData = computed(() => hasPositiveValues(objectionDistribution.value.map((item) => item.value)));
const hasTrendChartData = computed(
  () => hasPositiveValues(trendData.value.registrations) || hasPositiveValues(trendData.value.certificates)
);

const clearAllCharts = () => {
  typeChart?.clear();
  statusChart?.clear();
  objectionChart?.clear();
  trendChart?.clear();
};

/** 登记类型饼图 → 图表数据 */
const mapTypePie = (list: DataPropertyRegistrationPieVo[] = []) =>
  list.map((item) => ({
    name: item.registrationTypeText || item.registrationType || '无',
    value: Number(item.registrationCount) || 0
  }));

/** 登记状态分布 → 图表数据 */
const mapStatusPie = (list: DataPropertyStatusPieVo[] = []) =>
  list.map((item) => ({
    name: item.propertyStatusText || item.propertyStatus || '无',
    value: Number(item.value) || 0
  }));

/** 异议情况统计 → 图表数据与汇总 */
const mapObjectionStat = (list: DataPropertyObjectionStatVo[] = []) => {
  const chartData = list.map((item) => ({
    name: item.objectionStatusText || item.objectionStatus || '无',
    value: Number(item.objectionCount) || 0
  }));
  const totalObjections = chartData.reduce((sum, item) => sum + item.value, 0);
  const validObjections = list
    .filter((item) => String(item.objectionStatus) === '2')
    .reduce((sum, item) => sum + (Number(item.objectionCount) || 0), 0);
  return { chartData, totalObjections, validObjections };
};

/** 按日统计 → 趋势与顶部登记/颁证汇总 */
const mapDailyStat = (list: DataPropertyDailyStatVo[] = []) => {
  const dates: string[] = [];
  const registrations: number[] = [];
  const certificates: number[] = [];
  let totalRegistrations = 0;
  let certificatesIssued = 0;

  list.forEach((item) => {
    const date = item.date || '';
    dates.push(date.length >= 10 ? date.slice(5, 10) : date);
    const registrationCount = Number(item.registrationCount) || 0;
    const certificateCount = Number(item.certificateCount) || 0;
    registrations.push(registrationCount);
    certificates.push(certificateCount);
    totalRegistrations += registrationCount;
    certificatesIssued += certificateCount;
  });

  return {
    trend: { dates, registrations, certificates },
    totalRegistrations,
    certificatesIssued
  };
};

const legendStarIcon =
  'path://M512 64l-61.824 223.616h-235.392l188.48 137.248-72.192 223.616 188.48-137.248 188.48 137.248-72.192-223.616 188.48-137.248h-235.392z';

const estimateLegendTextWidth = (text: string) => {
  let width = 0;
  for (const char of text) {
    width += /[\u4e00-\u9fff]/.test(char) ? 13 : 7;
  }
  return width;
};

const buildPieLegend = (data: Array<{ name: string; value: number }>) => {
  const formatLabel = (name: string) => {
    const item = data.find((entry) => entry.name === name);
    return item ? `${name}  ${item.value}` : name;
  };
  const maxTextWidth = Math.max(...data.map((item) => estimateLegendTextWidth(formatLabel(item.name))), 0);
  const columnWidth = 10 + 8 + maxTextWidth;
  const legendColumnGap = 24;
  const twoColumnLegendWidth = columnWidth * 2 + legendColumnGap;
  // 标签较长时双列会挤占饼图区域，改为右侧单列纵向排列
  const useTwoColumns = data.length >= 4 && twoColumnLegendWidth <= 220;

  const textStyle = {
    rich: {
      legendText: {
        color: '#262626',
        fontSize: '13px',
        lineHeight: 20
      }
    }
  };

  if (useTwoColumns) {
    return {
      orient: 'horizontal' as const,
      right: 12,
      top: 'middle',
      width: twoColumnLegendWidth,
      itemWidth: 10,
      itemHeight: 20,
      itemGap: legendColumnGap,
      icon: legendStarIcon,
      formatter: (name: string) => `{legendText|${formatLabel(name)}}`,
      textStyle
    };
  }

  return {
    orient: 'vertical' as const,
    right: 12,
    top: 'middle',
    itemWidth: 10,
    itemHeight: 14,
    itemGap: 14,
    icon: legendStarIcon,
    formatter: (name: string) => `{legendText|${formatLabel(name)}}`,
    textStyle
  };
};
const renderTypeChart = () => {
  if (!hasTypeChartData.value) {
    typeChart?.clear();
    return;
  }
  if (!typeChartRef.value) return;
  if (!typeChart) {
    typeChart = echarts.init(typeChartRef.value);
  }

  typeChart.setOption(
    {
      richInheritPlainLabel: false,
      color: typeChartColors,
      tooltip: {
        trigger: 'item',
        formatter: '{b}: {c} ({d}%)'
      },
      legend: buildPieLegend(typeDistribution.value),
      series: [
        {
          type: 'pie',
          radius: ['0%', '58%'],
          center: ['20%', '50%'],
          label: { show: false },
          labelLine: { show: false },
          data: typeDistribution.value
        }
      ]
    },
    { notMerge: true, replaceMerge: ['legend'] }
  );
  typeChart.resize();
};

const renderStatusChart = () => {
  if (!hasStatusChartData.value) {
    statusChart?.clear();
    return;
  }
  if (!statusChartRef.value) return;
  if (!statusChart) {
    statusChart = echarts.init(statusChartRef.value);
  }

  statusChart.setOption(
    {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' }
      },
      grid: {
        left: 40,
        right: 16,
        top: 16,
        bottom: 56
      },
      xAxis: {
        type: 'category',
        data: statusDistribution.value.map((item) => item.name),
        axisLabel: {
          color: '#909399',
          fontSize: 11,
          interval: 0,
          rotate: 30
        },
        axisLine: { show: false },
        axisTick: { show: false }
      },
      yAxis: {
        type: 'value',
        minInterval: 1,
        axisLabel: { color: '#909399', fontSize: 11 },
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { show: false }
      },
      series: [
        {
          type: 'bar',
          barWidth: 22,
          data: statusDistribution.value.map((item) => item.value),
          itemStyle: {
            borderRadius: [100, 100, 100, 100],
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#1E75FF' },
              { offset: 1, color: '#CDE0FF' }
            ])
          }
        }
      ]
    },
    true
  );
  statusChart.resize();
};

const renderObjectionChart = () => {
  if (!hasObjectionChartData.value) {
    objectionChart?.clear();
    return;
  }
  if (!objectionChartRef.value) return;
  if (!objectionChart) {
    objectionChart = echarts.init(objectionChartRef.value);
  }

  objectionChart.setOption(
    {
      richInheritPlainLabel: false,
      color: objectionChartColors,
      tooltip: {
        trigger: 'item',
        formatter: '{b}: {c} ({d}%)'
      },
      legend: buildPieLegend(objectionDistribution.value),
      series: [
        {
          type: 'pie',
          radius: ['20%', '58%'],
          center: ['22%', '50%'],
          label: { show: false },
          labelLine: { show: false },
          data: objectionDistribution.value
        }
      ]
    },
    { notMerge: true, replaceMerge: ['legend'] }
  );
  objectionChart.resize();
};

const renderTrendChart = () => {
  if (!hasTrendChartData.value) {
    trendChart?.clear();
    return;
  }
  if (!trendChartRef.value) return;
  if (!trendChart) {
    trendChart = echarts.init(trendChartRef.value);
  }

  trendChart.setOption(
    {
      color: ['#9254de', '#ff8c42'],
      tooltip: { trigger: 'axis' },
      legend: {
        top: 0,
        right: 0,
        itemWidth: 16,
        itemHeight: 2,
        icon: 'rect',
        textStyle: { color: '#606266', fontSize: 12 },
        data: ['登记数', '颁证数']
      },
      grid: {
        left: 40,
        right: 20,
        top: 36,
        bottom: 28
      },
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
          name: '登记数',
          type: 'line',
          smooth: true,
          symbol: 'circle',
          symbolSize: 6,
          lineStyle: { width: 2 },
          data: trendData.value.registrations
        },
        {
          name: '颁证数',
          type: 'line',
          smooth: true,
          symbol: 'circle',
          symbolSize: 6,
          lineStyle: { width: 2 },
          data: trendData.value.certificates
        }
      ]
    },
    true
  );
  trendChart.resize();
};

const renderCharts = async () => {
  await nextTick();
  renderTypeChart();
  renderStatusChart();
  renderObjectionChart();
  renderTrendChart();
};

const resetOverview = () => {
  Object.assign(overviewData, {
    totalRegistrations: 0,
    certificatesIssued: 0,
    totalObjections: 0,
    validObjections: 0
  });
  typeDistribution.value = [];
  statusDistribution.value = [];
  objectionDistribution.value = [];
  trendData.value = { dates: [], registrations: [], certificates: [] };
  clearAllCharts();
};

const loadOverviewData = async () => {
  loading.value = true;
  resetOverview();
  try {
    const query = queryParams.params;
    // 四个接口互不影响：单个失败时其余成功结果仍展示
    const [typeResult, dailyResult, statusResult, objectionResult] = await Promise.allSettled([
      getRegistrationTypePie(query),
      getDailyStat(query),
      getPropertyStatusPie(query),
      getObjectionStat(query)
    ]);

    if (typeResult.status === 'fulfilled') {
      typeDistribution.value = mapTypePie(
        (typeResult.value as { data?: DataPropertyRegistrationPieVo[] }).data
      );
    } else {
      console.error('登记类型饼图请求失败：', typeResult.reason);
    }

    if (statusResult.status === 'fulfilled') {
      statusDistribution.value = mapStatusPie(
        (statusResult.value as { data?: DataPropertyStatusPieVo[] }).data
      );
    } else {
      console.error('登记状态分布请求失败：', statusResult.reason);
    }

    if (dailyResult.status === 'fulfilled') {
      const dailyMapped = mapDailyStat(
        (dailyResult.value as { data?: DataPropertyDailyStatVo[] }).data
      );
      trendData.value = dailyMapped.trend;
      overviewData.totalRegistrations = dailyMapped.totalRegistrations;
      overviewData.certificatesIssued = dailyMapped.certificatesIssued;
    } else {
      console.error('按日期统计请求失败：', dailyResult.reason);
    }

    if (objectionResult.status === 'fulfilled') {
      const objectionMapped = mapObjectionStat(
        (objectionResult.value as { data?: DataPropertyObjectionStatVo[] }).data
      );
      objectionDistribution.value = objectionMapped.chartData;
      overviewData.totalObjections = objectionMapped.totalObjections;
      overviewData.validObjections = objectionMapped.validObjections;
    } else {
      console.error('异议情况统计请求失败：', objectionResult.reason);
    }

    await renderCharts();
  } finally {
    loading.value = false;
  }
};

const handleDateChange = (value: string[] | null) => {
  Object.assign(queryParams.params, buildAnalysisQuery(value));
  loadOverviewData();
};

const refreshCharts = () => {
  renderTypeChart();
  renderStatusChart();
  renderObjectionChart();
  renderTrendChart();
  typeChart?.resize();
  statusChart?.resize();
  objectionChart?.resize();
  trendChart?.resize();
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
  typeChart?.dispose();
  statusChart?.dispose();
  objectionChart?.dispose();
  trendChart?.dispose();
  typeChart = null;
  statusChart = null;
  objectionChart = null;
  trendChart = null;
});
</script>

<style lang="scss" scoped src="./index.postcss.scss"></style>
