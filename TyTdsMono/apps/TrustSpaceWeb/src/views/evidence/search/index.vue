<!--
  标题：      index.vue
  功能：      存证检索与分析
  说明：      存证记录查询、状态展示及详情入口
  当前版本：   1.0
  开发信息：   Created by anran 2026-08-03
  修改记录：
  修改人：        anran
  修改时间：      2026-08-03
  修改内容：      按设计稿完成列表查询、筛选、分页及详情入口
  修改人：        anran
  修改时间：      2026-08-19
  修改内容：      整理页面状态、查询逻辑及详情跳转维护注释
  修改人：        anran
  修改时间：      2026-08-19
  修改内容：      补充入口页变量及函数维护注释
  修改人：        anran
  修改时间：      2026-09-16
  修改内容：      列表空单元格与空表格占位统一展示「无」
  修改人：        杨一良
  修改时间：      2026-09-17
  修改内容：      顶部筛选改为圆角白底卡片，与下方内容左右对齐
-->
<template>
  <div class="list-page evidence-search-page">
    <div class="filter-bar" aria-label="时间范围">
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
        v-model="dashboardDateRange"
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

    <EvidenceSummaryCards :items="summaryCards" />

    <div class="chart-grid">
      <EvidenceTypeBarChart class="chart-span-2" :data="typeDistribution" />
      <EvidenceStatusPieChart class="chart-span-1" :data="statusDistribution" />
      <EvidenceTrendLineChart class="chart-span-2" :data="monthlyTrend" />
    </div>

    <PageQueryForm
      ref="queryFormRef"
      :model="queryParams"
      :fields="queryFields"
      :loading="loading"
      label-width="110px"
      actions-inline
      :actions-col-span="6"
      :actions-row="2"
      :reset-fields-on-reset="false"
      @search="handleQuery"
      @reset="resetQuery"
    >
      <template #actions>
        <el-button icon="Refresh" type="primary" plain @click="resetQuery">重置</el-button>
        <el-button type="primary" icon="Search" :loading="loading" @click="handleQuery">查询</el-button>
      </template>
    </PageQueryForm>

    <div class="table-section">
      <el-card class="table-card" shadow="never">
        <el-table :data="tableList" :height="EVIDENCE_TABLE_HEIGHT" class="evidence-table" row-key="evId" border stripe v-loading="loading">
          <el-table-column type="index" label="序号" width="60" fixed="left" align="left" />
          <el-table-column
            prop="businessName"
            label="产品/资源/连接器/主体名称"
            min-width="210"
            align="left"
            show-overflow-tooltip
            :formatter="emptyTextFormatter"
          />
          <el-table-column label="关联对象" min-width="90" align="left" show-overflow-tooltip>
            <template #default="{ row }">{{ getDictLabel(row.evObjectType, evObjectTypeDict) }}</template>
          </el-table-column>
          <el-table-column prop="certNo" label="唯一标识码" min-width="180" align="left" show-overflow-tooltip :formatter="emptyTextFormatter" />
          <el-table-column prop="evSource" label="行业分类" min-width="270" align="left" show-overflow-tooltip :formatter="emptyTextFormatter" />
          <el-table-column label="最近一次存证类型" min-width="150" align="left" show-overflow-tooltip>
            <template #default="{ row }">{{ getDictLabel(row.evCertType, evCertTypeDict) }}</template>
          </el-table-column>
          <el-table-column prop="chainTime" label="存证时间" min-width="180" align="left" show-overflow-tooltip :formatter="emptyTextFormatter" />
          <!-- <el-table-column label="存证状态" min-width="110" align="center">
            <template #default="{ row }">{{ getDictLabel(row.status, auditStatusDict) }}</template>
          </el-table-column> -->
          <el-table-column label="操作" width="80" fixed="right" align="left">
            <template #default="{ row }">
              <el-button type="primary" link @click="openDetail(row)">详情</el-button>
            </template>
          </el-table-column>
        </el-table>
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
</template>

