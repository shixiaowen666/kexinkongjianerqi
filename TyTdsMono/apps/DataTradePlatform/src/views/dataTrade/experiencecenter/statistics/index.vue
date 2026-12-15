<!--
  标题：         体验统计管理
  功能：         体验中心统计分析看板
  说明：         展示体验次数、用户、反馈、评分及产品体验分布。
  当前版本：     1.0
  创建信息：     Created by anran on 2026-08-15
  修改记录：
    - 2026-09-11：图表、热门产品排行及评分分布无数据时展示空态图片（emptyEcharts + 暂无数据）
    - 2026-09-14：指标卡片图标右移并缩小展示；体验趋势 y 轴改为随数据自适应刻度
    - 2026-11-10：去掉页面上方大标题「体验统计分析」
-->
<template>
  <div class="experience-statistics">
    <header class="page-header">
      <div class="filter-bar">
        <div class="quick-range">
          <button
            v-for="period in periodOptions"
            :key="period"
            type="button"
            class="period-button"
            :class="{ 'is-active': activePeriod === period }"
            @click="selectPeriod(period)"
          >
            {{ period }}
          </button>
        </div>
        <span class="date-label">时间范围</span>
        <el-date-picker
          v-model="dateRange"
          class="date-picker"
          type="daterange"
          value-format="YYYY-MM-DD"
          format="YYYY-MM-DD"
          range-separator="-"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :clearable="false"
          @change="handleDateRangeChange"
        />
      </div>
    </header>

    <section class="summary-grid" aria-label="体验统计概览">
      <article v-for="item in summaryCards" :key="item.label" class="summary-card">
        <div>
          <strong>{{ item.value }}</strong>
          <span>{{ item.label }}</span>
        </div>
        <img class="summary-icon" :src="item.image" :alt="`${item.label}图标`" />
      </article>
    </section>

    <main class="dashboard-grid">
      <section class="panel trend-panel">
        <div class="panel-heading">
          <h2>体验趋势</h2>
          <span>单位: 次</span>
        </div>
        <div class="chart">
          <ChartEmpty v-if="!hasTrendData" />
          <div v-show="hasTrendData" ref="trendChartRef" class="trend-chart" />
        </div>
      </section>

      <section class="panel type-panel">
        <div class="panel-heading"><h2>产品类型体验占比</h2></div>
        <div class="chart">
          <ChartEmpty v-if="!hasTypeData" />
          <div v-show="hasTypeData" ref="typeChartRef" class="type-chart" />
        </div>
      </section>

      <section class="panel ranking-panel">
        <div class="panel-heading">
          <h2>热门体验产品 TOP 5</h2>
          <span>按体验次数排序</span>
        </div>
        <div v-if="!hasTopProducts" class="panel-empty">
          <ChartEmpty />
        </div>
        <div v-show="hasTopProducts" class="ranking-table">
          <div v-for="(item, index) in dashboardData.topProducts" :key="item.name" class="ranking-row">
            <span class="rank">{{ index + 1 }}</span>
            <span class="product-name">{{ item.name }}</span>
            <span class="merchant-name">{{ item.merchant }}</span>
            <strong>{{ item.count.toLocaleString() }}<em>次</em></strong>
          </div>
        </div>
      </section>

      <section class="panel score-panel">
        <div class="panel-heading">
          <h2>体验评分分布</h2>
          <span>基于 {{ feedbackTotal.toLocaleString() }} 条反馈</span>
        </div>
        <div v-if="!hasScoreData" class="panel-empty">
          <ChartEmpty />
        </div>
        <div v-show="hasScoreData" class="score-list">
          <div v-for="item in dashboardData.scoreDistribution" :key="item.score" class="score-row">
            <span class="score-label"
              ><el-icon><StarFilled /></el-icon>{{ item.score }}星</span
            >
            <div class="score-track"><span :style="{ width: `${item.percent}%`, backgroundColor: item.color }" /></div>
            <strong>{{ item.count.toLocaleString() }}</strong>
            <em>{{ item.percent }}%</em>
          </div>
        </div>
      </section>
    </main>
  </div>
</template>

