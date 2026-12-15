<!--
  标题：      index.vue
  功能：      需求审核
  说明：      平台管理后台需求审核列表，包含多条件筛选、列表分页、状态展示、详情/审核操作
  当前版本：   1.0
  创建信息：   Created by anran on 2026-07-21
  修改记录：
  修改人：       anran
    - 2026-07-24：补充页面接口调用说明
  修改人：        郭旭东
    - 2026-08-14：查询区改用 PageQueryForm
 修改人：        anran
    - 2026-09-16：查询区与列表「审核状态」改用字典 wf_business_status，状态回显改用公共 list-status-tone 色阶
   修改人：        沈鑫
    - 2026-10-23：新增批量审核（通用组件 BatchAudit），列表支持多选，仅审核中（canAudit）的数据可选
    - 2026-10-27：批量审核组件迁入公共包 @trustspace/components，导入改为统一包入口
-->
<template>
  <div class="list-page">
    <PageQueryForm
      ref="queryFormRef"
      :model="queryParams"
      :fields="queryFields"
      :loading="loading"
      label-width="82px"
      reset-button-type="primary"
      :reset-fields-on-reset="false"
      @search="handleSearch"
      @reset="handleReset"
    />

    <PageDataTable
      ref="batchTableRef"
      :data="tableList"
      :columns="tableColumns"
      row-key="auditNo"
      :total="total"
      v-model:page="queryParams.pageNum"
      v-model:limit="queryParams.pageSize"
      :loading="loading"
      table-class="demand-audit-table"
      @pagination="changePage"
      @selection-change="handleBatchSelectionChange"
    >
      <template #toolbar>
        <BatchAuditButton v-hasPermi="['trade:demand:adminAudit']" :count="batchSelectedCount" item-name="需求" @click="openBatchAudit" />
      </template>
      <template #column-productType="{ row }">
        <span>{{ getOptionLabel(row.productType, product_type) }}</span>
      </template>
      <template #column-industryCatId="{ row }">
        {{ getOptionLabel(row.industryCatId, industryOptions) }}
      </template>
      <template #column-flowAuditStatus="{ row }"><dict-tag :options="wf_business_status" :value="row.flowAuditStatus" /></template>
      <template #column-auditTypeName="{ row }">
        <span>{{ row.auditTypeName || getAuditTypeLabel(row.auditType) }}</span>
      </template>
      <template #actions="{ row }">
        <el-button v-hasPermi="['trade:demand:detail']" type="primary" link @click="openDetail(row)">详情</el-button>
        <el-button v-if="row.canAudit === true" v-hasPermi="['trade:demand:adminAudit']" type="primary" link @click="openAudit(row)">
          审核
        </el-button>
      </template>
    </PageDataTable>

    <BatchAuditDialog
      v-model="batchDialogVisible"
      :rows="batchSelectedRows"
      :columns="batchAuditColumns"
      :loading="batchSubmitting"
      row-key="auditNo"
      @confirm="handleBatchConfirm"
    />
  </div>
</template>

<script lang="ts" setup name="DataTradeDemandAudit">
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs, type ComponentInternalInstance, type Ref } from 'vue';
import PageDataTable from '@/components/PageDataTable/index.vue';
import type { PageTableColumn } from '@/components/PageDataTable/types';
import { BatchAuditButton, BatchAuditDialog, useBatchAudit } from '@trustspace/components';
import type { BatchAuditColumn } from '@trustspace/components';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';
import { listIndustryCategory } from '@/api/industryCategory';
/**
 * 接口调用说明：
 * 1. listDemandAudit：平台管理后台审核分页列表
 * 2. listIndustryCategory：行业分类树
 * 3. 详情页 demandDetail -> auditCommonDemand / auditDownDemand / auditUpDemand / auditResponsePlan
 */
import { listDemandAudit, batchAuditDemand, type DemandAuditListQuery, type DemandAuditResponseItem } from '@/api/dataTrade/demandAudit';
import type { IndustryCategoryOption } from '@/components/IndustryCategorySidebar/types';
import { extractIndustryCategoryRows, flattenIndustryCategoryTree, transformIndustryCategoryTree } from '@/components/IndustryCategorySidebar/utils';

interface DictOption {
  label: string;
  value: string | number;
}

interface QueryParam {
  auditNo: string;
  demandNo: string;
  demandTitle: string;
  productType: string;
  industryCatId: string;
  auditType: string;
  flowAuditResult: string;
  createTime: string[];
  pageNum: number;
  pageSize: number;
}

const auditTypeOptions: Array<{ label: string; value: string }> = [
  { label: '需求发布审核', value: 'common' },
  { label: '需求下架审核', value: 'down' },
  { label: '需求上架审核', value: 'up' },
  { label: '响应方案审核', value: 'evaluate' }
];

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { product_type, wf_business_status } = toRefs<any>(proxy?.useDict('product_type', 'wf_business_status'));

