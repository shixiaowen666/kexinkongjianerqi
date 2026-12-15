<!--
  标题：      index.vue
  功能：      统计分析管理
  说明：      数据产品统计分析展示、筛选和报表导出
  当前版本：   1.0
  开发信息：   Created by anran 2026-08-08
-->
<template>
  <div class="statisticalmanagement">
    <div class="analysis-top-panel">
      <!-- <div class="analysis-title">统计分析</div> -->
      <div class="analysis-top-bar">
        <div class="analysis-tab-nav">
          <button
            v-for="tab in tabs"
            :key="tab.name"
            type="button"
            class="analysis-tab-button"
            :class="{ 'is-active': activeTab === tab.name }"
            @click="activeTab = tab.name"
          >
            {{ tab.label }}
          </button>
        </div>
        <div class="analysis-actions">
          <div class="analysis-filter">
            <div class="analysis-quick-range">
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
            <span class="date-range-label">时间范围</span>
            <el-date-picker
              v-model="dateRange"
              class="query-date-picker"
              type="daterange"
              value-format="YYYY-MM-DD"
              format="YYYY/MM/DD"
              range-separator="-"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              clearable
              @change="handleDateRangeChange"
            />
          </div>
          <el-button class="export-button" type="primary" @click="exportExcel">
            <el-icon><Download /></el-icon>
            <span>导出 Excel</span>
          </el-button>
        </div>
      </div>
    </div>

    <div v-if="activeTab === 'product'" class="product-analysis">
      <StatisticsSummaryCards :items="summaryCards" />
      <StatisticsChartGrid :charts="charts" />
    </div>

    <TradeAnalysisPanel v-else-if="activeTab === 'trade'" :data="tradeStatistics" />

    <MerchantAnalysisPanel v-else-if="activeTab === 'merchant'" :data="merchantStatistics" />

    <div v-else class="tab-placeholder">
      <el-icon><DataAnalysis /></el-icon>
      <span>{{ activeTab === 'trade' ? '交易分析' : '数商分析' }}功能建设中</span>
    </div>
  </div>
</template>

