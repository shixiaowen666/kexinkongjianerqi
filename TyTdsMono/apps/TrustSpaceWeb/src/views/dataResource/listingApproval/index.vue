<!--
  标题：      listingApproval/index.vue
  功能：      数据产品上架审批列表页
  说明：      查询条件、表格列表、批量审批
  当前版本：   1.3
  开发信息：   Created by 郭旭东 2026-06-16
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-06-24
  修改内容：      使用 PageQueryForm、PageDataTable 组件重构查询与表格区域，顶部 tabs 使用 header 插槽，导出按钮图标统一
  修改人：        anran
  修改时间：      2026-07-13
  修改内容：      按后端字段名接入上架审批分页接口
  修改人：        郭旭东
  修改时间：      2026-08-10
  修改内容：      查询区新增审核单号（approvalNo）；actions-row 与字段行对齐为 2
  修改人：        anran
  修改时间：      2026-08-27
  修改内容：      新增产品标签查询与表格字典显示
  修改人：        anran
  修改时间：      2026-09-01
  修改内容：      移除顶部状态标签及统计，新增状态查询条件
  修改人：        anran
  修改时间：      2026-09-16
  修改内容：      列表空单元格与空表格占位统一展示「无」
  -  2026-10-22：检索框与列表「数据产品名称」改为「产品名称」
  修改人：        沈鑫
  修改时间：      2026-10-27
  修改内容：      新增批量审批：列表勾选（仅 canAudit 的行可选）+ 工具栏批量审批按钮 + 审批弹窗，接入 POST /basic-support/data-product/listing-approvals/batch-audit
  修改人：        沈鑫
  修改时间：      2026-11-16
  修改内容：      状态列改用字典 wf_business_status 渲染（dict-tag），移除本地状态类名映射与圆点配色样式
-->
<template>
  <div class="list-page">
    <PageQueryForm
      ref="queryFormRef"
      :model="queryParams"
      :fields="queryFields"
      :loading="loading"
      label-width="110px"
      actions-inline
      :actions-col-span="6"
      :actions-row="2"
      reset-button-type="primary"
      :reset-fields-on-reset="false"
      @search="handleQuery"
      @reset="resetQuery"
    />

    <PageDataTable
      ref="batchTableRef"
      :data="tableList"
      :columns="tableColumns"
      :total="total"
      :loading="loading"
      row-key="recordId"
      v-model:page="queryParams.pageNum"
      v-model:limit="queryParams.pageSize"
      stripe
      table-class="data-table"
      toolbar-inside
      @pagination="changePage"
      @selection-change="handleBatchSelectionChange"
    >
      <template #toolbar>
        <el-button type="primary" class="export-btn" :loading="exportLoading" @click="handleExport">
          <svg-icon v-if="!exportLoading" icon-class="downloadBtn" class-name="export-btn-icon" />
          导出
        </el-button>
        <BatchAuditButton :count="batchSelectedCount" item-name="产品" text="批量审批" @click="openBatchAudit" />
      </template>
      <template #status="{ row }">
        <dict-tag :options="wf_business_status" :value="row.listApprovalStatus" />
      </template>
      <template #pricingUnit="{ row }">
        {{ formatPricingUnit(row) || '无' }}
      </template>
      <template #pricingWay="{ row }">
        {{ formatPricingWay(row) || '无' }}
      </template>
      <template #actions="{ row }">
        <el-button link type="primary" @click="openDetailPage(row)">详情</el-button>
        <el-button v-if="canApproveRow(row)" link type="primary" class="ml-1" @click="openApprovalPage(row)">审核</el-button>
      </template>
    </PageDataTable>

    <!-- 批量审批弹窗：预览已勾选的上架审批单，统一提交审批结果与意见 -->
    <BatchAuditDialog
      v-model="batchAuditVisible"
      :rows="batchSelectedRows"
      :columns="batchAuditColumns"
      :loading="batchSubmitting"
      row-key="recordId"
      title="批量审批"
      @confirm="handleBatchConfirm"
    />
  </div>
</template>

<script lang="ts" setup name="ListingApproval">
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { ElMessage } from 'element-plus';
import FileSaver from 'file-saver';
import { useRouter } from 'vue-router';
import type { BatchAuditColumn, PageQueryFieldConfig } from '@trustspace/components';
import { BatchAuditButton, BatchAuditDialog, PageQueryForm, useBatchAudit } from '@trustspace/components';
import PageDataTable from '@/components/PageDataTable/index.vue';
import type { PageTableColumn } from '@/components/PageDataTable/types';
import { batchAuditListingApproval, exportListingApproval, listListingApproval } from '@/api/dataResource/listingApproval';
import {
  type DataProductListingApprovalVo,
  type ListingApprovalFormQuery,
  type ListingApprovalPageQuery
} from '@/api/dataResource/listingApproval/types';
import { errorCode } from '@/utils/errorCode';
import { blobValidate } from '@/utils/ruoyi';

