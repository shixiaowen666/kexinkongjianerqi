<!--
  标题：         dataAnalysis/dataProductRegister/index.vue
  功能：         数据产品登记分析
  说明：         基础支撑平台-数据分析管理-数据产品登记分析
  当前版本：     2.1
  创建信息：     Created by  郭旭东 on 2026-08-04
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-08-07
  修改内容：      按蓝湖稿细化：来源环形 + 产品格式柱图 + 登记趋势，一屏铺满
  修改人：        郭旭东
  修改时间：      2026-08-12
  修改内容：      对接 analysis/product pie/bar/line，格式/趋势改为日期范围请求
  修改人：        郭旭东
  修改时间：      2026-08-12
  修改内容：      来源分布「查看详情」跳转产品登记详情列表
-->
<template>
  <div v-loading="loading" class="list-page data-product-register-analysis">
    <div class="chart-grid chart-grid--top">
      <SourcePieChart :data="sourceDistribution" @view-detail="handleViewDetail" />
      <ProductFormatBarChart :data="productFormat" @range-change="handleFormatRangeChange" />
    </div>
    <div class="chart-grid chart-grid--bottom">
      <RegisterTrendLineChart :data="registerTrend" @range-change="handleTrendRangeChange" />
    </div>
  </div>
</template>

<script lang="ts" setup name="DataAnalysisDataProductRegister">
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  adaptBarChartVO,
  adaptLineChartVO,
  getProductFormatBar,
  getProductRegisterLine,
  getProductSourcePie
} from '@/api/dataAnalysis/dataProductRegister';
import type { ChartNameValueVO, DataProductAxisChartVO } from '@/api/dataAnalysis/dataProductRegister/types';
import SourcePieChart from './components/sourcePieChart.vue';
import ProductFormatBarChart from './components/productFormatBarChart.vue';
import RegisterTrendLineChart from './components/registerTrendLineChart.vue';
import type { AnalysisDateRangeValue } from '@/views/dataAnalysis/participant/components/analysisDateRangePicker.vue';

const router = useRouter();

/** 页面加载状态 */
const loading = ref(false);

/** 数据产品来源分布 */
const sourceDistribution = ref<ChartNameValueVO[]>([]);
/** 数据产品格式 */
const productFormat = ref<DataProductAxisChartVO>({ categories: [], series: [] });
/** 数据产品登记趋势 */
const registerTrend = ref<DataProductAxisChartVO>({ categories: [], series: [] });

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
  const res = await getProductSourcePie({});
  sourceDistribution.value = Array.isArray(res?.data) ? res.data : [];
};

/** 加载产品格式柱状图 */
const loadProductFormat = async (range?: AnalysisDateRangeValue) => {
  const res = await getProductFormatBar(buildQuery(range));
  productFormat.value = adaptBarChartVO(res?.data);
};

/** 加载登记趋势折线图 */
const loadRegisterTrend = async (range?: AnalysisDateRangeValue) => {
  const res = await getProductRegisterLine(buildQuery(range));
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

/** 产品格式时间范围变更（起止齐全才请求） */
const handleFormatRangeChange = async (range: AnalysisDateRangeValue) => {
  if (!range?.startDate || !range?.endDate) return;
  await loadProductFormat(range);
};

/** 登记趋势时间范围变更（起止齐全才请求） */
const handleTrendRangeChange = async (range: AnalysisDateRangeValue) => {
  if (!range?.startDate || !range?.endDate) return;
  await loadRegisterTrend(range);
};

/** 查看详情：跳转数据产品登记详情列表 */
const handleViewDetail = () => {
  router.push({ path: '/productRegisterDetail' });
};

onMounted(() => {
  loadAnalysisData();
});
</script>

<style lang="scss" scoped>
/**
 * 一屏铺满：上区约 414（545:1107≈1:2）、下区约 523
 */
.data-product-register-analysis {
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
  grid-template-columns: minmax(0, 545fr) minmax(0, 1107fr);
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