<script lang="ts" setup name="EvidenceSearch">
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs, type ComponentInternalInstance } from 'vue';
import { ElMessage } from 'element-plus';
import { useRouter } from 'vue-router';
import type { PageQueryFieldConfig } from '@trustspace/components';
import { PageQueryForm } from '@trustspace/components';
import { getEvDepositStatInfo, queryEvDepositMainList } from '@/api/evidence/lifecycle';
import type { EvDepositMainPageQuery, EvDepositMainVo, EvDepositStatInfoQuery, EvDepositStatVo, NameValueItem } from '@/api/evidence/lifecycle/types';
import { getDictLabel } from '@/utils/dict';
import evidenceTotalIcon from '@/assets/images/czzl.png';
import evidenceSuccessIcon from '@/assets/images/yxcz.png';
import evidenceFailedIcon from '@/assets/images/czsb.png';
import evidenceMonthIcon from '@/assets/images/byxz.png';
import EvidenceSummaryCards from './components/EvidenceSummaryCards.vue';
import EvidenceTypeBarChart from './components/EvidenceTypeBarChart.vue';
import EvidenceStatusPieChart from './components/EvidenceStatusPieChart.vue';
import EvidenceTrendLineChart from './components/EvidenceTrendLineChart.vue';

interface EvidenceQuery {
  /** 产品、资源、连接器或主体名称。 */
  businessName: string;
  /** 关联对象。 */
  evObjectType: string;
  /** 唯一标识码。 */
  certNo: string;
  /** 最近一次存证类型。 */
  evCertType: string;
  /** 申请时间范围。 */
  chainTime: string[];
  /** 当前页数。 */
  pageNum: number;
  /** 分页大小。 */
  pageSize: number;
}

/** 顶部可选的快捷统计时间范围。 */
const periodOptions = ['近 1 月', '近 3 月', '近 1 年'] as const;
/** 当前选中的快捷统计时间范围。 */
const activePeriod = ref('近 3 月');
/** 将日期格式化为统计接口要求的 YYYY-MM-DD。 */
const formatDate = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};
/** 根据快捷选项生成日期选择器和统计接口共用的起止日期。 */
const getPeriodDateRange = (period: (typeof periodOptions)[number]): string[] => {
  const endDate = new Date();
  const startDate = new Date(endDate);
  const months = period === '近 3 月' ? 3 : period === '近 1 年' ? 12 : 1;
  startDate.setMonth(startDate.getMonth() - months);
  return [formatDate(startDate), formatDate(endDate)];
};
/** 统计日期范围，初始值与默认快捷时间范围保持一致。 */
const dashboardDateRange = ref<string[]>(getPeriodDateRange('近 3 月'));
/** 表格固定高度：表头 40px + 10 行 × 48px，超出时表体区域滚动。 */
const EVIDENCE_TABLE_HEIGHT = 40 + 10 * 48;

/** 切换快捷时间范围并刷新统计数据。 */
const selectPeriod = (period: (typeof periodOptions)[number]) => {
  activePeriod.value = period;
  dashboardDateRange.value = getPeriodDateRange(period);
  loadStatInfo();
};

/** 清除快捷时间范围选中态并按自定义日期范围刷新统计数据。 */
const handleDateRangeChange = () => {
  activePeriod.value = '';
  loadStatInfo();
};

/** 当前组件实例，用于读取全局数据字典。 */
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
/** 关联对象、存证类型和审核状态的数据字典。 */
const {
  ev_object_type: evObjectTypeDict,
  ev_cert_type: evCertTypeDict,
  wf_business_status: auditStatusDict
} = toRefs<any>(proxy?.useDict('ev_object_type', 'ev_cert_type', 'wf_business_status'));
/** 查询表单使用的关联对象下拉选项。 */
const evObjectTypeOptions = computed(() => [{ label: '全部', value: '' }, ...(evObjectTypeDict.value || [])]);
/** 查询表单使用的最近一次存证类型下拉选项。 */
const latestEvidenceTypeOptions = computed(() => [{ label: '全部', value: '' }, ...(evCertTypeDict.value || [])]);

/** 查询表单配置。 */
const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'businessName', label: '产品/资源/连接器/主体名称', type: 'input', placeholder: '请输入产品/资源/连接器/主体名称', row: 1, span: 6 },
  { prop: 'evObjectType', label: '关联对象', type: 'select', options: evObjectTypeOptions.value, placeholder: '请选择关联对象', row: 1, span: 6 },
  { prop: 'certNo', label: '唯一标识码', type: 'input', placeholder: '请输入唯一标识码', row: 1, span: 6 },
  {
    prop: 'evCertType',
    label: '最近一次存证类型',
    type: 'select',
    options: latestEvidenceTypeOptions.value,
    placeholder: '请选择最近一次存证类型',
    row: 1,
    span: 6
  },
  {
    prop: 'chainTime',
    label: '申请时间',
    type: 'daterange',
    row: 2,
    span: 6,
    valueFormat: 'YYYY-MM-DD',
    format: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  }
]);