<script lang="ts" setup name="ExperienceStatistics">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { StarFilled } from '@element-plus/icons-vue';
import * as echarts from 'echarts';
import {
  getExperienceHotProducts,
  getExperienceProductTypeStatistics,
  getExperienceRatingDistribution,
  getExperienceStatisticsSummary,
  getExperienceStatisticsTrend,
  type ExperienceStatisticsQuery
} from '@/api/dataTrade/experienceStatistics';
// 图表无数据空态组件。
import ChartEmpty from '@/components/ChartEmpty/index.vue';
import feedbackImage from '@/assets/images/pjfks.png';
import scoreImage from '@/assets/images/pjpf.png';
import experienceUserImage from '@/assets/images/tyyh.png';
import totalExperienceImage from '@/assets/images/ztycs.png';

type ExperienceStatisticsPeriod = '近 1 月' | '近 3 月' | '近 1 年';

interface ExperienceStatisticsData {
  summary: {
    experienceCount: number;
    userCount: number;
    feedbackCount: number;
    averageScore: number;
  };
  trend: Array<{ date: string; value: number }>;
  productTypes: Array<{ name: string; value: number }>;
  topProducts: Array<{ name: string; merchant: string; count: number }>;
  scoreDistribution: Array<{ score: number; count: number; percent: number; color: string }>;
}

// 时间范围快捷选项。
const periodOptions: ExperienceStatisticsPeriod[] = ['近 1 月', '近 3 月', '近 1 年'];
// 当前选中的快捷时间范围，选择自定义日期后为空。
const activePeriod = ref<ExperienceStatisticsPeriod | ''>('近 3 月');

// 格式化本地日期，避免 UTC 转换导致统计日期偏移。
const formatDate = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// 根据快捷时间范围生成日期选择器和接口共用的起止日期。
const getPeriodDateRange = (period: ExperienceStatisticsPeriod): string[] => {
  const endDate = new Date();
  const startDate = new Date(endDate);
  const months = period === '近 3 月' ? 3 : period === '近 1 年' ? 12 : 1;
  startDate.setMonth(startDate.getMonth() - months);
  return [formatDate(startDate), formatDate(endDate)];
};

// 自定义日期范围，初始值与默认快捷时间范围保持一致。
const dateRange = ref<string[]>(getPeriodDateRange(activePeriod.value));
// 体验趋势和产品类型图表的挂载节点。
const trendChartRef = ref<HTMLDivElement>();
const typeChartRef = ref<HTMLDivElement>();
// ECharts 实例，在组件卸载时统一销毁。
let trendChart: echarts.ECharts | undefined;
let typeChart: echarts.ECharts | undefined;
// 监听图表容器尺寸变化，保证面板伸缩后图表同步重绘。
let resizeObserver: ResizeObserver | undefined;

// 接口数据映射后的看板状态。
const dashboardData = ref<ExperienceStatisticsData>({
  summary: { experienceCount: 0, userCount: 0, feedbackCount: 0, averageScore: 0 },
  trend: [],
  productTypes: [],
  topProducts: [],
  scoreDistribution: []
});
let requestSequence = 0;
let isUnmounted = false;
// 体验趋势有可绘制数据时展示图表，否则展示空态。
const hasTrendData = computed(() => dashboardData.value.trend.some((item) => item.value > 0));
// 产品类型占比有可绘制数据时展示图表，否则展示空态。
const hasTypeData = computed(() => dashboardData.value.productTypes.some((item) => item.value > 0));
// 热门体验产品有数据时展示排行列表，否则展示空态。
const hasTopProducts = computed(() => dashboardData.value.topProducts.length > 0);
// 评分分布列表的反馈总数。
const feedbackTotal = computed(() => dashboardData.value.scoreDistribution.reduce((total, item) => total + item.count, 0));
// 存在反馈数据时展示评分分布进度条，否则展示空态。
const hasScoreData = computed(() => feedbackTotal.value > 0);
// 顶部统计卡片展示数据及本地图标资源。
const summaryCards = computed(() => [
  { label: '总体体验次数', value: dashboardData.value.summary.experienceCount.toLocaleString(), image: totalExperienceImage },
  { label: '体验用户', value: dashboardData.value.summary.userCount.toLocaleString(), image: experienceUserImage },
  {
    label: '评价反馈数',
    value: dashboardData.value.summary.feedbackCount.toLocaleString(),
    image: feedbackImage
  },
  { label: '平均评分', value: dashboardData.value.summary.averageScore, image: scoreImage }
]);

