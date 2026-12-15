<!--
  标题：         index.vue
  功能：         账单审核（支付凭证审批单列表）
  说明：         平台管理后台账单审核列表：筛选、分页、状态展示；详情/审核入口预留
  当前版本：     1.1
  创建信息：     Created by 姚磊 on 2026-08-05
  修改记录：
  修改人：        郭旭东
    - 2026-08-14：查询区改用 PageQueryForm
  修改人：        沈鑫
    - 2026-10-23：新增批量审核（通用组件 BatchAudit），列表支持多选，仅审核中（canAudit）的数据可选
    -  2026-10-27：批量审核组件迁入公共包 @trustspace/components，导入改为统一包入口
    -  2026-11-09：分页器统一固定底部：卡片套用全局 fixed-pagination-card 公共规范，表格启用 height=100% 内部滚动
  修改人：        yaolei
    -  2026-12-01：列表新增「付款方式」列（paymentMethodLabel），置于「账期金额」前
-->
<template>
  <div class="list-page">
    <PageQueryForm
      :model="queryParams"
      :fields="queryFields"
      :loading="loading"
      label-width="82px"
      input-background="#f7f8fa"
      reset-button-type="primary"
      :actions-inline="true"
      :reset-fields-on-reset="false"
      @search="handleSearch"
      @reset="handleReset"
    />

    <!-- fixed-pagination-card：全局公共规范，分页器固定卡片底部，表格内部滚动 -->
    <el-card class="table-card fixed-pagination-card" shadow="never">
      <div class="table-toolbar">
        <BatchAuditButton :count="batchSelectedCount" item-name="账单" @click="openBatchAudit" />
      </div>
      <el-table
        ref="batchTableRef"
        v-loading="loading"
        :data="tableList"
        border
        class="bill-audit-table"
        row-key="auditNo"
        stripe
        height="100%"
        @selection-change="handleBatchSelectionChange"
      >
        <el-table-column type="selection" width="50" fixed="left" align="center" :selectable="batchSelectable" />
        <el-table-column prop="auditNo" label="审核单号" min-width="150" fixed="left" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.auditNo) }}</template>
        </el-table-column>
        <el-table-column label="出账周期" min-width="100" show-overflow-tooltip>
          <template #default="{ row }">
            {{ formatCell(row.billingCycleLabel || getBillingCycleLabel(row.billingCycle)) }}
          </template>
        </el-table-column>
        <el-table-column prop="billPeriod" label="账期" min-width="120" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.billPeriod) }}</template>
        </el-table-column>
        <el-table-column prop="orderNo" label="关联订单" min-width="150" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.orderNo) }}</template>
        </el-table-column>
        <el-table-column prop="sellerCompanyName" label="提供方" min-width="140" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.sellerCompanyName) }}</template>
        </el-table-column>
        <el-table-column label="提供方服务费" min-width="130" show-overflow-tooltip>
          <template #default="{ row }">
            {{ formatAmountText(row.sellerFeeAmount) }}
          </template>
        </el-table-column>
        <el-table-column prop="buyerName" label="使用方" min-width="140" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.buyerName) }}</template>
        </el-table-column>
        <el-table-column label="使用方服务费" min-width="130" show-overflow-tooltip>
          <template #default="{ row }">
            {{ formatAmountText(row.buyerFeeAmount) }}
          </template>
        </el-table-column>
        <el-table-column prop="paymentMethodLabel" label="付款方式" min-width="100" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.paymentMethodLabel) }}</template>
        </el-table-column>
        <el-table-column label="账期金额" min-width="130" show-overflow-tooltip>
          <template #default="{ row }">
            {{ formatAmountText(row.billAmount) }}
          </template>
        </el-table-column>
        <el-table-column prop="typeName" label="审核类型" min-width="170" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.typeName) }}</template>
        </el-table-column>
        <el-table-column label="审核状态" min-width="120" align="center">
          <template #default="{ row }">
            <dict-tag :options="wf_business_status" :value="row.status" />
          </template>
        </el-table-column>
        <el-table-column prop="currentNodeName" label="当前审核节点" min-width="140" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(getCurrentNodeLabel(row.currentNodeName)) }}</template>
        </el-table-column>
        <el-table-column prop="updateTime" label="更新时间" min-width="170" show-overflow-tooltip>
          <template #default="{ row }">{{ formatCell(row.updateTime) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="120" fixed="right" align="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="handleDetail(row)">详情</el-button>
            <el-button v-if="row.canAudit" type="primary" link @click="handleAudit(row)">审核</el-button>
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

