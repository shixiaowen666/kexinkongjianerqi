<!--
  标题：         index.vue
  功能：         数据统计分析中心页面
  页面结构：     包含交付指标统计、交易数据分析、异常预警管理三个页签
  交付页签：     按快捷日期或自定义日期并行请求统计大盘和订单分页列表；切页仅刷新订单列表
  页签规则：     切回交付指标统计时刷新交付数据；每次切换后触发 resize，使 ECharts 重新计算尺寸
  详情跳转：     使用订单 orderId 进入详情，并在存在 buyerId 时透传查询参数
  当前版本：     1.1
  创建信息：     Created by anran on 2026-08-10
  修改记录：
  修改人：       anran
    - 2026-08-05：新增 15 条本地 mock 数据和分页展示
    - 2026-08-10：接入交付统计大盘与交付订单分页接口
    - 2026-08-10：补充页面注释
-->
<template>
  <div class="list-page statistics-page">
    <div class="analysis-top-panel">
      <div class="analysis-title">数据统计分析中心</div>
      <div class="analysis-top-bar">
        <div class="analysis-tab-nav">
          <button
            v-for="tab in tabOptions"
            :key="tab.name"
            type="button"
            class="analysis-tab-button"
            :class="{ 'is-active': activeTab === tab.name }"
            @click="switchTab(tab.name)"
          >
            {{ tab.label }}
          </button>
        </div>

        <div class="analysis-filter">
          <div class="analysis-quick-range">
            <button
              v-for="period in periodOptions"
              :key="period"
              type="button"
              class="period-button"
              :class="{ 'is-active': activePeriod === period }"
              @click="changePeriod(period)"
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
            format="YYYY-MM-DD"
            range-separator="-"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            clearable
            @change="changeDateRange"
          />
        </div>
      </div>
    </div>

    <div v-if="activeTab === 'delivery'" class="delivery-tab-panel">
      <DeliverySummaryCards :overview="overview" />

      <div class="chart-grid">
        <DeliveryTrendLineChart
          class="chart-span-1"
          title="交付订单数量趋势分析"
          :data="trendList"
          value-field="totalCount"
          :chart-height="320"
          color="#2f89f8"
          smooth
          area
          :show-point-label="false"
        />
        <DeliveryStatusPieChart class="chart-span-1" :data="failReasonList" :chart-height="320" />
        <DeliveryTrendLineChart
          class="chart-span-1"
          title="交付成功率趋势分析"
          :data="trendList"
          value-field="successRate"
          :chart-height="320"
          color="#2f89f8"
          smooth
          area
          percent
          :show-point-label="false"
        />
      </div>

      <div class="table-section">
        <el-card class="table-card" shadow="never">
          <div class="section-title">
            <span class="section-title-mark"></span>
            <span>交付订单明细</span>
          </div>

          <div class="table-scroll">
            <el-table
              :data="deliveryOrderList"
              :height="DELIVERY_TABLE_HEIGHT"
              class="delivery-table"
              row-key="orderId"
              border
              stripe
              table-layout="fixed"
            >
              <el-table-column prop="orderNo" label="订单编号" min-width="150" fixed="left" show-overflow-tooltip :formatter="emptyCellFormatter" />
              <el-table-column prop="productName" label="数据产品名称" min-width="240" show-overflow-tooltip :formatter="emptyCellFormatter" />
              <el-table-column prop="productId" label="数据产品标识" min-width="200" show-overflow-tooltip :formatter="emptyCellFormatter" />
              <el-table-column prop="sellerCompanyName" label="数据提供方" min-width="150" show-overflow-tooltip :formatter="emptyCellFormatter" />
              <el-table-column prop="buyerName" label="数据需求方" min-width="100" show-overflow-tooltip :formatter="emptyCellFormatter" />
              <el-table-column prop="contractNo" label="数字合约标识" min-width="290" show-overflow-tooltip :formatter="emptyCellFormatter" />
              <el-table-column label="交付方式" min-width="90" show-overflow-tooltip>
                <template #default="{ row }">
                  <span>{{ formatDeliveryMethod(row) || '无' }}</span>
                </template>
              </el-table-column>
              <el-table-column label="状态" min-width="110" show-overflow-tooltip>
                <template #default="{ row }">
                  <dict-tag :options="statistics_delivery_status" :value="row.deliveryStatus" />
                </template>
              </el-table-column>
              <el-table-column prop="updateTime" label="更新时间" min-width="180" show-overflow-tooltip :formatter="emptyCellFormatter" />
              <el-table-column label="操作" width="72" fixed="right" align="center">
                <template #default="{ row }">
                  <el-button type="primary" link @click="handleDetail(row)">详情</el-button>
                </template>
              </el-table-column>
            </el-table>
          </div>

          <pagination
            v-show="total > 0"
            v-model:page="queryParams.pageNum"
            v-model:limit="queryParams.pageSize"
            :total="total"
            @pagination="changePage"
          />
        </el-card>
      </div>
    </div>

    <TradeAnalysisPanel v-else-if="activeTab === 'trade'" :begin-time="queryParams.startTime" :end-time="queryParams.endTime" />

    <WarningAnalysisPanel v-else :start-time="queryParams.startTime" :end-time="queryParams.endTime" />
  </div>