/** 查询表单实例，用于重置组件内部字段状态。 */
const queryFormRef = ref<InstanceType<typeof PageQueryForm>>();
/** 路由实例，用于跳转存证检索详情页。 */
const router = useRouter();
/** 列表与统计接口的加载状态。 */
const loading = ref(false);
/** 存证检索统计接口返回数据。 */
const statInfo = ref<EvDepositStatVo>({});
/** 当前页的存证检索列表数据。 */
const tableList = ref<EvDepositMainVo[]>([]);
/** 列表接口返回的总记录数。 */
const total = ref(0);
/** 当前查询条件和分页参数。 */
const queryParams = reactive<EvidenceQuery>({
  businessName: '',
  evObjectType: '',
  certNo: '',
  evCertType: '',
  chainTime: [],
  pageNum: 1,
  pageSize: 10
});

/** 将统计接口结果转换为顶部指标卡片数据。 */
const summaryCards = computed(() => {
  return [
    { label: '存证总量', value: statInfo.value.evDepositTotal ?? 0, icon: evidenceTotalIcon },
    { label: '有效存证', value: statInfo.value.successEvCount ?? 0, icon: evidenceMonthIcon },
    { label: '存证失败', value: statInfo.value.failedEvCount ?? 0, icon: evidenceFailedIcon },
    { label: '本月新增', value: statInfo.value.newEvCount ?? 0, icon: evidenceSuccessIcon }
  ];
});

/** 单元格空值统一展示为「无」；0 属于有效数值，不能当作空值处理。 */
const emptyTextFormatter = (_row: unknown, _column: unknown, cellValue: unknown) => {
  if (cellValue === null || cellValue === undefined || cellValue === '') {
    return '无';
  }
  return String(cellValue);
};

/** 存证类型分布图表数据。 */
const typeDistribution = computed<NameValueItem[]>(() => statInfo.value.evCertTypeList ?? []);
/** 存证状态分布图表数据。 */
const statusDistribution = computed<NameValueItem[]>(() => statInfo.value.evCertStatusList ?? []);
/** 近六个月存证趋势图表数据。 */
const monthlyTrend = computed<NameValueItem[]>(() => statInfo.value.evCertTrendList ?? []);

/** 将当前日期范围拆分为统计接口所需的开始和结束日期。 */
const buildStatInfoQuery = (): EvDepositStatInfoQuery => {
  const [startDate, endDate] = dashboardDateRange.value;
  if (startDate && endDate) {
    return { startDate, endDate };
  }

  return {};
};

/** 加载顶部统计与图表数据，失败时清空统计结果。 */
const loadStatInfo = async () => {
  try {
    const res = await getEvDepositStatInfo(buildStatInfoQuery());
    statInfo.value = res.data ?? {};
  } catch (error) {
    console.error('存证检索与分析统计信息加载失败：', error);
    statInfo.value = {};
  }
};

/** 将日期范围拆分为列表接口所需的开始和结束时间。 */
const buildListQuery = (): EvDepositMainPageQuery => {
  const [beginChainTime, endChainTime] = queryParams.chainTime;
  return {
    businessName: queryParams.businessName || undefined,
    evObjectType: queryParams.evObjectType || undefined,
    certNo: queryParams.certNo || undefined,
    evCertType: queryParams.evCertType || undefined,
    beginChainTime: beginChainTime || undefined,
    endChainTime: endChainTime || undefined,
    pageNum: queryParams.pageNum,
    pageSize: queryParams.pageSize
  };
};

/** 加载服务端分页列表，失败时清空旧数据。 */
const loadListData = async () => {
  loading.value = true;
  try {
    const res = await queryEvDepositMainList(buildListQuery());
    tableList.value = res.rows ?? [];
    total.value = res.total ?? 0;
  } catch (error) {
    console.error('存证检索列表加载失败：', error);
    tableList.value = [];
    total.value = 0;
    ElMessage.error('数据加载失败');
  } finally {
    loading.value = false;
  }
};

