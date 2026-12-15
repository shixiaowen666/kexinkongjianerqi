<!--
  标题：      index.vue
  功能：      连接器使用分析
  说明：      基础支撑平台-连接器管理-连接器使用分析，含顶部概览指标卡、
              使用趋势（折线图/柱状图切换）、连接器明细列表
  当前版本：   1.7
  开发信息：   Created by 曹奇虎 2026-08-03
  修改记录：
  修改人：        曹奇虎
    -  2026-08-03：新建页面骨架
    -  2026-08-07：按原型实现概览指标卡、使用趋势图表切换与连接器明细列表
    -  2026-08-07：概览区新增统计周期筛选（快捷周期 / 自定义起止时间，自定义优先且至少 7 天）
    -  2026-08-07：筛选区改为卡片承载，查询/重置按钮样式对齐列表页
    -  2026-08-07：使用趋势对接后端接口，按时间点数据转换为图表多系列结构
    -  2026-08-07：明细分页对接后端接口，随统计周期联动刷新，类型直接取后端 connectorTypeLabel
    -  2026-08-07：明细表格改为固定高度，表体区内滚，分页位置不随行数变化
    -  2026-08-10：快捷周期由 周/月/年 调整为 月/季/年（MONTH / QUARTER / YEAR）
    -  2026-08-17：统计周期切换由 el-radio-group 改为快捷时间按钮组（样式对齐告警总览页）
    -  2026-08-31：快捷周期选择后右侧日期筛选回显对应起止日期（仅回显，查询仍按 periodType；手动改日期进入自定义模式）
-->
<template>
  <!-- 分析页容器：全局 loading -->
  <div v-loading="loading" class="usage-analysis">
    <!-- 概览筛选：快捷周期与自定义起止时间二选一 -->
    <el-card class="panel-card" shadow="never">
      <div class="analysis-head">
        <div class="analysis-filter">
          <div class="period-quick-range">
            <button
              v-for="item in PERIOD_OPTIONS"
              :key="item.value"
              type="button"
              class="period-quick-btn"
              :class="{ 'is-active': periodType === item.value }"
              @click="handlePeriodChange(item.value)"
            >
              {{ item.label }}
            </button>
          </div>
          <el-date-picker
            v-model="dateRange"
            class="analysis-filter__date"
            type="daterange"
            value-format="YYYY-MM-DD"
            range-separator="-"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            @change="handleDateRangeChange"
          />
        </div>
      </div>
    </el-card>

    <!-- 顶部概览指标卡 -->
    <SummaryCards :data="summary" />

    <!-- 使用趋势：折线图 / 柱状图切换 -->
    <el-card class="panel-card echartsBox" shadow="never">
      <div class="panel-head">
        <div class="panel-titleNew">连接器使用趋势</div>
        <el-radio-group v-model="chartType">
          <el-radio-button value="line">折线图</el-radio-button>
          <el-radio-button value="bar">柱状图</el-radio-button>
        </el-radio-group>
      </div>
      <UsageTrendLineChart v-if="chartType === 'line'" :data="trendData" />
      <UsageTrendBarChart v-else :data="trendData" />
    </el-card>

    <!-- 连接器明细列表 -->
    <el-card class="panel-card" shadow="never">
      <div class="panel-head">
        <div class="panel-titleNew">连接器明细</div>
        <el-form :model="queryParams" class="detail-query" @submit.prevent>
          <el-form-item label="连接器名称">
            <el-input
              v-model="queryParams.connectorName"
              class="detail-query__input"
              clearable
              placeholder="请输入连接器名称"
              @clear="handleSearch"
              @keyup.enter="handleSearch"
            />
          </el-form-item>
        </el-form>
      </div>

      <el-table
        v-loading="detailLoading"
        :data="detailList"
        :height="DETAIL_TABLE_HEIGHT"
        border
        class="detail-table"
        row-key="connectorId"
        empty-text="暂无内容"
      >
        <el-table-column prop="connectorName" label="连接器名称" min-width="170" show-overflow-tooltip />
        <el-table-column prop="ownerIdentityName" label="接入主体名称" min-width="170" show-overflow-tooltip />
        <el-table-column prop="identityId" label="唯一标识编码" min-width="170" show-overflow-tooltip />
        <el-table-column prop="connectorType" label="连接器类型" min-width="140" align="center">
          <template #default="{ row }">{{ row.connectorTypeLabel || '-' }}</template>
        </el-table-column>
        <el-table-column prop="productRegisterCount" label="产品登记次数" min-width="130" align="center" />
        <el-table-column prop="productDeliveryCount" label="产品交付次数" min-width="130" align="center" />
        <el-table-column prop="avgDeliveryLatencyMs" label="平均交付耗时" min-width="130" align="center" />
      </el-table>

      <pagination
        v-show="total > 0"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        :total="total"
        @pagination="loadDetailList"
      />
    </el-card>
  </div>
</template>