<script lang="ts" setup name="Statisticalmanagement">
import { computed, onMounted, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { Box, CollectionTag, DataAnalysis, Download, OfficeBuilding, UserFilled } from '@element-plus/icons-vue';
import FileSaver from 'file-saver';
import {
  exportMerchantStatistics,
  exportProductStatistics,
  exportTradeStatistics,
  getMerchantStatistics,
  getProductStatistics,
  getTradeStatistics
} from '@/api/dataTrade/statisticalmanagement';
import type { MerchantStatisticsVo, ProductStatisticsVo, StatisticsQuery, TradeStatisticsVo } from '@/api/dataTrade/statisticalmanagement/types';
// 统计分析子面板与通用展示组件。
import MerchantAnalysisPanel from './components/MerchantAnalysisPanel.vue';
import StatisticsChartGrid, { type StatisticsChartCardItem } from './components/StatisticsChartGrid.vue';
import StatisticsSummaryCards, { type StatisticsSummaryItem } from './components/StatisticsSummaryCards.vue';
import TradeAnalysisPanel from './components/TradeAnalysisPanel.vue';

// 分析页签名称类型。
type TabName = 'product' | 'trade' | 'merchant';

// 时间范围快捷选项及当前页面筛选状态。
const periodOptions = ['近 1 月', '近 3 月', '近 1 年'];
// 当前选中的快捷时间范围。
const activePeriod = ref('近 3 月');

// 格式化本地日期，避免 UTC 转换导致统计日期偏移。
const formatDate = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// 根据快捷时间范围生成日期选择器和接口共用的起止日期。
const getPeriodDateRange = (period: string): string[] => {
  const endDate = new Date();
  const startDate = new Date(endDate);
  const months = period === '近 3 月' ? 3 : period === '近 1 年' ? 12 : 1;
  startDate.setMonth(startDate.getMonth() - months);
  return [formatDate(startDate), formatDate(endDate)];
};

// 自定义日期范围，初始值与默认快捷时间范围保持一致。
const dateRange = ref<string[] | null>(getPeriodDateRange(activePeriod.value));
// 当前激活的分析页签。
const activeTab = ref<TabName>('product');
// 三类分析接口返回的数据状态。
const productStatistics = ref<ProductStatisticsVo>({});
const tradeStatistics = ref<TradeStatisticsVo>({});
const merchantStatistics = ref<MerchantStatisticsVo>({});

// 顶部分析页签配置。
const tabs = [
  { label: '产品分析', name: 'product' as const },
  { label: '交易分析', name: 'trade' as const },
  { label: '数商分析', name: 'merchant' as const }
];

// 产品分析摘要卡片数据，接口未返回数值时展示 0。
const summaryCards = computed<StatisticsSummaryItem[]>(() => [
  { label: '产品总量', value: productStatistics.value.productTotal ?? 0, color: '#4c78a8', icon: Box },
  { label: '产品类别', value: productStatistics.value.productCategoryCount ?? 0, color: '#7839e8', icon: CollectionTag },
  { label: '覆盖行业', value: productStatistics.value.industryCount ?? 0, color: '#0a9a77', icon: OfficeBuilding },
  { label: '参与数商', value: productStatistics.value.merchantCount ?? 0, color: '#e83d99', icon: UserFilled }
]);

// 产品分析图表配置，统一由图表组件根据字段名渲染。
const charts = computed<StatisticsChartCardItem[]>(() => [
  {
    title: '行业产品数量',
    type: 'bar',
    color: '#76b1f3',
    data: productStatistics.value.industryDistribution ?? [],
    categoryKey: 'name',
    valueKey: 'value',
    showLabel: false
  },
  {
    title: '区域产品数量',
    type: 'bar',
    color: '#61d9c6',
    data: productStatistics.value.regionDistribution ?? [],
    categoryKey: 'name',
    valueKey: 'value',
    showLabel: false
  },
  {
    title: '产品上架排行',
    type: 'horizontalBar',
    color: '#177fff',
    data: productStatistics.value.merchantRankList ?? [],
    categoryKey: 'merchantName',
    valueKey: 'productCount',
    showLabel: false
  },
  {
    title: '产品类型分布',
    type: 'donut',
    colors: ['#A0BCE8', '#FFE999', '#95A4FC', '#7DBBFF', '#B899EB', '#71DD8C', '#177FFF', '#FF8585'],
    data: productStatistics.value.productTypeDistribution ?? [],
    categoryKey: 'name',
    valueKey: 'value'
  }
]);

// 将当前日期范围转换为统计接口查询参数。
const getStatisticsQuery = (): StatisticsQuery => {
  const [startDate, endDate] = dateRange.value ?? [];
  return { startDate, endDate };
};

// 查询参数键用于监听筛选变化，避免直接监听对象产生重复请求。
const statisticsQueryKey = computed(() => {
  const query = getStatisticsQuery();
  return `${query.startDate}-${query.endDate}`;
});

// 并行加载三类统计数据，单个接口失败不影响其他面板展示。
const loadStatistics = async () => {
  const query = getStatisticsQuery();
  const [productResult, tradeResult, merchantResult] = await Promise.allSettled([
    getProductStatistics(query),
    getTradeStatistics(query),
    getMerchantStatistics(query)
  ]);

  if (productResult.status === 'fulfilled') {
    productStatistics.value = productResult.value.data ?? {};
  } else {
    ElMessage.error('获取产品分析统计失败');
  }
  if (tradeResult.status === 'fulfilled') {
    tradeStatistics.value = tradeResult.value.data ?? {};
  } else {
    ElMessage.error('获取交易分析统计失败');
  }
  if (merchantResult.status === 'fulfilled') {
    merchantStatistics.value = merchantResult.value.data ?? {};
  } else {
    ElMessage.error('获取数商分析统计失败');
  }
};

// 选择快捷时间时回填对应的日期范围。
const selectPeriod = (period: string) => {
  activePeriod.value = period;
  dateRange.value = getPeriodDateRange(period);
};

// 选择自定义日期后取消快捷时间的选中状态。
const handleDateRangeChange = () => {
  activePeriod.value = '';
};

// 按当前分析页签导出对应统计报表。
const exportExcel = async () => {
  try {
    const exporters = {
      product: exportProductStatistics,
      trade: exportTradeStatistics,
      merchant: exportMerchantStatistics
    };
    const blob = await exporters[activeTab.value](getStatisticsQuery());
    FileSaver.saveAs(blob, `统计分析-${activeTab.value}-${activePeriod.value || '自定义时间'}.xlsx`);
    ElMessage.success('统计数据已导出');
  } catch {
    ElMessage.error('导出失败，请稍后重试');
  }
};

// 筛选条件变化时重新加载统计数据，页面首次挂载时主动加载一次。
watch(statisticsQueryKey, loadStatistics);

onMounted(loadStatistics);
</script>

<style lang="scss" scoped>
.statisticalmanagement {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  padding: 0 12px 12px;
  overflow-y: auto;
  background: #f5f6f8;
}

.analysis-top-panel {
  margin-bottom: 8px;
}

.analysis-title {
  margin: 10px 0;
  color: #177fff;
  font-size: 26px;
  font-weight: 700;
  line-height: 26px;
}

.analysis-top-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 40px;
}

