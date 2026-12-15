<!--
  标题：      index.vue
  功能：      体验产品审核
  说明：      平台管理后台体验产品审核列表，字段直接对应后端接口
  当前版本：   1.1
  开发信息：   Created by anran 2026-08-19
  修改记录：
  修改人：        anran
  修改时间：      2026-08-20
  修改内容：      对接接口
  修改人：        anran
  修改时间：      2026-08-31
  修改内容：      新增产品标签查询与列表字典显示
  修改人：        吴威振
  修改时间：      2026-09-15
  修改内容：      审核状态字典改为 wf_business_status；列表去掉「当前审核节点」
  修改人：        anran
  修改时间：      2026-09-15
  修改内容：      支持从路由 query 预填产品名称与审核类型，便于下架弹窗「去处理」跳转
  -  2026-10-22：检索框与列表「数据产品」改为「产品名称」
  修改人：        沈鑫
  -  2026-10-23：新增批量审核（通用组件 BatchAudit），列表支持多选，仅审核中（canAudit）的数据可选
  -  2026-10-27：批量审核组件迁入公共包 @trustspace/components，导入改为统一包入口
  -  2026-11-09：产品标签/行业分类插槽去掉多余 span 包裹，修复全局 .cell flex 样式导致超长文本被截断不显示省略号
-->
<template>
  <div class="list-page product-experience-review-page">
    <PageQueryForm
      :model="queryParams"
      :fields="queryFields"
      :loading="loading"
      label-width="82px"
      :reset-fields-on-reset="false"
      @search="handleSearch"
      @reset="handleReset"
    />

    <PageDataTable
      ref="batchTableRef"
      :data="tableData"
      :columns="tableColumns"
      row-key="approvalNo"
      :total="total"
      v-model:page="queryParams.pageNum"
      v-model:limit="queryParams.pageSize"
      :loading="loading"
      table-class="review-table"
      @pagination="changePage"
      @selection-change="handleBatchSelectionChange"
    >
      <template #toolbar>
        <BatchAuditButton :count="batchSelectedCount" item-name="产品" @click="openBatchAudit" />
      </template>
      <!-- 纯文本插槽不要包 <span>：全局样式仅对无子元素的 .cell 启用 text-overflow 省略号，包裹元素会导致超长文本被截断 -->
      <template #column-product-label="{ row }">{{ getOptionLabel(row.productLabel, product_label) }}</template>
      <template #column-industry="{ row }">{{ getOptionLabel(row.industry, industryOptions) }}</template>
      <template #column-approval-status="{ row }"><dict-tag :options="wf_business_status" :value="row.approvalStatus" /></template>
      <template #actions="{ row }">
        <el-button link type="primary" @click="openDetail(row, 'detail')">详情</el-button>
        <el-button v-if="row.canAudit" link type="primary" @click="openDetail(row, 'audit')">审核</el-button>
      </template>
    </PageDataTable>

    <BatchAuditDialog
      v-model="batchDialogVisible"
      :rows="batchSelectedRows"
      :columns="batchAuditColumns"
      :loading="batchSubmitting"
      row-key="approvalNo"
      @confirm="handleBatchConfirm"
    />
  </div>
</template>

<script lang="ts" setup name="ProductExperienceReview">
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { ElMessage } from 'element-plus';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';
import PageDataTable from '@/components/PageDataTable/index.vue';
import type { PageTableColumn } from '@/components/PageDataTable/types';
import { BatchAuditButton, BatchAuditDialog, useBatchAudit } from '@trustspace/components';
import type { BatchAuditColumn } from '@trustspace/components';
import type { IndustryCategoryOption } from '@/components/IndustryCategorySidebar/types';
import { extractIndustryCategoryRows, flattenIndustryCategoryTree, transformIndustryCategoryTree } from '@/components/IndustryCategorySidebar/utils';
import { useRoute, useRouter } from 'vue-router';
import {
  listProductExperienceIndustryCategory,
  listProductExperienceApproval,
  batchAuditProductExperienceApproval,
  type DataProductExperienceApprovalQuery,
  type DataProductExperienceApprovalVo
} from '@/api/dataTrade/productExperienceReview';