<script lang="ts" setup name="UsageAnalysis">
import { onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { getConnectorUsageSummary, getConnectorUsageTrend, listConnectorUsageDetail } from '@/api/connector/usageAnalysis';
import type {
  ConnectorUsageAnalysisQuery,
  ConnectorUsageDetailQuery,
  ConnectorUsageDetailVO,
  ConnectorUsageSummaryVO,
  ConnectorUsageTrendPointVO,
  ConnectorUsageTrendVO,
  UsageAnalysisPeriodType,
  UsageTrendChartType
} from '@/api/connector/usageAnalysis/types';
import SummaryCards from './components/summaryCards.vue';
import UsageTrendBarChart from './components/usageTrendBarChart.vue';
import UsageTrendLineChart from './components/usageTrendLineChart.vue';

/** 快捷周期选项，对齐后端 periodType 取值，均从当前时刻往前推 */
const PERIOD_OPTIONS: { label: string; value: UsageAnalysisPeriodType }[] = [
  { label: '近1月', value: 'MONTH' },
  { label: '近3月', value: 'QUARTER' },
  { label: '近1年', value: 'YEAR' }
];
/** 默认快捷周期 */
const DEFAULT_PERIOD: UsageAnalysisPeriodType = 'QUARTER';
/** 自定义时间范围最小天数，后端约束 */
const MIN_CUSTOM_RANGE_DAYS = 7;
/** 一天的毫秒数，用于自定义范围跨度计算 */
const DAY_MS = 24 * 60 * 60 * 1000;
/** 明细表格固定高度：表头 44px + 10 行 × 44px，行数不足时不塌陷，超出时区内滚 */
const DETAIL_TABLE_HEIGHT = 44 + 10 * 44;
/** 趋势图系列配置：图例名称与后端数据点字段的对应关系 */
const TREND_SERIES_CONFIG: { name: string; field: keyof ConnectorUsageTrendPointVO }[] = [
  { name: '数据产品交付', field: 'productDeliveryCount' },
  { name: '数据产品登记', field: 'productRegisterCount' },
  { name: '数据资源登记', field: 'resourceRegisterCount' }
];

/** 看板区（概览 + 趋势）loading */
const loading = ref(false);
/** 明细表格 loading */
const detailLoading = ref(false);
/** 趋势图展示形态 */
const chartType = ref<UsageTrendChartType>('line');
/** 选中的快捷周期，选择自定义范围后置空 */
const periodType = ref<UsageAnalysisPeriodType | ''>(DEFAULT_PERIOD);
/** 自定义统计范围 [startTime, endTime]；快捷周期模式下为对应周期的日期回显 */
const dateRange = ref<[string, string] | null>(null);

/** 格式化日期为 YYYY-MM-DD（对齐日期组件 value-format） */
const formatDate = (date: Date) => {
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
};

/** 计算快捷周期对应的起止日期：从当前日期往前推，用于右侧日期筛选回显 */
const calcPeriodRange = (value: UsageAnalysisPeriodType): [string, string] => {
  const end = new Date();
  const start = new Date();
  if (value === 'QUARTER') {
    start.setMonth(start.getMonth() - 3);
  } else if (value === 'YEAR') {
    start.setFullYear(start.getFullYear() - 1);
  } else {
    start.setMonth(start.getMonth() - 1);
  }
  return [formatDate(start), formatDate(end)];
};

/** 顶部概览指标 */
const summary = ref<ConnectorUsageSummaryVO>();
/** 使用趋势数据，折线图与柱状图共用 */
const trendData = ref<ConnectorUsageTrendVO>({ months: [], series: [] });
/** 连接器明细列表 */
const detailList = ref<ConnectorUsageDetailVO[]>([]);
/** 明细总记录数 */
const total = ref(0);

/** 明细查询条件 */
const queryParams = reactive<ConnectorUsageDetailQuery>({
  pageNum: 1,
  pageSize: 10,
  connectorName: ''
});

/**
 * 组装概览与趋势查询条件
 * periodType 与 startTime/endTime 二选一：快捷周期优先按 periodType 查询，
 * 仅手动修改日期（自定义模式）时按起止日期查询
 */
const buildAnalysisQuery = (): ConnectorUsageAnalysisQuery => {
  if (periodType.value) return { periodType: periodType.value };
  const [startTime, endTime] = dateRange.value || [];
  if (startTime && endTime) return { startTime, endTime };
  return { periodType: DEFAULT_PERIOD };
};

/** 校验自定义时间范围是否满足大于 7 天的约束（仅自定义模式，快捷周期回显的日期无需校验） */
const validateCustomRange = () => {
  if (periodType.value) return true;
  const [startTime, endTime] = dateRange.value || [];
  if (!startTime || !endTime) return true;

  const days = (new Date(endTime).getTime() - new Date(startTime).getTime()) / DAY_MS;
  if (days <= MIN_CUSTOM_RANGE_DAYS) {
    ElMessage.warning(`自定义时间范围需大于 ${MIN_CUSTOM_RANGE_DAYS} 天`);
    return false;
  }
  return true;
};

/** 按当前时间范围查询：先校验自定义范围，再联动刷新概览与明细 */
const queryByCurrentRange = () => {
  if (!validateCustomRange()) return;
  reloadByPeriod();
};

/**
 * 后端按时间点返回的趋势数据转为图表所需的横轴 + 多系列结构
 * 近一月/近一季/自定义为 yyyy-MM-dd，近一年为 yyyy-MM，横轴直接使用 date
 */
const toTrendChartData = (points: ConnectorUsageTrendPointVO[]): ConnectorUsageTrendVO => ({
  months: points.map((item) => item.date || '-'),
  series: TREND_SERIES_CONFIG.map((config) => ({
    name: config.name,
    data: points.map((item) => Number(item[config.field]) || 0)
  }))
});

/** 加载概览指标与使用趋势 */
const loadAnalysisData = async () => {
  const query = buildAnalysisQuery();
  loading.value = true;
  try {
    const [summaryRes, trendRes] = await Promise.all([getConnectorUsageSummary(query), getConnectorUsageTrend(query)]);
    summary.value = summaryRes?.data;
    trendData.value = toTrendChartData(trendRes?.data || []);
  } catch (err) {
    console.error('加载连接器使用分析失败:', err);
    ElMessage.error('加载分析数据失败，请稍后重试');
  } finally {
    loading.value = false;
  }
};

/** 加载连接器明细列表，统计周期与概览保持一致 */
const loadDetailList = async () => {
  detailLoading.value = true;
  try {
    const res = await listConnectorUsageDetail({ ...queryParams, ...buildAnalysisQuery() });
    detailList.value = res?.rows || [];
    total.value = res?.total || 0;
  } catch (err) {
    console.error('加载连接器明细失败:', err);
    ElMessage.error('加载连接器明细失败，请稍后重试');
  } finally {
    detailLoading.value = false;
  }
};

/** 按连接器名称查询，重置到第一页 */
const handleSearch = () => {
  queryParams.pageNum = 1;
  loadDetailList();
};

/** 统计周期变化：概览、趋势、明细一并刷新，明细回到第一页 */
const reloadByPeriod = () => {
  loadAnalysisData();
  handleSearch();
};

/** 切换快捷周期：右侧日期筛选回显对应起止日期后立即查询（日期仅回显，查询仍按 periodType） */
const handlePeriodChange = (value: UsageAnalysisPeriodType) => {
  if (periodType.value === value) return;
  periodType.value = value;
  dateRange.value = calcPeriodRange(value);
  reloadByPeriod();
};

/** 自定义范围变化：有值时置空快捷周期（自定义优先），清空时回落默认周期并查询 */
const handleDateRangeChange = () => {
  if (dateRange.value?.length === 2) {
    periodType.value = '';
    queryByCurrentRange();
    return;
  }
  periodType.value = DEFAULT_PERIOD;
  dateRange.value = calcPeriodRange(DEFAULT_PERIOD);
  reloadByPeriod();
};

/** 挂载后回显默认周期日期并拉取看板与明细数据 */
onMounted(() => {
  dateRange.value = calcPeriodRange(DEFAULT_PERIOD);
  loadAnalysisData();
  loadDetailList();
});
</script>

<style lang="scss" scoped>
/* 分析页主容器：纵向排列、区块间距 */
.usage-analysis {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 100% !important;
  overflow-y: auto;
  box-sizing: border-box;
  padding: 0 12px 16px 16px;
}

/* 概览标题行：左侧标题，右侧统计周期筛选 */
.analysis-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}
.analysis-filter {
  display: flex;
  align-items: center;
  gap: 12px;
}