</template>

<script lang="ts" setup name="StatisticsIndex">
import { getCurrentInstance, nextTick, onMounted, reactive, ref, toRefs } from 'vue';
import { ElMessage } from 'element-plus';
import { getDeliveryOrderList, getDeliveryStatistics } from '@/api/statisticsIndex';
import type {
  DeliveryOrderPageVO,
  DeliveryOrderQuery,
  DeliveryOverviewVO,
  DeliveryPieVO,
  DeliveryStatisticsQuery,
  DeliveryTrendVO
} from '@/api/statisticsIndex/types';
import { getDictLabel } from '@/utils/dict';
import DeliveryStatusPieChart from './components/DeliveryStatusPieChart.vue';
import DeliverySummaryCards from './components/DeliverySummaryCards.vue';
import DeliveryTrendLineChart from './components/DeliveryTrendLineChart.vue';
import TradeAnalysisPanel from './components/TradeAnalysisPanel.vue';
import WarningAnalysisPanel from './components/WarningAnalysisPanel.vue';

/** 组件实例代理，用于加载字典 */
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
/** 路由实例，用于进入交付订单详情。 */
const router = useRouter();
/** 字典选项：交付方式 / 交付状态（statistics_delivery_status，0 未开始交付 / 1 交付完成 / 2 交付中） */
const { delivery_type, statistics_delivery_status } = toRefs<any>(proxy?.useDict('delivery_type', 'statistics_delivery_status'));
/** 当前激活的统计分析标签 */
const activeTab = ref('delivery');
/** 当前快捷时间范围 */
const activePeriod = ref('近 3 月');
/** 顶部统计分析标签 */
const tabOptions = [
  { label: '交付指标统计', name: 'delivery' },
  { label: '交易数据分析', name: 'trade' },
  { label: '异常预警管理', name: 'warning' }
] as const;
/** 交付指标快捷时间选项 */
const periodOptions = ['近 1 月', '近 3 月', '近 1 年'] as const;
/** 表格固定高度：表头 30px + 10 行 × 45px，超出时表体区域滚动。 */
const DELIVERY_TABLE_HEIGHT = 30 + 10 * 45;
/** 格式化日期为接口要求的 yyyy-MM-dd */
const formatDate = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};
/** 根据快捷时间范围生成日期选择器和接口共用的起止日期 */
const getPeriodDateRange = (period: (typeof periodOptions)[number]): string[] => {
  const endDate = new Date();
  const startDate = new Date(endDate);
  const months = period === '近 3 月' ? 3 : period === '近 1 年' ? 12 : 1;
  startDate.setMonth(startDate.getMonth() - months);
  return [formatDate(startDate), formatDate(endDate)];
};
/** 自定义日期范围，初始值与默认快捷时间范围保持一致 */
const dateRange = ref<string[]>(getPeriodDateRange(activePeriod.value));
/** 交付统计概览 */
const overview = ref<DeliveryOverviewVO>();
/** 交付趋势数据 */
const trendList = ref<DeliveryTrendVO[]>([]);
/** 交付失败原因分布 */
const failReasonList = ref<DeliveryPieVO[]>([]);
/** 交付订单分页明细 */
const deliveryOrderList = ref<DeliveryOrderPageVO[]>([]);
/** 交付订单总数 */
const total = ref(0);
/** 交付订单分页查询参数 */
const queryParams = reactive<DeliveryOrderQuery>({
  pageNum: 1,
  pageSize: 10,
  startTime: dateRange.value[0],
  endTime: dateRange.value[1]
});