// 选择快捷时间范围并回填对应的日期范围。
const selectPeriod = (period: ExperienceStatisticsPeriod) => {
  activePeriod.value = period;
  dateRange.value = getPeriodDateRange(period);
};

// 选择自定义日期后取消快捷时间范围的选中状态。
const handleDateRangeChange = () => {
  activePeriod.value = '';
};

// 根据当前筛选状态生成接口统计时间范围。
const getStatisticsQuery = (): ExperienceStatisticsQuery => {
  const [beginTime, endTime] = dateRange.value;
  return { beginTime, endTime };
};

const scoreColors = ['#2382f3', '#67d58d', '#61d5c7', '#91afe0', '#91afe0'];

// 并行加载五类体验统计，单个接口失败不影响其他区块显示。
const loadStatistics = async () => {
  const query = getStatisticsQuery();
  const currentRequest = ++requestSequence;
  const [summaryResult, trendResult, productTypeResult, hotProductsResult, ratingDistributionResult] = await Promise.allSettled([
    getExperienceStatisticsSummary(query),
    getExperienceStatisticsTrend(query),
    getExperienceProductTypeStatistics(query),
    getExperienceHotProducts(query),
    getExperienceRatingDistribution(query)
  ]);

  if (isUnmounted || currentRequest !== requestSequence) return;

  const nextData = { ...dashboardData.value };
  let hasFailedRequest = false;

  if (summaryResult.status === 'fulfilled') {
    const summary = summaryResult.value.data ?? {};
    nextData.summary = {
      experienceCount: summary.totalExperienceCount ?? 0,
      userCount: summary.experienceUserCount ?? 0,
      feedbackCount: summary.feedbackCount ?? 0,
      averageScore: summary.averageRating ?? 0
    };
  } else {
    hasFailedRequest = true;
  }
  if (trendResult.status === 'fulfilled') {
    nextData.trend = (trendResult.value.data ?? []).map((item) => ({ date: item.date ?? '', value: item.count ?? 0 }));
  } else {
    hasFailedRequest = true;
  }
  if (productTypeResult.status === 'fulfilled') {
    nextData.productTypes = (productTypeResult.value.data ?? []).map((item) => ({ name: item.name ?? '无', value: item.value ?? 0 }));
  } else {
    hasFailedRequest = true;
  }
  if (hotProductsResult.status === 'fulfilled') {
    nextData.topProducts = (hotProductsResult.value.data ?? []).map((item) => ({
      name: item.productName ?? '无',
      merchant: item.sellerName ?? '无',
      count: item.experienceCount ?? 0
    }));
  } else {
    hasFailedRequest = true;
  }
  if (ratingDistributionResult.status === 'fulfilled') {
    const ratingCounts = new Map((ratingDistributionResult.value.data ?? []).map((item) => [Number.parseInt(item.name ?? '', 10), item.value ?? 0]));
    const total = [...ratingCounts.values()].reduce((sum, count) => sum + count, 0);
    nextData.scoreDistribution = [5, 4, 3, 2, 1].map((score, index) => {
      const count = ratingCounts.get(score) ?? 0;
      return { score, count, percent: total ? Math.round((count / total) * 100) : 0, color: scoreColors[index] };
    });
  } else {
    hasFailedRequest = true;
  }

  dashboardData.value = nextData;
  if (hasFailedRequest) ElMessage.error('获取体验统计数据失败');
};

