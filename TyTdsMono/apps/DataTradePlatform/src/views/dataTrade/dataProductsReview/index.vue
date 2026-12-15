<!--
  标题：      index.vue（数据产品登记审核列表）
  功能：      数据产品登记审核模块入口——列表查询、导出、跳转详情/审核
  说明：
    1. 列表状态使用字典 wf_business_status
    2. 多条件检索：审核单号、产品名称、持有方、行业、登记类型、产品类型、审核状态、提交时间
    3. 表格展示登记单列表；canAudit 可进审核页，否则看详情
    4. 支持按当前筛选条件导出 Excel
    5. 批量审核不展示「是否公示 / 公示天数」，提交时不传 allowPublicity / publicityDays
  版本：      1.5
  开发人：    李杰
  日期：      2026-06-12
  修改记录：
    修改人：       jiwei
      -  2026-06-15 删除 el-form-item 组件下的 el-tooltip， 使用全局封装的
      -  2026-06-17 顶部tabs 样式修改
    修改人：       李杰
      -  2026-06-24 统一p-2 padding样式，数据为0时隐藏分页组件
    修改人：       周鹤松
      -  2026-07-01 列表区域高度优化
      -  2026-07-01 列表筛选区域按大屏4列，小屏3列优化
    修改人：       郭旭东
      -  2026-07-25 联调登记审核 list/count/export；组件路径调整为 components/ 小写开头文件名
      -  2026-07-25 列表状态与顶部统计改为字典 data_product_register_approval，删除本地状态映射
      -  2026-07-25 行业分类筛选项改用公共行业分类接口，查询传 code
    修改人：       郭旭东
      -  2026-08-14 查询区改用 PageQueryForm
      -  2026-08-14 查询区与列表新增审核单号字段
      -  2026-09-01 移除顶部状态 Tab，筛选条件增加「状态」下拉
      -  2026-09-04 列表新增产品标签筛选项与表格列
      -  2026-09-09 列表状态色改用 @/utils/statusTone（按 dictValue）
      -  2026-09-09 状态样式类名对齐 list-status-tone 全局样式
      -  2026-09-13 审核状态字典统一为 wf_business_status
      -  2026-09-13 「当前审核节点」改为「基础支撑平台审核状态」，字段 basicSupportApprovalStatus
      -  2026-09-14 基础支撑平台审核状态改用 list-status-tone 小圆点+色阶回显
      -  2026-09-14 「状态」移至行业分类后；「基础支撑平台审核状态」文案改为「总流程状态」（字段仍为 basicSupportApprovalStatus）
      -  2026-09-14 删除「总流程状态」；「状态」改为「审核状态」；其后新增「产品状态」（currentNodeName / current_approval_node_type）
      -  2026-09-14 currentNodeName 为空时产品状态只展示 `-`，不套 list-status-tone
      -  2026-09-14 列表「审核状态」改取原总流程状态字段 basicSupportApprovalStatus（字典仍为 wf_business_status）
      -  2026-09-14 查询区审核状态筛选入参改为 basicSupportApprovalStatus
    接口对接人：李春雷
    -  2026-09-15：空值展示由“-”改为“无”
    -  2026-10-22：检索框与列表「数据产品名称」改为「产品名称」
  修改人：        沈鑫
    -  2026-10-23：新增批量审核（通用组件 BatchAudit），列表支持多选，仅审核中（canAudit）的数据可选
    -  2026-10-27：批量审核选「审核通过」时增加「是否公示 / 公示天数」表单，并按设计稿对齐弹窗文案；批量审核组件迁入公共包 @trustspace/components，导入改为统一包入口
    -  2026-10-29：批量审核取消公示字段：移除 show-publicity 配置，提交入参不再携带 allowPublicity / publicityDays
    -  2026-11-09：分页器统一固定底部：卡片套用全局 fixed-pagination-card 公共规范，表格启用 height=100% 内部滚动
-->