/** 使用 delivery_type 字典获取交付方式文本 */
const formatDeliveryMethod = (row: DeliveryOrderPageVO) => getDictLabel(row.deliveryMethod, delivery_type.value);

/** 单元格空值占位：接口未返回值时统一显示「无」 */
const emptyCellFormatter = (_row: unknown, _column: unknown, value: unknown) =>
  value === undefined || value === null || value === '' ? '无' : String(value);

/** 按当前日期和状态条件获取概览、趋势及失败原因分布。 */
const getStatistics = async () => {
  const statisticsQuery: DeliveryStatisticsQuery = {
    startTime: queryParams.startTime,
    endTime: queryParams.endTime,
    deliveryStatus: queryParams.deliveryStatus,
    orderStatus: queryParams.orderStatus
  };
  const res = await getDeliveryStatistics(statisticsQuery);
  overview.value = res.data.overview;
  trendList.value = res.data.trendList ?? [];
  failReasonList.value = res.data.failReasonList ?? [];
};

/** 按当前分页和筛选条件获取交付订单明细。 */
const getOrderList = async () => {
  const res = await getDeliveryOrderList(queryParams);
  deliveryOrderList.value = res.rows ?? [];
  total.value = res.total ?? 0;
};

/** 并行刷新交付统计大盘和订单分页列表。 */
const refreshDeliveryData = async () => {
  await Promise.all([getStatistics(), getOrderList()]);
};

/** 更新分页参数；切页不重复请求统计图表数据。 */
const changePage = ({ page, limit }: { page: number; limit: number }) => {
  queryParams.pageNum = page;
  queryParams.pageSize = limit;
  void getOrderList();
};

/** 应用快捷时间范围、重置页码，并在交付页签刷新数据。 */
const changePeriod = (period: (typeof periodOptions)[number]) => {
  activePeriod.value = period;
  dateRange.value = getPeriodDateRange(period);
  queryParams.startTime = dateRange.value[0];
  queryParams.endTime = dateRange.value[1];
  queryParams.pageNum = 1;
  if (activeTab.value === 'delivery') void refreshDeliveryData();
};

/** 应用自定义日期范围、取消快捷选中状态并重置页码。 */
const changeDateRange = () => {
  activePeriod.value = '';
  queryParams.startTime = dateRange.value?.[0];
  queryParams.endTime = dateRange.value?.[1];
  queryParams.pageNum = 1;
  if (activeTab.value === 'delivery') void refreshDeliveryData();
};

/** 页签内容完成渲染后通知 ECharts 重新计算可视区域尺寸。 */
const handleTabChange = () => {
  nextTick(() => {
    window.dispatchEvent(new Event('resize'));
  });
};

/** 切换统计页签；返回交付页签时同步刷新交付数据。 */
const switchTab = (tabName: string) => {
  activeTab.value = tabName;
  handleTabChange();
  if (tabName === 'delivery') void refreshDeliveryData();
};

/** 校验订单 id 后进入交付订单详情。 */
const handleDetail = (row: DeliveryOrderPageVO) => {
  if (!row.orderId) {
    ElMessage.warning('订单编号无效，无法查看详情');
    return;
  }
  router.push({
    path: `/statisticsOrderDetail/${row.orderId}`,
    query: row.buyerId ? { buyerId: row.buyerId } : undefined
  });
};

/** 页面首次挂载时加载默认近三个月的交付数据。 */
onMounted(() => {
  void refreshDeliveryData();
});
</script>

<style lang="scss" scoped>
.statistics-page {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  overflow-y: auto;
  padding: 0 12px 12px;
  background: #f5f6f8;
}

.analysis-top-panel {
  margin-bottom: 8px;
  border-radius: 0;
}

.analysis-top-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 40px;
}

.analysis-title {
  color: #177fff;
  font-size: 26px;
  margin: 10px 0;
  font-weight: 700;
  line-height: 26px;
}

.analysis-tab-nav {
  display: flex;
  align-items: center;
  min-width: 0;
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
    box-shadow: 0 1px 2px rgba(27, 52, 84, 0.06);
  }
}

