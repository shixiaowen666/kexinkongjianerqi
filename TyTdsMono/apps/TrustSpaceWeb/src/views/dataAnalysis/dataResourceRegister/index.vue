<!--
  标题：         dataAnalysis/dataResourceRegister/index.vue
  功能：         数据资源登记分析
  说明：         基础支撑平台-数据分析管理-数据资源登记分析
  当前版本：     2.1
  创建信息：     Created by  郭旭东 on 2026-08-04
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-08-06
  修改内容：      按蓝湖稿调整布局比例与三图表实现
  修改人：        郭旭东
  修改时间：      2026-08-11
  修改内容：      对接 analysis/resource pie/bar/line，月季年切换按需请求
  修改人：        郭旭东
  修改时间：      2026-08-11
  修改内容：      按蓝湖 1920 稿细化：一屏铺满、日期范围选择、卡片比例 545:1107 / 1668×523
  修改人：        郭旭东
  修改时间：      2026-08-11
  修改内容：      来源分布「查看详情」跳转资源登记详情列表
  修改人：        郭旭东
  修改时间：      2026-08-12
  修改内容：      对齐最新 AnalysisBo/BarVo/LineVO 字段适配
-->
<template>
  <div v-loading="loading" class="list-page data-resource-register-analysis">
    <!-- 上半区：来源环形图（窄） + 资源格式柱状图（宽），约 545:1107 -->
    <div class="chart-grid chart-grid--top">
      <SourcePieChart :data="sourceDistribution" @view-detail="handleViewDetail" />
      <ResourceFormatBarChart :data="resourceFormat" @range-change="handleFormatRangeChange" />
    </div>
    <!-- 下半区：登记趋势折线图（通栏 1668×523） -->
    <div class="chart-grid chart-grid--bottom">
      <RegisterTrendLineChart :data="registerTrend" @range-change="handleTrendRangeChange" />
    </div>
  </div>
</template>

<script lang="ts" setup name="DataAnalysisDataResourceRegister">
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  adaptBarChartVO,
  adaptLineChartVO,
  getResourceFormatBar,
  getResourceRegisterLine,
  getResourceSourcePie
} from '@/api/dataAnalysis/dataResourceRegister';
import type { ChartNameValueVO, DataResourceAxisChartVO } from '@/api/dataAnalysis/dataResourceRegister/types';
import SourcePieChart from './components/sourcePieChart.vue';
import ResourceFormatBarChart from './components/resourceFormatBarChart.vue';
import RegisterTrendLineChart from './components/registerTrendLineChart.vue';
import type { AnalysisDateRangeValue } from '@/views/dataAnalysis/participant/components/analysisDateRangePicker.vue';

const router = useRouter();

/** 页面加载状态 */
const loading = ref(false);

/** 数据资源来源分布 */
const sourceDistribution = ref<ChartNameValueVO[]>([]);
/** 数据资源格式 */
const resourceFormat = ref<DataResourceAxisChartVO>({ categories: [], series: [] });
/** 数据资源登记趋势 */
const registerTrend = ref<DataResourceAxisChartVO>({ categories: [], series: [] });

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

/** 加载来源分布（暂无时间筛选） */
const loadSourceDistribution = async () => {
  const res = await getResourceSourcePie({});
  sourceDistribution.value = Array.isArray(res?.data) ? res.data : [];
};

/** 加载资源格式柱状图 */
const loadResourceFormat = async (range?: AnalysisDateRangeValue) => {
  const res = await getResourceFormatBar(buildQuery(range));
  resourceFormat.value = adaptBarChartVO(res?.data);
};

/** 加载登记趋势折线图 */
const loadRegisterTrend = async (range?: AnalysisDateRangeValue) => {
  const res = await getResourceRegisterLine(buildQuery(range));
  registerTrend.value = adaptLineChartVO(res?.data);
};

/**
 * 首次仅拉饼图；格式/趋势由子组件日期选择器初始化 emit 触发
 * 接口错误由请求拦截器统一提示
 */
const loadAnalysisData = async () => {
  loading.value = true;
  try {
    await loadSourceDistribution();
  } finally {
    loading.value = false;
  }
};

/** 资源格式时间范围变更（起止齐全才请求） */
const handleFormatRangeChange = async (range: AnalysisDateRangeValue) => {
  if (!range?.startDate || !range?.endDate) return;
  await loadResourceFormat(range);
};

/** 登记趋势时间范围变更（起止齐全才请求） */
const handleTrendRangeChange = async (range: AnalysisDateRangeValue) => {
  if (!range?.startDate || !range?.endDate) return;
  await loadRegisterTrend(range);
};

/** 查看详情：跳转数据资源登记详情列表 */
const handleViewDetail = () => {
  router.push({ path: '/resourceRegisterDetail' });
};

onMounted(() => {
  loadAnalysisData();
});
</script>

<style lang="scss" scoped>
/**
 * 一屏铺满：蓝湖 1920×1080
 * 上区 545×414 + 1107×414 / 下通栏 1668×523，卡片间距与外边距 16px
 */
.data-resource-register-analysis {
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
  /* 545 : 1107 ≈ 1 : 2.03 */
  grid-template-columns: minmax(280px, 545fr) minmax(0, 1107fr);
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

@media (max-width: 1200px) {
  .chart-grid--top {
    grid-template-columns: 1fr;
  }
}
</style>