<template>
  <div class="list-page p-2" v-if="showType === 'list'">
    <!-- 查询区域 -->
    <PageQueryForm
      :model="queryParams"
      :fields="queryFields"
      :loading="loading"
      label-width="110px"
      input-background="#f7f8fa"
      reset-button-type="primary"
      :actions-inline="true"
      :reset-fields-on-reset="false"
      @search="handleSearch"
      @reset="handleReset"
    />
    <!-- 表格区域 -->
    <!-- fixed-pagination-card：全局公共规范，分页器固定卡片底部，表格内部滚动 -->
    <el-card shadow="never" class="table-card fixed-pagination-card">
      <div class="table-toolbar">
        <el-button type="primary" class="export-btn" @click="handleExport">
          <svg class="svg-icon" aria-hidden="true">
            <use xlink:href="#icon-downloadBtn"></use>
          </svg>
          导出
        </el-button>
        <BatchAuditButton :count="batchSelectedCount" item-name="产品" @click="openBatchAudit" />
      </div>
      <el-table
        ref="batchTableRef"
        :data="tableData"
        row-key="approvalNo"
        border
        stripe
        v-loading="loading"
        height="100%"
        style="width: 100%"
        @selection-change="handleBatchSelectionChange"
      >
        <el-table-column type="selection" width="50" fixed="left" align="center" :selectable="batchSelectable" />
        <el-table-column type="index" label="序号" width="60" fixed="left" />
        <el-table-column prop="approvalNo" label="审核单号" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">{{ row.approvalNo || '无' }}</template>
        </el-table-column>
        <el-table-column prop="productName" label="产品名称" min-width="110" show-overflow-tooltip>
          <template #default="{ row }">{{ row.productName || '无' }}</template>
        </el-table-column>
        <el-table-column prop="productType" label="产品类型" show-overflow-tooltip>
          <template #default="{ row }">{{ formatDictLabel(product_type, row.productType) }}</template>
        </el-table-column>
        <el-table-column prop="productLabel" label="产品标签" min-width="100" show-overflow-tooltip>
          <template #default="{ row }">{{ formatDictLabel(product_label, row.productLabel) }}</template>
        </el-table-column>
        <el-table-column prop="providerName" label="产品持有方" min-width="110" show-overflow-tooltip>
          <template #default="{ row }">{{ row.providerName || '无' }}</template>
        </el-table-column>
        <el-table-column prop="approvalType" label="登记类型" min-width="100" show-overflow-tooltip>
          <template #default="{ row }">{{ formatDictLabel(registration_type, resolveProductRegisterType(row)) }}</template>
        </el-table-column>
        <el-table-column prop="industry" label="行业分类" min-width="180" show-overflow-tooltip>
          <template #default="{ row }">{{ getIndustryLabel(row.industry, row.industryCategoryName) }}</template>
        </el-table-column>
        <el-table-column prop="basicSupportApprovalStatus" label="审核状态" align="center" show-overflow-tooltip>
          <template #default="{ row }"><dict-tag :options="wf_business_status" :value="row.basicSupportApprovalStatus" /></template>
        </el-table-column>
        <el-table-column prop="currentNodeName" label="产品状态" min-width="180" align="center" show-overflow-tooltip>
          <template #default="{ row }"><dict-tag :options="current_approval_node_type" :value="row.currentNodeName" /></template>
        </el-table-column>
        <el-table-column prop="identityId" label="持有方标识码" min-width="110" show-overflow-tooltip>
          <template #default="{ row }">{{ row.identityId || '无' }}</template>
        </el-table-column>
        <el-table-column prop="createTime" label="提交时间" min-width="180" show-overflow-tooltip>
          <template #default="{ row }">{{ row.createTime || row.submitTime || '无' }}</template>
        </el-table-column>
        <el-table-column label="操作" fixed="right" align="center">
          <template #default="{ row }">
            <el-button v-if="!row.canAudit" link type="primary" @click="viewDetail(row)">详情</el-button>
            <el-button v-if="row.canAudit" link type="primary" @click="goAudit(row)">审核</el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <pagination v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" :total="total" @pagination="handlePageChange" />
    </el-card>

    <BatchAuditDialog
      v-model="batchDialogVisible"
      :rows="batchSelectedRows"
      :columns="batchAuditColumns"
      :loading="batchSubmitting"
      row-key="approvalNo"
      result-label="审核结果"
      agree-label="审核通过"
      reject-label="审核驳回"
      opinion-label="审核意见"
      placeholder="请输入审核意见（将统一应用到全部已选订单）"
      @confirm="handleBatchConfirm"
    />
  </div>
  <DataProductAuditPage v-else-if="showType === 'approve'" @back="showType = 'list'"></DataProductAuditPage>
  <DataProductDetail v-else-if="showType === 'detail'" @back="showType = 'list'"></DataProductDetail>
</template>

