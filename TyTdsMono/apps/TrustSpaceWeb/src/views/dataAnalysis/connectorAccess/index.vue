<!--
  标题：         dataAnalysis/connectorAccess/index.vue
  功能：         连接器接入分析
  说明：         基础支撑平台-数据分析管理-连接器接入分析
  当前版本：     2.0
  创建信息：     Created by  郭旭东 on 2026-08-04
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-08-07
  修改内容：      按蓝湖稿调整为在线分析+接入趋势+类型占比+调用趋势，一屏铺满
  修改人：        郭旭东
  修改时间：      2026-08-12
  修改内容：      对接 summary/pie/accessLine/callLine，趋势图改为日期范围请求
  修改人：        郭旭东
  修改时间：      2026-08-12
  修改内容：      类型占比增加日期范围选择，按区间请求 pie
  修改人：        郭旭东
  修改时间：      2026-08-12
  修改内容：      在线分析「查看详情」跳转连接器接入统计列表
-->
<template>
  <div v-loading="loading" class="list-page connector-access-analysis">
    <div class="chart-grid chart-grid--top">
      <SummaryCards :data="summary" @view-detail="handleViewDetail" />
      <AccessTrendLineChart :data="accessTrend" @range-change="handleAccessRangeChange" />
      <TypeProportionDonutChart :data="typeProportion" @range-change="handleTypeRangeChange" />
    </div>

    <div class="chart-grid chart-grid--bottom">
      <InvokeTrendLineChart :data="invokeTrend" @range-change="handleInvokeRangeChange" />
    </div>
  </div>
</template>

<script lang="ts" setup name="DataAnalysisConnectorAccess">
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  adaptLineChartVO,
  getConnectorAccessLine,
  getConnectorCallLine,
  getConnectorSummary,
  getConnectorTypePie
} from '@/api/dataAnalysis/connectorAccess';
import type {
  ChartNameValueVO,
  ConnectorAccessSummaryVO,
  ConnectorAxisChartVO
} from '@/api/dataAnalysis/connectorAccess/types';
import SummaryCards from './components/summaryCards.vue';
import AccessTrendLineChart from './components/accessTrendLineChart.vue';
import TypeProportionDonutChart from './components/typeProportionDonutChart.vue';
import InvokeTrendLineChart from './components/invokeTrendLineChart.vue';
import type { AnalysisDateRangeValue } from '@/views/dataAnalysis/participant/components/analysisDateRangePicker.vue';

const router = useRouter();

/** 页面加载状态 */
const loading = ref(false);

/** 连接器在线分析摘要 */
const summary = ref<ConnectorAccessSummaryVO>({
  totalCount: 0,
  onlineCount: 0,
  offlineCount: 0
});
/** 连接器类型占比 */
const typeProportion = ref<ChartNameValueVO[]>([]);
/** 接入趋势 */
const accessTrend = ref<ConnectorAxisChartVO>({ categories: [], series: [] });
/** 调用趋势 */
const invokeTrend = ref<ConnectorAxisChartVO>({ categories: [], series: [] });

/** 组装看板请求体 */
const buildQuery = (range?: AnalysisDateRangeValue) => {
  if (range?.startDate && range?.endDate) {
    return {
      startDate: range.startDate,
      endDate: range.endDate
    };
  }
  return {};
};

/** 加载顶部概览 */
const loadSummary = async () => {
  const res = await getConnectorSummary();
  summary.value = res?.data || { totalCount: 0, onlineCount: 0, offlineCount: 0 };
};

/** 加载类型占比 */
const loadTypeProportion = async (range?: AnalysisDateRangeValue) => {
  const res = await getConnectorTypePie(buildQuery(range));
  typeProportion.value = Array.isArray(res?.data) ? res.data : [];
};

/** 加载接入趋势 */
const loadAccessTrend = async (range?: AnalysisDateRangeValue) => {
  const res = await getConnectorAccessLine(buildQuery(range));
  accessTrend.value = adaptLineChartVO(res?.data);
};

/** 加载调用趋势 */
const loadInvokeTrend = async (range?: AnalysisDateRangeValue) => {
  const res = await getConnectorCallLine(buildQuery(range));
  invokeTrend.value = adaptLineChartVO(res?.data);
};

/**
 * 首次仅拉概览；
 * 类型占比 / 折线由子组件日期选择器初始化时 emit range-change 触发
 * 接口错误由请求拦截器统一提示
 */
const loadAnalysisData = async () => {
  loading.value = true;
  try {
    await loadSummary();
  } finally {
    loading.value = false;
  }
};

/** 类型占比时间范围变更（起止齐全才请求） */
const handleTypeRangeChange = async (range: AnalysisDateRangeValue) => {
  if (!range?.startDate || !range?.endDate) return;
  await loadTypeProportion(range);
};

/** 接入趋势时间范围变更（起止齐全才请求） */
const handleAccessRangeChange = async (range: AnalysisDateRangeValue) => {
  if (!range?.startDate || !range?.endDate) return;
  await loadAccessTrend(range);
};

/** 调用趋势时间范围变更（起止齐全才请求） */
const handleInvokeRangeChange = async (range: AnalysisDateRangeValue) => {
  if (!range?.startDate || !range?.endDate) return;
  await loadInvokeTrend(range);
};

/** 查看详情：跳转连接器接入统计列表 */
const handleViewDetail = () => {
  router.push({ path: '/connectorAccessDetail' });
};

onMounted(() => {
  loadAnalysisData();
});
</script>

<style lang="scss" scoped>
/**
 * 一屏铺满：上区约 414、下区约 523（设计稿）
 * 上区三列约 456:636:545
 */
.connector-access-analysis {
  --design-gap: 12px;

  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--design-gap);
  height: 100%;
  min-height: 0;
  overflow: hidden;
}

.chart-grid--top {
  display: grid;
  flex: 4.1 1 0;
  grid-template-columns: minmax(0, 456fr) minmax(0, 636fr) minmax(0, 545fr);
  gap: var(--design-gap);
  min-height: 0;

  :deep(.chart-card) {
    height: 100%;
    min-height: 0;
  }
}

.chart-grid--bottom {
  display: grid;
  flex: 5.2 1 0;
  grid-template-columns: 1fr;
  min-height: 0;

  :deep(.chart-card) {
    height: 100%;
    min-height: 0;
  }
}
</style>
