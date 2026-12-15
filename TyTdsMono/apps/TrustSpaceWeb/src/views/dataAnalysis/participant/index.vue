<!--
  标题：         dataAnalysis/participant/index.vue
  功能：         参与主体分析
  说明：         基础支撑平台-数据分析管理-参与主体分析
  当前版本：     2.3
  创建信息：     Created by  郭旭东 on 2026-08-04
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-08-04
  修改内容：      按原型完成三图表+活跃度 TOP10 表格，mock 接口返回
  修改人：        郭旭东
  修改时间：      2026-08-07
  修改内容：      按蓝湖稿细化样式，一屏弹性布局无纵向滚动
  修改人：        郭旭东
  修改时间：      2026-08-10
  修改内容：      对接后端拆分接口，周期切换按需请求
  修改人：        郭旭东
  修改时间：      2026-08-10
  修改内容：      跟随后端改为 POST + AnalysisBo 请求体
  修改人：        郭旭东
  修改时间：      2026-08-10
  修改内容：      增长趋势/行业 TOP 改为日期范围选择，传 startDate/endDate
  修改人：        郭旭东
  修改时间：      2026-08-10
  修改内容：      活跃度 TOP10 增加日期范围选择，默认最近 30 天
  修改人：        郭旭东
  修改时间：      2026-08-10
  修改内容：      按蓝湖 1920×1080 调整卡片间距 16px 与上下区 414:523 比例
  修改人：        郭旭东
  修改时间：      2026-08-10
  修改内容：      去掉接口失败前端提示，改由请求拦截器展示后端错误信息
  修改人：        郭旭东
  修改时间：      2026-08-10
  修改内容：      主体类型分布「查看详情」路由跳转认证信息列表页
  修改人：        郭旭东
  修改时间：      2026-08-12
  修改内容：      对齐最新接口：行业 TOP 适配 BarVo axisXLabel/yValue
-->
<template>
  <div v-loading="loading" class="list-page participant-analysis">
    <div class="chart-grid chart-grid--top">
      <TypeDistributionPieChart :data="typeDistribution" @view-detail="handleViewDetail" />
      <GrowthTrendLineChart :data="growthTrend" @range-change="handleGrowthRangeChange" />
      <IndustryTopBarChart :data="industryTop10" @range-change="handleIndustryRangeChange" />
    </div>

    <div class="chart-grid chart-grid--bottom">
      <ActivityTopTable :data="activityTop10" @range-change="handleActivityRangeChange" />
    </div>
  </div>
</template>

<script lang="ts" setup name="DataAnalysisParticipant">
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  adaptActivityRankList,
  adaptIndustryBarTopList,
  adaptLineChartVO,
  getParticipantActivityTop,
  getParticipantGrowthLine,
  getParticipantIndustryBarTop,
  getParticipantTypePie
} from '@/api/dataAnalysis/participant';
import type {
  ChartNameValueVO,
  ParticipantActivityRankVO,
  ParticipantAnalysisQuery,
  ParticipantAxisChartVO
} from '@/api/dataAnalysis/participant/types';
import TypeDistributionPieChart from './components/typeDistributionPieChart.vue';
import GrowthTrendLineChart from './components/growthTrendLineChart.vue';
import IndustryTopBarChart from './components/industryTopBarChart.vue';
import ActivityTopTable from './components/activityTopTable.vue';
import type { AnalysisDateRangeValue } from './components/analysisDateRangePicker.vue';

const router = useRouter();

/** 页面加载状态 */
const loading = ref(false);

/** 主体类型分布 */
const typeDistribution = ref<ChartNameValueVO[]>([]);
/** 主体增长趋势 */
const growthTrend = ref<ParticipantAxisChartVO>({ categories: [], series: [] });
/** 行业领域 TOP10 */
const industryTop10 = ref<ChartNameValueVO[]>([]);
/** 活跃度 TOP10 */
const activityTop10 = ref<ParticipantActivityRankVO[]>([]);

/** 组装看板请求体 */
const buildQuery = (range?: AnalysisDateRangeValue): ParticipantAnalysisQuery => {
  if (range?.startDate && range?.endDate) {
    return {
      startDate: range.startDate,
      endDate: range.endDate
    };
  }
  return {};
};

/** 加载主体类型分布（暂无时间筛选，传空体） */
const loadTypeDistribution = async () => {
  const res = await getParticipantTypePie({});
  typeDistribution.value = Array.isArray(res?.data) ? res.data : [];
};

/** 加载增长趋势 */
const loadGrowthTrend = async (range?: AnalysisDateRangeValue) => {
  const res = await getParticipantGrowthLine(buildQuery(range));
  growthTrend.value = adaptLineChartVO(res?.data);
};

/** 加载行业 TOP10 */
const loadIndustryTop = async (range?: AnalysisDateRangeValue) => {
  const res = await getParticipantIndustryBarTop(buildQuery(range));
  industryTop10.value = adaptIndustryBarTopList(res?.data);
};

/** 加载活跃度 TOP10 */
const loadActivityTop = async (range?: AnalysisDateRangeValue) => {
  const res = await getParticipantActivityTop(buildQuery(range));
  activityTop10.value = adaptActivityRankList(res?.data);
};

/**
 * 首次加载：仅饼图直接请求；
 * 折线/柱状/活跃度由子组件日期选择器初始化时 emit range-change 触发
 * 接口错误由请求拦截器统一提示，此处不再二次 toast
 */
const loadAnalysisData = async () => {
  loading.value = true;
  try {
    await loadTypeDistribution();
  } finally {
    loading.value = false;
  }
};

/** 增长趋势时间范围变更（起止齐全才请求） */
const handleGrowthRangeChange = async (range: AnalysisDateRangeValue) => {
  if (!range?.startDate || !range?.endDate) return;
  await loadGrowthTrend(range);
};

/** 行业 TOP 时间范围变更（起止齐全才请求） */
const handleIndustryRangeChange = async (range: AnalysisDateRangeValue) => {
  if (!range?.startDate || !range?.endDate) return;
  await loadIndustryTop(range);
};

/** 活跃度 TOP 时间范围变更（起止齐全才请求） */
const handleActivityRangeChange = async (range: AnalysisDateRangeValue) => {
  if (!range?.startDate || !range?.endDate) return;
  await loadActivityTop(range);
};

/** 查看详情：跳转认证信息列表页 */
const handleViewDetail = () => {
  router.push({ path: '/participantAuthDetail' });
};

onMounted(() => {
  loadAnalysisData();
});
</script>

<style lang="scss" scoped>
/**
 * 一屏铺满：蓝湖 1920×1080
 * 上三卡 545×414 / 下通栏 1668×523，卡片间距与外边距 16px
 */
.participant-analysis {
  --design-gap: 16px;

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
  flex: 414 1 0;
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
  flex: 523 1 0;
  grid-template-columns: 1fr;
  min-height: 0;

  :deep(.chart-card) {
    height: 100%;
    min-height: 0;
  }
}
</style>