/** 执行查询并重置到第一页。 */
const handleQuery = async () => {
  queryParams.pageNum = 1;
  await loadListData();
};

/** 重置查询条件与分页参数后重新加载列表。 */
const resetQuery = async () => {
  queryFormRef.value?.resetFields();
  Object.assign(queryParams, {
    businessName: '',
    evObjectType: '',
    certNo: '',
    evCertType: '',
    chainTime: [],
    pageNum: 1,
    pageSize: 10
  });
  await loadListData();
};

/** 更新分页参数并加载对应页列表。 */
const changePage = ({ page, limit }: { page: number; limit: number }) => {
  queryParams.pageNum = page;
  queryParams.pageSize = limit;
  loadListData();
};

/** 使用与生命周期页一致的关联业务参数跳转独立详情页。 */
const openDetail = (row: EvDepositMainVo) => {
  if (!row.businessId) {
    ElMessage.error('关联业务主键不能为空');
    return;
  }
  router.push({
    path: '/evidenceSearchDetail',
    query: {
      businessId: row.businessId,
      evObjectType: row.evObjectType ?? ''
    }
  });
};

/** 页面初始化时加载统计信息和列表。 */
onMounted(() => {
  loadStatInfo();
  loadListData();
});
</script>

<style lang="scss" scoped>
.evidence-search-page {
  position: relative;
  overflow-y: auto;
}

.filter-bar {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 64px;
  margin-bottom: 16px;
  padding: 16px;
  background: #ffffff;
  border-radius: 12px;
  box-shadow: 0 4px 4px rgba(0, 0, 0, 0.06);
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
  background: #f5f7fa;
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
  margin-left: 8px;
  color: #606266;
  font-size: 14px;
  line-height: 22px;
  white-space: nowrap;
}

.date-picker {
  width: 280px;
}

.filter-bar :deep(.el-date-editor.date-picker) {
  flex: none;
  width: 280px !important;
  min-height: 32px !important;
  padding: 0 12px;
  background: #fff !important;
  border-radius: 4px !important;
  box-shadow: 0 0 0 1px #dcdfe6 inset !important;
  --el-date-editor-daterange-width: 280px !important;
}

.filter-bar :deep(.el-range-input),
.filter-bar :deep(.el-range-separator) {
  font-size: 14px;
}

.chart-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 16px;
}

.chart-span-2 {
  grid-column: span 1;
}

.chart-span-1 {
  grid-column: span 1;
}

.table-section {
  display: flex;
  flex: 0 0 auto;
  flex-direction: column;
  min-height: auto;
  position: relative;
  overflow: visible;
}

.table-card {
  border: 0;
  border-radius: 2px;
}

:deep(.query-card .query-form .el-form-item:not(.page-actions) .el-form-item__content) {
  flex: 1 1 auto;
  min-width: 0;
}

:deep(.query-card .query-form .query-item-width),
:deep(.query-card .query-form .query-item-width.el-input),
:deep(.query-card .query-form .query-item-width.el-select) {
  width: min(220px, 100%) !important;
  max-width: 100%;
}

:deep(.query-card .query-form .el-date-editor.query-date-picker) {
  width: 220px !important;
  max-width: 220px;
  flex-shrink: 0;
  --el-date-editor-width: 220px;
  --el-date-editor-daterange-width: 220px;
}

:deep(.evidence-table .el-table__header th) {
  height: 40px;
  color: #333;
  font-weight: 500;
  background: #f7f8fa;
}

:deep(.evidence-table .el-table__row td) {
  height: 48px;
}

:deep(.evidence-table .el-table__cell .cell) {
  white-space: nowrap;
}

:deep(.evidence-table .el-table__body-wrapper),
:deep(.evidence-table .el-scrollbar__wrap) {
  overflow: auto;
}

@media (max-width: 1200px) {
  .chart-grid {
    grid-template-columns: 1fr;
  }

  .chart-span-2,
  .chart-span-1 {
    grid-column: span 1;
  }
}

@media (max-width: 768px) {
  .filter-bar {
    flex-wrap: wrap;
  }

  .date-label {
    margin-left: 0;
  }

  .date-picker,
  .filter-bar :deep(.el-date-editor) {
    width: 100%;
  }

  .chart-grid {
    grid-template-columns: 1fr;
  }
}
</style>