const router = useRouter();

// 查询表单默认值。
const initQuery = (): QueryParam => ({
  auditNo: '',
  demandNo: '',
  demandTitle: '',
  productType: '',
  industryCatId: '',
  auditType: '',
  flowAuditResult: '',
  createTime: [],
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive<QueryParam>(initQuery());
const queryFormRef = ref<InstanceType<typeof PageQueryForm>>();
const tableList = ref<DemandAuditResponseItem[]>([]);
const total = ref(0);
const loading = ref(false);
const industryOptions = ref<IndustryCategoryOption[]>([]);

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'auditNo', label: '审核单号', type: 'input', placeholder: '请输入审核单号' },
  { prop: 'demandNo', label: '需求编号', type: 'input', placeholder: '请输入需求编号' },
  { prop: 'demandTitle', label: '需求标题', type: 'input', placeholder: '请输入需求标题' },
  { prop: 'productType', label: '产品类型', type: 'select', options: product_type.value || [], placeholder: '请选择产品类型' },
  { prop: 'industryCatId', label: '行业分类', type: 'select', options: industryOptions.value, placeholder: '请选择行业分类' },
  { prop: 'auditType', label: '审核类型', type: 'select', options: auditTypeOptions, placeholder: '请选择审核类型' },
  { prop: 'flowAuditResult', label: '审核状态', type: 'select', options: wf_business_status.value, placeholder: '请选择审核状态' },
  {
    prop: 'createTime',
    label: '创建时间',
    type: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  }
]);

/** 单元格空值占位：无值时统一显示「无」 */
const emptyPlaceholder = (value: unknown) => (value === undefined || value === null || value === '' ? '无' : String(value));

/** 批量审核：仅审核中（canAudit）的数据可被选中，提交成功后刷新列表 */
const {
  selectedRows: batchSelectedRows,
  selectedCount: batchSelectedCount,
  dialogVisible: batchDialogVisible,
  submitting: batchSubmitting,
  tableRef: batchTableRef,
  selectable: batchSelectable,
  handleSelectionChange: handleBatchSelectionChange,
  clearSelection,
  openBatchAudit,
  handleBatchConfirm
} = useBatchAudit({
  /** 批量提交：审核类型按业务项传递，支持一次提交混合审核类型 */
  submitFn: ({ rows, result, opinion }) =>
    batchAuditDemand({
      items: rows.map((row) => ({
        // 响应方案审核传响应ID，其余审核类型传需求ID
        businessId: row.auditType === 'evaluate' ? (row.responseId ?? row.demandId) : row.demandId,
        auditType: row.auditType,
        // 响应方案审核需要当前待办任务ID
        currentTaskId: row.currentTaskId
      })),
      auditResult: result === 'agree' ? 'pass' : 'back',
      remark: opinion
    }),
  onSuccess: () => loadTableData()
});

/** 批量审核弹窗预览列 */
const batchAuditColumns: BatchAuditColumn[] = [
  { prop: 'auditNo', label: '审核单号', minWidth: 150 },
  { prop: 'demandTitle', label: '需求标题', minWidth: 160 },
  { prop: 'productType', label: '产品类型', minWidth: 100, formatter: (row) => getOptionLabel(row.productType, product_type) },
  { prop: 'auditTypeName', label: '审核类型', minWidth: 120, formatter: (row) => row.auditTypeName || getAuditTypeLabel(row.auditType) }
];

const tableColumns: PageTableColumn[] = [
  { type: 'selection', label: '选择', width: 50, align: 'center', fixed: 'left', selectable: batchSelectable },
  { prop: 'auditNo', label: '审核单号', minWidth: 150, fixed: 'left', showOverflowTooltip: true, formatter: emptyPlaceholder },
  { prop: 'demandNo', label: '需求编号', minWidth: 150, showOverflowTooltip: true, formatter: emptyPlaceholder },
  { prop: 'demandTitle', label: '需求标题', minWidth: 180, showOverflowTooltip: true, formatter: emptyPlaceholder },
  { prop: 'productType', label: '产品类型', minWidth: 90, showOverflowTooltip: true, slot: 'column-productType' },
  { prop: 'industryCatId', label: '行业分类', minWidth: 150, showOverflowTooltip: true, slot: 'column-industryCatId' },
  {
    prop: 'auditTypeName',
    label: '审核类型',
    minWidth: 120,
    showOverflowTooltip: true,
    // auditTypeName 为空时回退用 auditType 映射字典文案，仍无值则显示「无」
    formatter: (value: any, row: any) => value || getAuditTypeLabel(row?.auditType)
  },
  { prop: 'flowAuditStatus', label: '审核状态', minWidth: 90, align: 'center', showOverflowTooltip: true, slot: 'column-flowAuditStatus' },
  { prop: 'currentFlowNode', label: '当前审核节点', minWidth: 150, showOverflowTooltip: true, formatter: emptyPlaceholder },
  { prop: 'createTime', label: '创建时间', width: 180, showOverflowTooltip: true, formatter: emptyPlaceholder },
  { label: '操作', width: 120, fixed: 'right', align: 'center', slot: 'actions' }
];