<script lang="ts" setup name="DataTradeBillAudit">
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { listBillAudit, batchAuditBillVoucher } from '@/api/dataManagement/billAudit';
import type { BillAuditListQuery, BillAuditListVo } from '@/api/dataManagement/billAudit/types';
import { getDictLabelByValue } from '@/utils/dict';
import { BatchAuditButton, BatchAuditDialog, useBatchAudit } from '@trustspace/components';
import type { BatchAuditColumn } from '@trustspace/components';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';

interface QueryForm {
  auditNo: string;
  billingCycle: string;
  billPeriod: string;
  orderNo: string;
  providerKeyword: string;
  buyerKeyword: string;
  status: string;
  updateTimeRange: string[];
  pageNum: number;
  pageSize: number;
}

const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { billing_cycle, wf_business_status, current_approval_node_type } = toRefs<any>(
  proxy?.useDict('billing_cycle', 'wf_business_status', 'current_approval_node_type')
);

const initQuery = (): QueryForm => ({
  auditNo: '',
  billingCycle: '',
  billPeriod: '',
  orderNo: '',
  providerKeyword: '',
  buyerKeyword: '',
  status: '',
  updateTimeRange: [],
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive<QueryForm>(initQuery());

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'auditNo', label: '审核单号', type: 'input', placeholder: '请输入审核单号' },
  { prop: 'billingCycle', label: '出账周期', type: 'select', options: billing_cycle.value, placeholder: '请选择出账周期' },
  {
    prop: 'billPeriod',
    label: '账期',
    type: 'date',
    placeholder: '请选择账期',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD'
  },
  { prop: 'orderNo', label: '关联订单', type: 'input', placeholder: '请输入账单编号' },
  { prop: 'providerKeyword', label: '提供方', type: 'input', placeholder: '请输入提供方名称' },
  { prop: 'buyerKeyword', label: '使用方', type: 'input', placeholder: '请输入使用方' },
  { prop: 'status', label: '审核状态', type: 'select', options: wf_business_status.value, placeholder: '请选择审核状态' },
  {
    prop: 'updateTimeRange',
    label: '更新时间',
    type: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  }
]);
const tableList = ref<BillAuditListVo[]>([]);
const total = ref(0);
const loading = ref(false);

/** 组装列表查询参数（对齐 Apifox） */
const buildQueryParams = (): BillAuditListQuery => {
  const range = queryParams.updateTimeRange;
  return {
    auditNo: queryParams.auditNo || undefined,
    billingCycle: queryParams.billingCycle || undefined,
    billPeriod: queryParams.billPeriod || undefined,
    orderNo: queryParams.orderNo || undefined,
    providerKeyword: queryParams.providerKeyword || undefined,
    buyerKeyword: queryParams.buyerKeyword || undefined,
    status: queryParams.status || undefined,
    beginUpdateTime: range?.[0] || undefined,
    endUpdateTime: range?.[1] || undefined,
    pageNum: queryParams.pageNum,
    pageSize: queryParams.pageSize
  };
};