<script lang="ts" setup name="DataProductRegisterList">
import { reactive, ref, onMounted, computed, getCurrentInstance, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { ElMessage } from 'element-plus';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';
import { useRouter } from 'vue-router';
import { saveAs } from 'file-saver';
import DataProductAuditPage from './components/productAuditPage.vue';
import DataProductDetail from './components/productAuditDetail.vue';
import { BatchAuditButton, BatchAuditDialog, useBatchAudit } from '@trustspace/components';
import type { BatchAuditColumn } from '@trustspace/components';
import { listProductApproval, exportProductApproval, batchAuditProductApproval } from '@/api/dataTrade/dataProductsReview';
import { resolveProductRegisterType, type ProductApprovalQuery, type ProductApprovalVO } from '@/api/dataTrade/dataProductsReview/types';
import { listIndustryCategory } from '@/api/industryCategory';
import type { IndustryCategoryOption } from '@/components/IndustryCategorySidebar/types';
import { extractIndustryCategoryRows, flattenIndustryCategoryTree, transformIndustryCategoryTree } from '@/components/IndustryCategorySidebar/utils';
import { blobValidate, selectDictLabel } from '@/utils/ruoyi';
import { errorCode } from '@/utils/errorCode';

const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
/** 列表筛选用字典；审核状态用 wf_business_status；行业分类走公共接口 */
const { registration_type, product_type, product_label, wf_business_status, current_approval_node_type } = toRefs<any>(
  proxy?.useDict('registration_type', 'product_type', 'product_label', 'wf_business_status', 'current_approval_node_type')
);

/** 公共行业分类扁平选项（value 为 code，查询时传 code） */
const industryOptions = ref<IndustryCategoryOption[]>([]);

/** 字典值转展示文案，空值显示 `-` */
const formatDictLabel = (dictOptions: DictDataOption[] = [], value?: unknown) => {
  if (value == null || value === '') return '无';
  return selectDictLabel(dictOptions, String(value)) || String(value);
};

/** 行业分类 code 回显为名称 */
const getIndustryLabel = (value?: string | number | null, fallback?: string) => {
  if (value === undefined || value === null || value === '') {
    return fallback || '无';
  }
  const matched = industryOptions.value.find((item) => String(item.value) === String(value));
  return matched?.label || fallback || String(value);
};

/** 加载公共行业分类树并扁平化（选项 value = code） */
const loadIndustryOptions = async () => {
  try {
    const res = await listIndustryCategory();
    industryOptions.value = flattenIndustryCategoryTree(transformIndustryCategoryTree(extractIndustryCategoryRows(res)));
  } catch {
    industryOptions.value = [];
  }
};

/** 兼容同页内嵌详情/审核切换（当前以路由跳转为主） */
const showType = ref<'list' | 'detail' | 'approve'>('list');

/** 查询表单初始值 */
const initQueryParams = () => ({
  approvalNo: '',
  productName: '',
  prodNo: '',
  providerName: '',
  industry: '',
  registerType: '',
  productType: '',
  productLabel: '',
  registerSource: '',
  basicSupportApprovalStatus: '',
  submitTimeRange: null as string[] | null,
  pageNum: 1,
  pageSize: 10
});
const queryParams = reactive(initQueryParams());
const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'approvalNo', label: '审核单号', type: 'input', placeholder: '请输入审核单号' },
  { prop: 'productName', label: '产品名称', type: 'input', placeholder: '请输入产品名称' },
  { prop: 'providerName', label: '产品持有方', type: 'input', placeholder: '请输入产品持有方' },
  {
    prop: 'industry',
    label: '行业分类',
    type: 'select',
    options: industryOptions.value,
    placeholder: '请选择行业分类',
    componentProps: { filterable: true }
  },
  { prop: 'registerType', label: '登记类型', type: 'select', options: registration_type.value, placeholder: '请选择登记类型' },
  { prop: 'productType', label: '产品类型', type: 'select', options: product_type.value, placeholder: '请选择产品类型' },
  { prop: 'productLabel', label: '产品标签', type: 'select', options: product_label.value, placeholder: '请选择产品标签' },
  {
    prop: 'basicSupportApprovalStatus',
    label: '审核状态',
    type: 'select',
    options: wf_business_status.value,
    placeholder: '请选择审核状态'
  },
  {
    prop: 'submitTimeRange',
    label: '提交时间',
    type: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  }
]);
const loading = ref(false);
const tableData = ref<ProductApprovalVO[]>([]);
const total = ref(0);

/** 组装筛选条件（不含分页）；行业传 code；提交时间补全为当天起止 */
const buildFilterQuery = (): ProductApprovalQuery => {
  const basicSupportApprovalStatus = queryParams.basicSupportApprovalStatus || undefined;
  const query: ProductApprovalQuery = {
    approvalNo: queryParams.approvalNo || undefined,
    productName: queryParams.productName || undefined,
    prodNo: queryParams.prodNo || undefined,
    providerName: queryParams.providerName || undefined,
    /** 行业分类 code */
    industry: queryParams.industry || undefined,
    approvalType: queryParams.registerType || undefined,
    registerType: queryParams.registerType || undefined,
    productType: queryParams.productType || undefined,
    productLabel: queryParams.productLabel || undefined,
    registerSource: queryParams.registerSource || undefined,
    basicSupportApprovalStatus
  };
  if (queryParams.submitTimeRange?.length === 2) {
    query.beginSubmitTime = `${queryParams.submitTimeRange[0]} 00:00:00`;
    query.endSubmitTime = `${queryParams.submitTimeRange[1]} 23:59:59`;
  }
  return query;
};