.analysis-filter {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  min-height: 40px;
}

.analysis-quick-range {
  display: inline-flex;
  gap: 8px;
}

.period-button {
  min-width: 72px;
  height: 32px;
  padding: 0 16px;
  color: #999999;
  font-size: 14px;
  line-height: 30px;
  background: #ffffff;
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

.date-range-label {
  margin-left: 4px;
  color: #333333;
  font-size: 14px;
  line-height: 22px;
}

.analysis-filter :deep(.el-date-editor.query-date-picker) {
  flex: none;
  width: 240px !important;
  height: 32px !important;
  min-height: 32px !important;
  max-height: 32px !important;
  padding: 0 10px;
  border-radius: 4px !important;
  background: #ffffff !important;
  box-shadow: none !important;
  --el-component-size: 32px;
  --el-date-editor-daterange-width: 240px !important;

  .el-range-separator,
  .el-range__icon,
  .el-range__close-icon {
    color: #8c8c8c;
  }
}

.delivery-tab-panel {
  display: flex;
  flex-direction: column;
  flex: 0 0 auto;
  height: auto;
  min-height: auto;
}

.chart-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  grid-auto-rows: 380px;
  gap: 16px;
  min-width: 0;
  margin-bottom: 16px;
}

.chart-span-2 {
  grid-column: span 1;
  min-width: 0;
}

.chart-span-1 {
  grid-column: span 1;
  min-width: 0;
}

.chart-grid :deep(.chart-card) {
  height: 100%;
}

.section-title {
  display: flex;
  align-items: center;
  height: 24px;
  gap: 8px;
  margin: 0 0 8px;
  padding-left: 0;
  color: #303133;
  font-size: 16px;
  white-space: nowrap;
}

.section-title-mark {
  width: 3px;
  height: 14px;
  background: #2f80ed;
}

.tab-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 360px;
  color: #909399;
  background: #fff;
  border-radius: 8px;
}

.table-section {
  display: flex;
  flex: 0 0 auto;
  flex-direction: column;
  min-height: auto;
  overflow: visible;
}

.table-card {
  display: flex;
  flex: 0 0 auto;
  flex-direction: column;
  border: 0;
  border-radius: 2px;
}

.table-card :deep(.el-card__body) {
  display: flex;
  flex: 0 0 auto;
  flex-direction: column;
  min-height: auto;
  padding: 0;
}

.table-scroll {
  flex: 0 0 auto;
  min-height: auto;
  overflow: visible;
}

.delivery-table {
  width: 100%;
  color: #20252b;
  font-size: 12px;

  :deep(.el-table__header-wrapper th.el-table__cell) {
    height: 30px !important;
    padding: 0 !important;
    color: #253246;
    font-size: 10px;
    font-weight: 500;
    background: #f5f8fb;
  }

  :deep(.el-table__header-wrapper tr) {
    height: 30px !important;
  }

  :deep(.el-table__body-wrapper tr) {
    height: 45px !important;
  }

  :deep(.el-table__body-wrapper td.el-table__cell) {
    height: 45px !important;
    padding: 0 !important;
    border-bottom-color: #edf0f3;
  }

  :deep(.el-table__cell .cell) {
    height: 45px;
    padding: 0 12px;
    overflow: hidden;
    line-height: 45px;
    text-overflow: ellipsis;
    white-space: nowrap;
    word-break: normal;
  }

  :deep(.el-table__body td.el-table__cell > .cell.el-tooltip) {
    height: 45px !important;
    line-height: 45px !important;
  }

  :deep(.el-table__body tr:hover > td.el-table__cell) {
    background: #f7faff;
  }

  :deep(.el-table__body-wrapper),
  :deep(.el-scrollbar__wrap) {
    overflow: auto;
  }
}

@media (max-width: 1024px) {
  .chart-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .chart-span-2,
  .chart-span-1 {
    grid-column: span 1;
  }
}

@media (max-width: 640px) {
  .analysis-top-bar {
    flex-direction: column;
    align-items: stretch;
  }

  .analysis-tab-nav {
    flex-wrap: wrap;
  }

  .analysis-filter {
    justify-content: flex-start;
    flex-wrap: wrap;
  }

  .delivery-tab-panel {
    height: auto;
  }

  .chart-grid {
    grid-template-columns: 1fr;
  }
}
</style>