.analysis-tab-nav {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  padding: 2px;
  background: #e6f1ff;
  border-radius: 4px;
}

.analysis-tab-button {
  min-width: 104px;
  height: 28px;
  padding: 0 16px;
  color: #5e6b7c;
  font-size: 14px;
  font-weight: 500;
  background: transparent;
  border: 0;
  border-radius: 3px;
  cursor: pointer;
  transition: all 0.2s ease;

  &.is-active {
    color: #177fff;
    font-weight: 600;
    background: #fff;
    box-shadow: 0 1px 2px rgb(27 52 84 / 6%);
  }
}

.analysis-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  min-width: 0;
}

.analysis-filter {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.analysis-quick-range {
  display: inline-flex;
  gap: 8px;
}

.period-button {
  min-width: 72px;
  height: 32px;
  padding: 0 16px;
  color: #999;
  font-size: 14px;
  background: #fff;
  border: 0;
  border-radius: 4px;
  cursor: pointer;

  &.is-active {
    color: #fff;
    background: #177fff;
  }
}

.date-range-label {
  margin-left: 4px;
  color: #333;
  font-size: 14px;
}

.analysis-filter :deep(.el-date-editor.query-date-picker) {
  width: 240px !important;
  height: 32px !important;
  min-height: 32px !important;
  max-height: 32px !important;
  padding: 0 10px;
  border-radius: 4px !important;
  background: #fff !important;
  box-shadow: none !important;
  --el-component-size: 32px;
  --el-date-editor-daterange-width: 240px !important;

  .el-range-input,
  .el-range-separator,
  .el-range__icon,
  .el-range__close-icon {
    height: 30px;
    line-height: 30px;
  }
}

.export-button {
  min-width: 86px;
  height: 32px !important;
  min-height: 32px !important;
  max-height: 32px !important;
  padding: 0 12px;
  color: #fff;
  font-size: 16px;
  background: #177fff;
  border-color: #177fff;
  border-radius: 4px;
  --el-component-size: 32px;
}

.product-analysis {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
}

.tab-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 1;
  gap: 8px;
  color: #8798aa;
  background: #fff;
  border-radius: 11px;
}

@media (max-width: 900px) {
  .statisticalmanagement {
    overflow: auto;
  }

  .analysis-top-bar {
    align-items: flex-start;
    flex-direction: column;
  }

  .analysis-actions {
    justify-content: space-between;
    width: 100%;
  }
}

@media (max-width: 640px) {
  .statisticalmanagement {
    padding: 12px;
  }
  .analysis-actions,
  .analysis-filter {
    flex-wrap: wrap;
  }

  .analysis-tab-nav {
    width: 100%;
  }

  .analysis-tab-button {
    flex: 1;
    min-width: 0;
  }
}
</style>