const loadTableData = async () => {
  loading.value = true;
  try {
    const res = await listBillAudit(buildQueryParams());
    tableList.value = res.rows ?? [];
    total.value = res.total ?? 0;
  } catch {
    tableList.value = [];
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
  /** 批量提交：账单支付凭证审批批量办理 */
  submitFn: ({ rows, result, opinion }) =>
    batchAuditBillVoucher({
      auditIds: rows.map((row) => row.id).filter((id) => id != null && id !== ''),
      approved: result === 'agree',
      message: opinion
    }),
  onSuccess: () => loadTableData()
});

/** 批量审核弹窗预览列 */
const batchAuditColumns: BatchAuditColumn[] = [
  { prop: 'auditNo', label: '审核单号', minWidth: 150 },
  { prop: 'orderNo', label: '关联订单', minWidth: 150 },
  { prop: 'billPeriod', label: '账期', minWidth: 120 },
  { prop: 'billAmount', label: '账期金额', minWidth: 120, formatter: (row) => formatAmountText(row.billAmount) }
];

const handleSearch = () => {
  queryParams.pageNum = 1;
  loadTableData();
};

const handleReset = () => {
  Object.assign(queryParams, initQuery());
  loadTableData();
};

const changePage = () => {
  clearSelection();
  loadTableData();
};

/** 空值占位文本（列表字段为空时统一展示「无」） */
const EMPTY_PLACEHOLDER = '无';

/** 单元格文本：null/undefined/空字符串统一展示「无」 */
const formatCell = (value?: string | number | null) => {
  if (value === undefined || value === null) return EMPTY_PLACEHOLDER;
  if (typeof value === 'string' && value.trim() === '') return EMPTY_PLACEHOLDER;
  return value;
};

const getBillingCycleLabel = (value?: string | number | null) => {
  return getDictLabelByValue(billing_cycle.value || [], value, '') || '';
};

/** 当前审核节点：字段 currentNodeName，字典 current_approval_node_type */
const getCurrentNodeLabel = (value?: string | null) => {
  return getDictLabelByValue(current_approval_node_type.value || [], value, '') || '';
};

const formatAmount = (amount?: number | string) => {
  if (amount === undefined || amount === null || amount === '') return '';
  const num = Number(amount);
  if (Number.isNaN(num)) return String(amount);
  return num.toLocaleString('zh-CN', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
};

const formatAmountText = (amount?: number | string) => {
  const text = formatAmount(amount);
  return text ? `¥ ${text}` : EMPTY_PLACEHOLDER;
};

/** 详情 */
const handleDetail = (row: BillAuditListVo) => {
  if (row.id == null || row.id === '') {
    ElMessage.warning('缺少审批单ID');
    return;
  }
  router.push({
    path: `/dataTradeBillAuditDetail/detail/${row.id}`,
    query: row.type ? { type: row.type } : undefined
  });
};

/** 审核：进入详情页并带 mode=audit，展示底部驳回/通过 */
const handleAudit = (row: BillAuditListVo) => {
  if (row.id == null || row.id === '') {
    ElMessage.warning('缺少审批单ID');
    return;
  }
  router.push({
    path: `/dataTradeBillAuditDetail/detail/${row.id}`,
    query: {
      mode: 'audit',
      ...(row.type ? { type: row.type } : {})
    }
  });
};

onMounted(() => {
  loadTableData();
});
</script>

<style lang="scss" scoped>
.query-card,
.table-card {
  border: 0;
  border-radius: 4px;
}

.query-card {
  margin-bottom: 16px;
}

/* 审核中 */
/* 审核通过 */
/* 驳回 */
/* 撤销 */
.table-toolbar {
  flex-shrink: 0;
  margin-bottom: 16px;

  :deep(.el-button:not(.is-link):not(.is-text):not(.is-circle):not(.is-round)) {
    height: 32px;
    min-height: 32px;
    --el-button-size: 32px;
  }
}

.bill-audit-table {
  width: 100%;

  /* 表头「操作」：保持原有间距不动 */
  :deep(th.el-table__cell:last-child > .cell) {
    justify-content: flex-end !important;
    padding-right: 80px !important;
  }
}
</style>