/** 列表查询参数 = 筛选条件 + 分页 */
const buildListQuery = (): ProductApprovalQuery => {
  return {
    ...buildFilterQuery(),
    pageNum: queryParams.pageNum,
    pageSize: queryParams.pageSize
  };
};

/** 分页加载列表 */
const getTableData = async () => {
  loading.value = true;
  try {
    const res = await listProductApproval(buildListQuery());
    tableData.value = res.rows ?? [];
    total.value = res.total ?? 0;
  } catch (error) {
    console.error('数据产品登记审核列表失败：', error);
    tableData.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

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
  /** 批量提交：数据产品登记审核批量审批（不再携带公示配置） */
  submitFn: ({ rows, result, opinion }) =>
    batchAuditProductApproval({
      recordIds: rows.map((row) => row.recordId).filter((id) => id != null && id !== ''),
      approved: result === 'agree',
      message: opinion
    }),
  onSuccess: () => getTableData()
});

/** 批量审核弹窗预览列 */
const batchAuditColumns: BatchAuditColumn[] = [
  { prop: 'approvalNo', label: '审核单号', minWidth: 160 },
  { prop: 'productName', label: '产品名称', minWidth: 140 },
  { prop: 'productType', label: '产品类型', minWidth: 110, formatter: (row) => formatDictLabel(product_type.value, row.productType) },
  {
    prop: 'approvalType',
    label: '登记类型',
    minWidth: 110,
    formatter: (row) => formatDictLabel(registration_type.value, resolveProductRegisterType(row))
  }
];

/** 条件搜索：重置页码并刷新列表 */
const handleSearch = () => {
  queryParams.pageNum = 1;
  getTableData();
};

/** 重置筛选，重新加载 */
const handleReset = () => {
  Object.assign(queryParams, initQueryParams());
  getTableData();
};

/** 分页切换：清空批量审核勾选后重新加载 */
const handlePageChange = () => {
  clearSelection();
  getTableData();
};

/** 按当前筛选条件导出 Excel */
const handleExport = async () => {
  if (!total.value) {
    ElMessage.warning('暂无数据可导出');
    return;
  }
  try {
    const blob = await exportProductApproval(buildFilterQuery());
    if (blobValidate(blob)) {
      saveAs(blob as Blob, `数据产品登记审核_${Date.now()}.xlsx`);
      ElMessage.success('导出成功');
      return;
    }
    const responseText = await (blob as Blob).text();
    const response = JSON.parse(responseText);
    const message = errorCode[response.code] || response.msg || errorCode.default;
    ElMessage.error(message);
  } catch (error) {
    console.error('数据产品登记审核导出失败：', error);
  }
};

/** 跳转详情页，优先使用 recordId */
const viewDetail = (row: ProductApprovalVO) => {
  const id = row.recordId || row.prodId;
  if (!id) {
    ElMessage.warning('审核记录 ID 不存在');
    return;
  }
  router.push(`/dataProductAuditDetail/${id}`);
};

/** 跳转审核页（待审核单据） */
const goAudit = (row: ProductApprovalVO) => {
  const id = row.recordId || row.prodId;
  if (!id) {
    ElMessage.warning('审核记录 ID 不存在');
    return;
  }
  router.push(`/dataProductAuditPage/${id}`);
};

onMounted(async () => {
  await loadIndustryOptions();
  getTableData();
});
</script>

<style lang="scss" scoped>
.mt-3 {
  margin-top: 12px;
}
.mt-4 {
  margin-top: 16px;
}
.gap-3 {
  gap: 12px;
}
.d-flex {
  display: flex;
}
.justify-content-end {
  justify-content: flex-end;
}
.align-items-center {
  align-items: center;
}

.query-card,
.table-card {
  border: 0;
  border-radius: 2px;
}

.query-btn-row {
  align-items: center;
}

.pagination-box {
  padding-top: 8px;
}

// 表格统一样式
:deep(.el-table__header th) {
  background-color: #fbfcfe;
  font-weight: 600;
  white-space: nowrap;
}
:deep(.el-table__row) {
  height: 42px;
}
:deep(.el-table__body-wrapper td) {
  white-space: nowrap;
}

.table-toolbar {
  flex-shrink: 0;
  margin-bottom: 16px;

  :deep(.el-button:not(.is-link):not(.is-text):not(.is-circle):not(.is-round)) {
    height: 32px;
    min-height: 32px;
    --el-button-size: 32px;
  }
}
.export-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: #1677ff;
  color: #fff;
  border: none;
  border-radius: 8px;
}
/* 修复SVG图标基线偏移 */
.export-btn svg {
  display: block; /* 消除svg行内空白基线偏移 */
  width: 16px;
  height: 16px;
  margin-right: 4px;
}
</style>
