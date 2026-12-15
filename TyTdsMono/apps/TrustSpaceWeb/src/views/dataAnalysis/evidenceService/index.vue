<!--
  标题：         dataAnalysis/evidenceService/index.vue
  功能：         存证服务分析
  说明：         基础支撑平台-数据分析管理-存证服务分析
  当前版本：     2.0
  创建信息：     Created by  郭旭东 on 2026-08-04
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-08-07
  修改内容：      按蓝湖稿调整为摘要卡 + 三列中图 + 通栏趋势
  修改人：        郭旭东
  修改时间：      2026-08-07
  修改内容：      弹性布局占满一屏，取消纵向滚动
  修改人：        郭旭东
  修改时间：      2026-08-21
  修改内容：      对接 overview/trend/pie/exception-ranking 真实接口
  修改人：        郭旭东
  修改时间：      2026-08-21
  修改内容：      存证服务趋势改为日期范围选择，传 startDate/endDate
  修改人：        郭旭东
  修改时间：      2026-09-01
  修改内容：      「存证异常原因排名」改为「存证状态分布」饼图，接口不变
-->
<template>
  <div v-loading="loading" class="list-page evidence-service-analysis">
    <SummaryCards class="row-summary" :data="summary" />

    <div class="chart-grid chart-grid--middle">
      <StatusDistributionPieChart :data="statusDistribution" />
      <ObjectDonutChart :data="objectDistribution" />
      <TypePieChart :data="typeDistribution" />
    </div>

    <div class="chart-grid chart-grid--bottom">
      <ServiceTrendLineChart :data="serviceTrend" @range-change="handleTrendRangeChange" />
    </div>
  </div>
</template>

<script lang="ts" setup name="DataAnalysisEvidenceService">
import { onMounted, ref } from 'vue';
import {
  adaptCertBarList,
  adaptCertLineChartVO,
  adaptCertOverview,
  adaptCertPieList,
  getCertExceptionRanking,
  getCertOverview,
  getCertServiceObjectDistribution,
  getCertTrend,
  getCertTypeDistribution
} from '@/api/dataAnalysis/evidenceService';
import type {
  CertAnalysisQuery,
  ChartNameValueVO,
  EvidenceServiceAxisChartVO,
  EvidenceServiceSummaryVO
} from '@/api/dataAnalysis/evidenceService/types';
import type { AnalysisDateRangeValue } from '@/views/dataAnalysis/participant/components/analysisDateRangePicker.vue';
import SummaryCards from './components/summaryCards.vue';
import ServiceTrendLineChart from './components/serviceTrendLineChart.vue';
import ObjectDonutChart from './components/objectDonutChart.vue';
import TypePieChart from './components/typePieChart.vue';
import StatusDistributionPieChart from './components/statusDistributionPieChart.vue';

/** 页面加载状态 */
const loading = ref(false);

/** 顶部摘要 */
const summary = ref<EvidenceServiceSummaryVO>({
  monthEvidenceCount: 0,
  serviceObjectCount: 0,
  successRate: 0,
  queryCount: 0
});
/** 服务对象分布 */
const objectDistribution = ref<ChartNameValueVO[]>([]);
/** 存证类型分布 */
const typeDistribution = ref<ChartNameValueVO[]>([]);
/** 存证状态分布（接口 exception-ranking） */
const statusDistribution = ref<ChartNameValueVO[]>([]);
/** 存证服务趋势（当前周期） */
const serviceTrend = ref<EvidenceServiceAxisChartVO>({ categories: [], series: [] });

/** 加载顶部统计 */
const loadOverview = async () => {
  const res = await getCertOverview();
  summary.value = adaptCertOverview(res?.data);
};

/** 加载服务对象分布 */
const loadObjectDistribution = async () => {
  const res = await getCertServiceObjectDistribution();
  objectDistribution.value = adaptCertPieList(res?.data);
};

/** 加载存证类型分布 */
const loadTypeDistribution = async () => {
  const res = await getCertTypeDistribution();
  typeDistribution.value = adaptCertPieList(res?.data);
};

/** 加载存证状态分布（接口 exception-ranking，默认按月） */
const loadStatusDistribution = async () => {
  const res = await getCertExceptionRanking({ timeType: 'month' });
  statusDistribution.value = adaptCertBarList(res?.data);
};

/** 组装趋势请求体（传起止日期） */
const buildTrendQuery = (range?: AnalysisDateRangeValue): CertAnalysisQuery => {
  if (range?.startDate && range?.endDate) {
    return {
      startDate: range.startDate,
      endDate: range.endDate
    };
  }
  return {};
};

/** 加载存证服务趋势 */
const loadServiceTrend = async (range?: AnalysisDateRangeValue) => {
  const res = await getCertTrend(buildTrendQuery(range));
  serviceTrend.value = adaptCertLineChartVO(res?.data);
};

/** 趋势图时间范围变更（起止齐全才请求） */
const handleTrendRangeChange = async (range: AnalysisDateRangeValue) => {
  if (!range?.startDate || !range?.endDate) return;
  await loadServiceTrend(range);
};

/**
 * 首次加载：摘要/分布直接请求；
 * 趋势由子组件日期选择器初始化时 emit range-change 触发
 * 接口错误由请求拦截器统一提示，此处不再二次 toast
 */
const loadAnalysisData = async () => {
  loading.value = true;
  try {
    await Promise.all([
      loadOverview(),
      loadObjectDistribution(),
      loadTypeDistribution(),
      loadStatusDistribution()
    ]);
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  loadAnalysisData();
});
</script>

<style lang="scss" scoped>
/**
 * 一屏铺满：按设计稿比例分配剩余高度（约 146:387:387）
 * 不使用固定像素高度，避免超出视口出现滚动条
 */
.evidence-service-analysis {
  --design-gap: 12px;

  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--design-gap);
  height: 100%;
  min-height: 0;
  overflow: hidden;
}

.row-summary {
  flex: 1.2 1 0;
  min-height: 0;
}

.chart-grid--middle {
  display: grid;
  flex: 3.2 1 0;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--design-gap);
  min-height: 0;

  :deep(.chart-card) {
    height: 100%;
    min-height: 0;
  }
}

.chart-grid--bottom {
  display: grid;
  flex: 3.2 1 0;
  grid-template-columns: 1fr;
  min-height: 0;

  :deep(.chart-card) {
    height: 100%;
    min-height: 0;
  }
}

@media (max-width: 1400px) {
  .chart-grid--middle {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
</style>