// 根据当前统计数据初始化或刷新两个 ECharts 图表。
const renderCharts = async () => {
  await nextTick();

  // 体验趋势：无数据时不绘制图表，由空态插图代替。
  if (!hasTrendData.value) {
    trendChart?.clear();
  } else if (trendChartRef.value) {
    trendChart ??= echarts.init(trendChartRef.value);
    trendChart.setOption(
      {
        grid: { top: 28, right: 12, bottom: 32, left: 40 },
        tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
        xAxis: {
          type: 'category',
          data: dashboardData.value.trend.map((item) => item.date),
          axisTick: { show: false },
          axisLine: { lineStyle: { color: '#dfe6ef' } },
          axisLabel: { color: '#8491a5', fontSize: 10, margin: 14 }
        },
        yAxis: {
          type: 'value',
          minInterval: 1,
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: { color: '#9aa6b5', fontSize: 10 },
          splitLine: { lineStyle: { color: '#edf1f6', type: 'dashed' } }
        },
        series: [
          {
            type: 'bar',
            data: dashboardData.value.trend.map((item) => item.value),
            barWidth: 24,
            itemStyle: { color: '#72b4ef', borderRadius: [2, 2, 0, 0] }
          }
        ]
      },
      true
    );
  }

  // 产品类型体验占比：无数据时不绘制图表，由空态插图代替。
  if (!hasTypeData.value) {
    typeChart?.clear();
  } else if (typeChartRef.value) {
    typeChart ??= echarts.init(typeChartRef.value);
    typeChart.setOption(
      {
        tooltip: { trigger: 'item', formatter: '{b}: {d}%' },
        color: ['#A0BCE8', '#FFE999', '#95A4FC', '#7DBBFF', '#B899EB', '#71DD8C', '#177FFF', '#FF8585'],
        legend: {
          orient: 'vertical',
          right: '12%',
          top: 'middle',
          itemWidth: 8,
          itemHeight: 8,
          icon: 'circle',
          itemGap: 22,
          formatter: (name: string) => {
            const value = dashboardData.value.productTypes.find((item) => item.name === name)?.value ?? 0;
            return `{name|${name}}{value|${value}%}`;
          },
          textStyle: {
            color: '#4e5969',
            fontSize: 16,
            rich: {
              name: { width: 86, align: 'left' },
              value: { width: 45, align: 'right' }
            }
          }
        },
        series: [
          {
            type: 'pie',
            radius: ['39%', '64%'],
            center: ['36%', '52%'],
            label: { show: false },
            labelLine: { show: false },
            data: dashboardData.value.productTypes
          }
        ]
      },
      true
    );
  }
};

// 图表容器尺寸变化时重新计算绘制尺寸。
const resizeCharts = () => {
  trendChart?.resize();
  typeChart?.resize();
};

// 页面挂载后绘制图表并开始监听容器尺寸变化。
onMounted(() => {
  loadStatistics();
  renderCharts();
  resizeObserver = new ResizeObserver(resizeCharts);
  if (trendChartRef.value) resizeObserver.observe(trendChartRef.value);
  if (typeChartRef.value) resizeObserver.observe(typeChartRef.value);
});

// 切换时间范围后刷新统计数据和图表。
watch([activePeriod, dateRange], loadStatistics, { deep: true });
watch(dashboardData, renderCharts, { deep: true });

// 页面卸载时断开监听并释放图表实例。
onBeforeUnmount(() => {
  isUnmounted = true;
  resizeObserver?.disconnect();
  trendChart?.dispose();
  typeChart?.dispose();
});
</script>

<style lang="scss" scoped>
.experience-statistics {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  padding: 0 12px 12px;
  overflow-y: auto;
  background: #f5f6f8;
  color: #30343b;
}

.page-header {
  margin-bottom: 8px;
}

h2 {
  margin: 0;
  font-weight: 500;
}

.filter-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 40px;
}

.quick-range {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 8px;
}

.period-button {
  min-width: 72px;
  height: 32px;
  padding: 0 16px;
  color: #999;
  font-size: 14px;
  line-height: 30px;
  background: #fff;
  border: 0;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    color: #177fff;
  }

  &.is-active {
    color: #fff;
    background: #177fff;
  }
}