type ListingApprovalRecord = DataProductListingApprovalVo;
type QueryRange = string[] | null | undefined;

interface DictOption {
  label: string;
  value: string;
}

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
// 状态查询选项和列表文案统一走字典，避免前端硬编码枚举。
const { wf_business_status } = toRefs(proxy?.useDict('wf_business_status') as { wf_business_status: DictOption[] });
// 计量方式查询下拉统一使用字典，避免前端硬编码枚举。
const { data_product_pricing_way } = toRefs(proxy?.useDict('data_product_pricing_way') as { data_product_pricing_way: DictOption[] });
// 计量单位查询下拉统一使用字典，避免前端硬编码枚举。
const { data_product_pricing_unit } = toRefs(proxy?.useDict('data_product_pricing_unit') as { data_product_pricing_unit: DictOption[] });
// 审核类型查询下拉统一使用字典，避免前端硬编码枚举。
const { data_product_list_approval_type } = toRefs(
  proxy?.useDict('data_product_list_approval_type') as { data_product_list_approval_type: DictOption[] }
);
// 产品标签的查询选项和表格文案统一使用同一份字典。
const { product_label } = toRefs(proxy?.useDict('product_label') as { product_label: DictOption[] });

// 状态列由字典 wf_business_status（dict-tag）渲染，不再本地映射样式类名。
const LISTING_DETAIL_PATH = '/listingApprovalDetail';

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'approvalNo', label: '审核单号', type: 'input', placeholder: '请输入审核单号', row: 1, span: 6 },
  { prop: 'productName', label: '产品名称', type: 'input', placeholder: '请输入产品名称', row: 1, span: 6 },
  { prop: 'prodNo', label: '数据产品标识码', type: 'input', placeholder: '请输入数据产品标识码', row: 1, span: 6 },
  { prop: 'nodeName', label: '上架业务节点名称', type: 'input', placeholder: '请输入上架业务节点名称', row: 1, span: 6 },
  // 审核类型下拉使用字典 data_product_list_approval_type
  {
    prop: 'approvalType',
    label: '审核类型',
    type: 'select',
    options: data_product_list_approval_type.value,
    placeholder: '请选择审核类型',
    row: 2,
    span: 6
  },
  { prop: 'productLabel', label: '产品标签', type: 'select', options: product_label.value, placeholder: '请选择产品标签', row: 2, span: 6 },
  { prop: 'pricingWay', label: '计量方式', type: 'select', options: data_product_pricing_way.value, placeholder: '请选择计量方式', row: 2, span: 6 },
  {
    prop: 'pricingUnit',
    label: '计量单位',
    type: 'select',
    options: data_product_pricing_unit.value,
    placeholder: '请选择计量单位',
    row: 2,
    span: 6
  },
  {
    prop: 'listApprovalStatus',
    label: '状态',
    type: 'select',
    options: wf_business_status.value,
    placeholder: '请选择状态',
    row: 2,
    span: 6
  },
  {
    prop: 'submitTime',
    label: '提交时间',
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

/**
 * 批量审批：勾选管理 + 弹窗开关 + 提交
 * submitFn 为适配层：把通用 payload 映射为后端 Bo（recordId 用原值传递）
 */
const {
  selectedRows: batchSelectedRows,
  selectedCount: batchSelectedCount,
  dialogVisible: batchAuditVisible,
  submitting: batchSubmitting,
  tableRef: batchTableRef,
  selectable: batchSelectable,
  handleSelectionChange: handleBatchSelectionChange,
  clearSelection: clearBatchSelection,
  openBatchAudit,
  handleBatchConfirm
} = useBatchAudit({
  rowKey: 'recordId',
  submitFn: ({ rows, result, opinion }) =>
    batchAuditListingApproval({
      recordIds: rows.map((row) => row.recordId).filter((id) => id !== undefined && id !== null && id !== ''),
      approved: result === 'agree',
      message: opinion
    }),
  onSuccess: () => loadListData()
});

/** 批量审批弹窗预览列 */
const batchAuditColumns: BatchAuditColumn[] = [
  { prop: 'approvalNo', label: '审核单号', minWidth: 160 },
  { prop: 'productName', label: '产品名称', minWidth: 200 },
  { prop: 'approvalType', label: '审核类型', width: 100, formatter: (row) => formatApprovalTypeLabel(row.approvalType) || '无' },
  { prop: 'listApprovalStatus', label: '状态', width: 100, formatter: (row) => formatStatusLabel(row.listApprovalStatus) || '无' }
];

const tableColumns = computed<PageTableColumn[]>(() => {
  void product_label.value;
  void data_product_list_approval_type.value;

  return [
    // 勾选列：仅后端判定可审批（canAudit）的行可选，配合批量审批弹窗使用
    { type: 'selection', label: '', width: 50, align: 'center', fixed: 'left', selectable: batchSelectable },
    { type: 'index', label: '序号', width: 60, fixed: 'left' },
    { prop: 'approvalNo', label: '审核单号', minWidth: 180, showOverflowTooltip: true, formatter: formatEmptyText },
    { prop: 'productName', label: '产品名称', minWidth: 240, showOverflowTooltip: true, formatter: formatEmptyText },
    { prop: 'prodNo', label: '数据产品标识码', minWidth: 150, showOverflowTooltip: true, formatter: formatEmptyText },
    {
      prop: 'productLabel',
      label: '产品标签',
      minWidth: 90,
      showOverflowTooltip: true,
      formatter: (value) => getDictLabel(product_label.value, value) || '无'
    },
    { prop: 'listingNodeName', label: '上架业务节点名称', minWidth: 150, showOverflowTooltip: true, formatter: formatEmptyText },
    { prop: 'listingNodeId', label: '上架业务节点ID', minWidth: 150, showOverflowTooltip: true, formatter: formatEmptyText },
    {
      prop: 'approvalType',
      label: '审核类型',
      width: 90,
      align: 'center',
      formatter: (value) => formatApprovalTypeLabel(value) || '无'
    },
    {
      prop: 'pricingWay',
      label: '计量方式',
      width: 90,
      align: 'center',
      slot: 'pricingWay'
    },
    {
      prop: 'pricingUnit',
      label: '计量单位',
      width: 90,
      align: 'center',
      slot: 'pricingUnit'
    },
    { prop: 'pricingAmount', label: '价格', width: 100, align: 'center', formatter: formatEmptyText },
    { prop: 'submitTime', label: '提交时间', width: 180, formatter: formatEmptyText },
    {
      prop: 'listApprovalStatus',
      label: '状态',
      width: 100,
      align: 'center',
      type: 'status',
      slot: 'status'
    },
    { label: '操作', width: 120, fixed: 'right', align: 'center', slot: 'actions' }
  ];
});

const loading = ref(false);
const exportLoading = ref(false);
const queryFormRef = ref<InstanceType<typeof PageQueryForm>>();
const router = useRouter();
const tableList = ref<ListingApprovalRecord[]>([]);
const total = ref(0);

const initQueryParams = (): ListingApprovalFormQuery => ({
  approvalNo: '',
  productName: '',
  prodNo: '',
  productLabel: '',
  nodeName: '',
  approvalType: '',
  pricingWay: '',
  pricingUnit: '',
  listApprovalStatus: '',
  submitTime: null,
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive<ListingApprovalFormQuery>(initQueryParams());

const getDictLabel = (dictList: DictOption[] = [], value?: number | string) => {
  return dictList.find((item) => item.value === String(value))?.label || value || '';
};

/**
 * 单元格空值统一展示为「无」
 * 0 属于有效数值，不能当作空值处理。
 */
const formatEmptyText = (value: unknown) => {
  if (value === null || value === undefined || value === '') {
    return '无';
  }
  return String(value);
};

const formatStatusLabel = (value?: number | string) => getDictLabel(wf_business_status.value, value);

const formatApprovalTypeLabel = (value?: number | string) => getDictLabel(data_product_list_approval_type.value, value);

const formatPricingWay = (row: ListingApprovalRecord) => row.pricingWayName ?? '';

const formatPricingUnit = (row: ListingApprovalRecord) => row.pricingUnitName ?? '';

const appendDateRange = (
  query: ListingApprovalPageQuery,
  range: QueryRange,
  startKey: 'beginSubmitTime' | 'beginListTime',
  endKey: 'endSubmitTime' | 'endListTime'
) => {
  // 查询表单中用 daterange 收值，接口仍要求拆分成开始/结束两个独立字段。
  if (range?.length !== 2) {
    return;
  }

  query[startKey] = range[0];
  query[endKey] = range[1];
};

const buildBaseQuery = (): ListingApprovalPageQuery => {
  // 列表、统计、导出共用同一套筛选条件，统一在这里收口，避免字段漂移。
  const query: ListingApprovalPageQuery = {
    approvalNo: queryParams.approvalNo || undefined,
    productName: queryParams.productName,
    prodNo: queryParams.prodNo,
    productLabel: queryParams.productLabel,
    nodeName: queryParams.nodeName,
    approvalType: queryParams.approvalType,
    pricingWay: queryParams.pricingWay,
    pricingUnit: queryParams.pricingUnit,
    listApprovalStatus: queryParams.listApprovalStatus || undefined
  };

  appendDateRange(query, queryParams.submitTime, 'beginSubmitTime', 'endSubmitTime');
  return query;
};

const buildListQuery = (): ListingApprovalPageQuery => {
  const query = buildBaseQuery();
  query.pageNum = queryParams.pageNum;
  query.pageSize = queryParams.pageSize;
  return query;
};

const loadListData = async () => {
  // 列表刷新（查询/重置/翻页/初始化）时清空勾选，避免带着旧数据提交批量审批
  clearBatchSelection();
  loading.value = true;
  try {
    const res = await listListingApproval(buildListQuery());
    tableList.value = res.rows ?? [];
    total.value = res.total ?? 0;
  } catch (err) {
    console.error('上架审批列表加载失败：', err);
    tableList.value = [];
    total.value = 0;
    ElMessage.error('数据加载失败');
  } finally {
    loading.value = false;
  }
};

const resetPagination = () => {
  queryParams.pageNum = 1;
};

const handleQuery = async () => {
  resetPagination();
  await loadListData();
};

const resetQuery = async () => {
  queryFormRef.value?.resetFields();
  Object.assign(queryParams, initQueryParams());
  await loadListData();
};

const handleExport = async () => {
  if (exportLoading.value) return;
  if (!total.value) {
    ElMessage.warning('暂无数据可导出');
    return;
  }

  exportLoading.value = true;
  try {
    // 导出沿用当前列表查询条件和状态 tab，确保“所见即所得”。
    const blob = await exportListingApproval(buildListQuery());
    if (blobValidate(blob)) {
      FileSaver.saveAs(blob, `数据产品上架审批列表_${Date.now()}.xlsx`);
      ElMessage.success('导出成功');
      return;
    }

    // 某些失败场景接口仍返回 blob，需要自行转成 JSON 再提取错误信息。
    const responseText = await blob.text();
    const response = JSON.parse(responseText);
    const message = errorCode[response.code] || response.msg || errorCode.default;
    ElMessage.error(message);
  } catch {
    // 错误提示由请求拦截器处理
  } finally {
    exportLoading.value = false;
  }
};

const goToDetailPage = (row: ListingApprovalRecord, mode: 'view' | 'approve') => {
  // 详情页通过 query 区分查看/审批模式，保持单路由承载两种入口。
  const approvalTypeLabel = formatApprovalTypeLabel(row.approvalType);
  const pageTitle = approvalTypeLabel ? `${approvalTypeLabel}详情` : '上架审批详情';
  router.push({
    path: LISTING_DETAIL_PATH,
    query: {
      recordId: row.recordId,
      mode,
      title: pageTitle
    }
  });
};

const openDetailPage = (row: ListingApprovalRecord) => {
  goToDetailPage(row, 'view');
};

const openApprovalPage = (row: ListingApprovalRecord) => {
  goToDetailPage(row, 'approve');
};

const canApproveRow = (row: ListingApprovalRecord) => {
  // 审批权限由后端按当前用户和流程节点计算，前端不再根据状态码推断。
  return Boolean(row.canAudit);
};

const changePage = async () => {
  await loadListData();
};

onMounted(() => {
  loadListData();
});
</script>

<style lang="scss" scoped>
.ml-1 {
  margin-left: 4px;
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
  --el-date-editor-datetimerange-width: 220px;
}

:deep(.pagination-container) {
  margin-top: 12px;
  display: flex;
  justify-content: flex-end;
}

.export-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: #1677ff;
  color: #fff;
  border: none;
  border-radius: 8px;
  padding: 10px 28px;
  font-size: 16px;
}

.export-btn :deep(.export-btn-icon) {
  width: 16px;
  height: 16px;
  margin-right: 4px;
}
</style>