// 根据选项值返回展示文案，接口未返回时显示「无」。
const getOptionLabel = (value?: string | number, options?: DictOption[] | Ref<DictOption[]>) => {
  if (value === undefined || value === null || value === '') {
    return '无';
  }
  const optionList = Array.isArray(options) ? options : options?.value || [];
  const matched = optionList.find((item) => String(item.value) === String(value));
  return matched?.label || String(value);
};

const getAuditTypeLabel = (value?: string) => {
  return auditTypeOptions.find((item) => item.value === value)?.label || value || '无';
};

// 将表单字段转换为接口查询参数。
const buildQueryParams = (): DemandAuditListQuery => ({
  auditNo: queryParams.auditNo || undefined,
  demandNo: queryParams.demandNo,
  industryCatId: queryParams.industryCatId ? [queryParams.industryCatId] : undefined,
  demandTitle: queryParams.demandTitle,
  productType: queryParams.productType,
  auditType: queryParams.auditType,
  flowAuditResult: queryParams.flowAuditResult,
  startTime: queryParams.createTime?.[0] ? `${queryParams.createTime[0]} 00:00:00` : '',
  endTime: queryParams.createTime?.[1] ? `${queryParams.createTime[1]} 23:59:59` : '',
  pageNum: queryParams.pageNum,
  pageSize: queryParams.pageSize
});

// 加载列表数据。
const loadTableData = async () => {
  loading.value = true;
  try {
    const res = await listDemandAudit(buildQueryParams());
    tableList.value = res.rows || [];
    total.value = res.total || 0;
  } finally {
    loading.value = false;
  }
};

// 加载行业分类选项。
const loadIndustryOptions = async () => {
  try {
    const res = await listIndustryCategory();
    industryOptions.value = flattenIndustryCategoryTree(transformIndustryCategoryTree(extractIndustryCategoryRows(res)));
  } catch {
    industryOptions.value = [];
  }
};

// 是否响应方案审核：仅此时才透传响应ID。
const isResponsePlanAudit = (row: DemandAuditResponseItem) => row.auditType === 'evaluate' || row.auditTypeName === '响应方案审核';

// 打开详情页。
const openDetail = (row: DemandAuditResponseItem) => {
  router.push({
    path: `/dataTradeAuditDetail/demandAuditDetail/${row.demandId}`,
    query: {
      auditType: row.auditType || '',
      auditTypeName: row.auditTypeName || '',
      flowAuditStatus: row.flowAuditStatus || '',
      flowAuditStatusName: row.flowAuditStatusName || '',
      flowTaskId: row.currentTaskId || '',
      responseId: isResponsePlanAudit(row) ? row.responseId || '' : '',
      sourceType: row.sourceType || '',
      businessId: String(row.businessId)
    }
  });
};

// 打开审核页。
const openAudit = (row: DemandAuditResponseItem) => {
  router.push({
    path: `/dataTradeAuditDetail/demandAuditDetail/${row.demandId}`,
    query: {
      mode: 'audit',
      auditType: row.auditType || '',
      auditTypeName: row.auditTypeName || '',
      flowAuditStatus: row.flowAuditStatus || '',
      flowAuditStatusName: row.flowAuditStatusName || '',
      flowTaskId: row.currentTaskId || '',
      responseId: isResponsePlanAudit(row) ? row.responseId || '' : '',
      sourceType: row.sourceType || '',
      businessId: String(row.businessId)
    }
  });
};

// 执行查询。
const handleSearch = () => {
  queryParams.pageNum = 1;
  loadTableData();
};

// 重置查询条件。
const handleReset = () => {
  Object.assign(queryParams, initQuery());
  loadTableData();
};

// 切换分页：清空批量审核勾选后重新加载。
const changePage = () => {
  clearSelection();
  loadTableData();
};

onMounted(() => {
  loadIndustryOptions();
  loadTableData();
});
</script>

<style lang="scss" scoped>
.demand-audit-table {
  color: #334155;
  font-size: 14px;

  :deep(.el-table__header-wrapper th) {
    height: 44px;
    color: #111827;
    font-weight: 600;
    background: #fbfcfe;
    white-space: nowrap;
  }

  :deep(.el-table__row) {
    height: 44px;
  }

  :deep(.el-table__body-wrapper td) {
    white-space: nowrap;
  }
}
</style>