.date-label {
  margin-left: 4px;
  color: #333;
  font-size: 14px;
  line-height: 22px;
  white-space: nowrap;
}
.date-picker {
  width: 240px;
}
.filter-bar :deep(.el-date-editor.date-picker) {
  flex: none;
  width: 240px !important;
  height: 32px !important;
  min-height: 32px !important;
  max-height: 32px !important;
  padding: 0 10px;
  background: #fff !important;
  border-radius: 4px !important;
  box-shadow: none !important;
  --el-component-size: 32px;
  --el-date-editor-daterange-width: 240px !important;

  .el-range-separator,
  .el-range__icon,
  .el-range__close-icon {
    color: #8c8c8c;
  }
}
.filter-bar :deep(.el-range-input),
.filter-bar :deep(.el-range-separator) {
  font-size: 14px;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 16px;
}
.summary-card {
  position: relative;
  height: 140px;
  padding: 14px 28px;
  overflow: hidden;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgb(42 75 106 / 4%);
}
.summary-card strong {
  display: block;
  color: #303030;
  font-size: 32px;
  font-weight: 700;
  margin: 15px 0 0;
}
.summary-card span:not(.summary-icon) {
  display: block;
  margin-top: 6px;
  color: #3d4960;
  font-size: 16px;
  line-height: 18px;
}
.summary-icon {
  position: absolute;
  top: 42px;
  right: 20px;
  width: 56px;
  height: 56px;
  object-fit: contain;
}

.dashboard-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  grid-template-rows: repeat(2, 380px);
  gap: 16px;
}
.panel {
  display: flex;
  flex-direction: column;
  min-width: 0;
  height: 380px;
  padding: 11px 12px;
  background: #fff;
  border-radius: 8px;
}
.panel-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 24px;
}
h2 {
  position: relative;
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 16px;
  line-height: 24px;

  &::before {
    width: 3px;
    height: 14px;
    background: #1677ff;
    content: '';
  }
}
.panel-heading span {
  color: #9ba4b2;
  font-size: 16px;
}
.chart {
  flex: 1;
  min-height: 130px;
  margin-top: 3px;
}

.trend-chart,
.type-chart {
  width: 100%;
  height: 100%;
}

.panel-empty {
  display: flex;
  flex: 1;
  min-height: 0;
}

.ranking-table {
  display: grid;
  flex: 1;
  min-height: 0;
  grid-template-rows: repeat(5, minmax(0, 1fr));
  margin-top: 8px;
}
.ranking-row {
  display: grid;
  grid-template-columns: 32px minmax(0, 1.35fr) minmax(0, 1fr) 58px;
  align-items: center;
  min-height: 0;
  padding: 0 10px;
  font-size: 14px;
}
.ranking-row:nth-child(odd) {
  background: #f8fafc;
}
.rank {
  color: #5b6572;
}
.product-name,
.merchant-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.merchant-name {
  color: #5e6875;
}
.ranking-row strong {
  color: #2382f3;
  font-size: 14px;
  font-weight: 700;
  text-align: right;
}
.ranking-row strong em {
  color: #30343b;
  font-style: normal;
  font-weight: 400;
}

.score-list {
  display: grid;
  flex: 1;
  min-height: 0;
  grid-template-rows: repeat(5, minmax(0, 1fr));
  gap: 11px;
  margin-top: 14px;
  padding: 1px 4px 2px;
}
.score-row {
  display: grid;
  grid-template-columns: 48px minmax(80px, 1fr) 52px 44px;
  align-items: center;
  gap: 8px;
  font-size: 14px;
}
.score-label {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  color: #6e7783;
  white-space: nowrap;
}
.score-label .el-icon {
  color: #f3bc2f;
  font-size: 14px;
}
.score-track {
  height: 15px;
  overflow: hidden;
  background: #f3f6fa;
}
.score-track span {
  display: block;
  height: 100%;
}
.score-row strong {
  color: #2382f3;
  font-size: 14px;
  text-align: right;
}
.score-row em {
  color: #697484;
  font-size: 14px;
  font-style: normal;
  text-align: right;
}

@media (max-width: 900px) {
  .experience-statistics {
    overflow: auto;
  }

  .dashboard-grid {
    grid-template-columns: 1fr;
    grid-template-rows: none;
  }
}

@media (max-width: 640px) {
  .experience-statistics {
    padding: 10px;
  }
  .filter-bar {
    flex-wrap: wrap;
  }
  .date-label {
    margin-left: 0;
  }
  .summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
  .date-picker,
  .filter-bar :deep(.el-date-editor) {
    width: 100%;
  }
  .ranking-row {
    grid-template-columns: 24px minmax(0, 1fr) 68px;
    padding: 0 5px;
  }
  .merchant-name {
    display: none;
  }
}
</style>