const route = useRoute();
const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { wf_business_status, data_product_experience_type, product_label } = toRefs<any>(
  proxy?.useDict('wf_business_status', 'data_product_experience_type', 'product_label')
);
const loading = ref(false);
const total = ref(0);
const tableData = ref<DataProductExperienceApprovalVo[]>([]);
const industryOptions = ref<IndustryCategoryOption[]>([]);
/** 从路由 query 读取字符串参数，供「去处理」跳转预填筛选条件。 */
const getRouteQueryValue = (key: string) => {
  const value = route.query[key];
  return typeof value === 'string' ? value : '';
};
const queryParams = reactive<DataProductExperienceApprovalQuery & { createTime: string[] }>({
  approvalNo: '',
  productName: getRouteQueryValue('productName'),
  productLabel: '',
  providerName: '',
  industry: '',
  approvalType: getRouteQueryValue('approvalType'),
  approvalStatus: '',
  createTime: [],
  pageNum: 1,
  pageSize: 10
});

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'approvalNo', label: '审核单号', type: 'input', placeholder: '请输入审核单号' },
  { prop: 'productName', label: '产品名称', type: 'input', placeholder: '请输入产品名称' },
  { prop: 'productLabel', label: '产品标签', type: 'select', options: product_label.value, placeholder: '请选择产品标签' },
  { prop: 'providerName', label: '提供方', type: 'input', placeholder: '请输入提供方名称' },
  { prop: 'industry', label: '行业分类', type: 'select', options: industryOptions.value, placeholder: '请选择行业分类' },
  { prop: 'approvalType', label: '审核类型', type: 'select', options: data_product_experience_type.value, placeholder: '请选择审核类型' },
  {
    prop: 'approvalStatus',
    label: '审核状态',
    type: 'select',
    options: wf_business_status.value,
    placeholder: '请选择审核状态'
  },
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
  /** 批量提交：体验产品批量审批 */
  submitFn: ({ rows, result, opinion }) =>
    batchAuditProductExperienceApproval({
      recordIds: rows.map((row) => row.recordId).filter((id) => id != null && id !== ''),
      approved: result === 'agree',
      message: opinion
    }),
  onSuccess: () => loadTableData()
});

/** 批量审核弹窗预览列 */
const batchAuditColumns: BatchAuditColumn[] = [
  { prop: 'approvalNo', label: '审核单号', minWidth: 150 },
  { prop: 'productName', label: '产品名称', minWidth: 140 },
  { prop: 'experiencePrice', label: '体验价格', minWidth: 100 },
  { prop: 'approvalTypeName', label: '审核类型', minWidth: 130 }
];

const tableColumns: PageTableColumn[] = [
  { type: 'selection', label: '选择', width: 50, align: 'center', fixed: 'left', selectable: batchSelectable },
  { prop: 'approvalNo', label: '审核单号', minWidth: 140, showOverflowTooltip: true },
  { prop: 'productName', label: '产品名称', minWidth: 140, showOverflowTooltip: true },
  {
    prop: 'productLabel',
    label: '产品标签',
    minWidth: 100,
    align: 'left',
    showOverflowTooltip: true,
    slot: 'column-product-label'
  },
  { prop: 'providerName', label: '提供方', minWidth: 110, showOverflowTooltip: true },
  { prop: 'industry', label: '行业分类', minWidth: 120, showOverflowTooltip: true, slot: 'column-industry' },
  { prop: 'experiencePrice', label: '体验价格', minWidth: 80, showOverflowTooltip: true },
  { prop: 'approvalTypeName', label: '审核类型', minWidth: 130, showOverflowTooltip: true },
  { prop: 'approvalStatusName', label: '审核状态', minWidth: 90, showOverflowTooltip: true, slot: 'column-approval-status' },
  { prop: 'updateTime', label: '更新时间', minWidth: 150, showOverflowTooltip: true },
  { label: '操作', width: 100, fixed: 'right', slot: 'actions' }
];

const buildQuery = (): DataProductExperienceApprovalQuery => {
  const { createTime, ...query } = queryParams;
  return {
    ...query,
    beginCreateTime: createTime?.[0],
    endCreateTime: createTime?.[1]
  };
};

const loadTableData = async () => {
  loading.value = true;
  try {
    const query = buildQuery();
    const listRes = await listProductExperienceApproval(query);
    tableData.value = listRes.rows || [];
    total.value = listRes.total || 0;
  } catch {
    tableData.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

const getOptionLabel = (value?: string | number, options: IndustryCategoryOption[] = []) => {
  if (value === undefined || value === null || value === '') {
    return '无';
  }
  const matched = options.find((item) => String(item.value) === String(value));
  return matched?.label || String(value);
};

const loadIndustryOptions = async () => {
  try {
    const response = await listProductExperienceIndustryCategory();
    industryOptions.value = flattenIndustryCategoryTree(transformIndustryCategoryTree(extractIndustryCategoryRows(response)));
  } catch {
    industryOptions.value = [];
  }
};

const handleSearch = () => {
  queryParams.pageNum = 1;
  loadTableData();
};

/** 分页切换：清空批量审核勾选后重新加载 */
const changePage = () => {
  clearSelection();
  loadTableData();
};

const handleReset = () => {
  Object.assign(queryParams, {
    approvalNo: '',
    productName: '',
    productLabel: '',
    providerName: '',
    industry: '',
    approvalType: '',
    approvalStatus: '',
    createTime: [],
    pageNum: 1,
    pageSize: 10
  });
  loadTableData();
};

const openDetail = (row: DataProductExperienceApprovalVo, mode: 'detail' | 'audit') => {
  if (!row.recordId) {
    ElMessage.warning('审核记录ID不存在');
    return;
  }
  router.push({ path: `/dataTradeExperienceReviewDetail/detail/${row.recordId}`, query: { mode } });
};

onMounted(() => {
  loadIndustryOptions();
  loadTableData();
});
</script>

<style lang="scss" scoped>
.product-experience-review-page {
  padding: 12px;
}

.review-table {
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