.analysis-filter__date {
  width: 320px;
}

/* 快捷周期按钮组：与告警总览页快捷时间样式一致，未选中项用浅灰底以适配白色卡片背景 */
.period-quick-range {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 8px;
}

.period-quick-btn {
  min-width: 72px;
  height: 32px;
  padding: 0 16px;
  color: #999999;
  font-size: 14px;
  line-height: 30px;
  background: #f5f7fa;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    color: #177fff;
  }

  &.is-active {
    color: #ffffff;
    background: #177fff;
  }
}

/* 通用面板卡片 */
.panel-card {
  border: none;
  border-radius: 12px;
  background: #fff;
}

/* 面板头部：标题 + 右侧操作区 */
.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 8px;
}

.panel-titleNew {
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 16px;
  color: #000000;
  line-height: 28px;
  text-align: left;
  font-weight: 600;
  text-transform: none;
}

/* 明细查询表单：单行内联，去掉底部间距 */
.detail-query {
  :deep(.el-form-item) {
    margin-bottom: 0;
  }
}

.detail-query__input {
  width: 220px;
}

/* 明细表格 */
.detail-table {
  color: #1f2937;
  font-size: 14px;

  :deep(.el-table__header-wrapper th) {
    height: 44px;
    color: #262626;
    font-weight: 600;
    background: #f2f2f2;
  }

  :deep(.el-table__row) {
    height: 44px;
  }
}

:deep(.el-card__body) {
  padding: 18px 20px 12px;
}
</style>
