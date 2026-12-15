<!--
  标题：      index.vue
  功能：      订单审核
  说明：      按独立审批单（CONTRACT / SERVICE_FEE / VOUCHER）查询待审核列表
  当前版本：   1.1
  开发信息：   Created by 李杰 2026-06-11
  修改记录：
  修改人：        李杰
    -  2026-06-11：参考连接器认证模块完成订单管理列表与 API 接入结构
  修改人：        周鹤松
    -  2026-07-01：列表筛选区域按大屏4列，小屏3列优化
  修改人：        李杰
    -  2026-07-24：对接新的待审核列表接口（按审批单查询）
  修改人：        郭旭东
    -  2026-08-14：查询区改用 PageQueryForm
  修改人：        姚磊
    -  2026-10-19：服务费审批（SERVICE_FEE）点击详情时，向订单详情接口附带 auditId
    -  2026-10-22：检索框与列表「数据产品」改为「产品名称」
  修改人：        沈鑫
    -  2026-10-23：新增批量审核（通用组件 BatchAudit），列表支持多选，仅审核中（可审核）的数据可选
    -  2026-10-27：批量审核组件迁入公共包 @trustspace/components，导入改为统一包入口
    -  2026-11-09：分页器统一固定底部：卡片套用全局 fixed-pagination-card 公共规范（表格已启用 height=100% 内部滚动），移除页内重复的卡片 flex 样式
-->
<template>
  <div class="list-page list-page--split" :class="{ 'is-sidebar-collapsed': sidebarCollapsed }">
    <IndustryCategorySidebar
      ref="industrySidebarRef"
      v-model="selectedIndustries"
      v-model:collapsed="sidebarCollapsed"
      auto-fetch
      variant="page"
      :expand-gutter="16"
      :max-level="1"
      @change="handleIndustryChange"
      @loaded="handleIndustryOptionsLoaded"
    />

    <div class="main-content">
      <PageQueryForm
        :model="queryParams"
        :fields="queryFields"
        :loading="loading"
        label-width="70px"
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
          <BatchAuditButton :count="batchSelectedCount" item-name="订单" @click="openBatchAudit" />
        </div>
        <el-table
          ref="batchTableRef"
          v-loading="loading"
          :data="tableList"
          border
          class="order-table"
          row-key="auditNo"
          height="100%"
          @selection-change="handleBatchSelectionChange"
        >
          <el-table-column type="selection" width="50" fixed="left" align="center" :selectable="batchSelectable" />
          <el-table-column prop="auditNo" label="审核单号" min-width="160" fixed="left" show-overflow-tooltip>
            <template #default="{ row }">{{ row.auditNo || '无' }}</template>
          </el-table-column>
          <el-table-column prop="orderNo" label="订单编号" min-width="120" show-overflow-tooltip>
            <template #default="{ row }">{{ row.orderNo || '无' }}</template>
          </el-table-column>
          <el-table-column prop="productName" label="产品名称" min-width="180" show-overflow-tooltip>
            <template #default="{ row }">{{ row.productName || '无' }}</template>
          </el-table-column>
          <el-table-column prop="sellerCompanyName" label="提供方" min-width="170" show-overflow-tooltip>
            <template #default="{ row }">{{ row.sellerCompanyName || '无' }}</template>
          </el-table-column>
          <el-table-column prop="buyerName" label="使用方" min-width="170" show-overflow-tooltip>
            <template #default="{ row }">{{ row.buyerName || '无' }}</template>
          </el-table-column>
          <el-table-column prop="industryCatName" label="行业分类" min-width="140" show-overflow-tooltip>
            <template #default="{ row }">{{ row.industryCatName || '无' }}</template>
          </el-table-column>
          <el-table-column label="数字合约标识" min-width="160" show-overflow-tooltip>
            <template #default="{ row }">
              <span v-if="!row.contractNo">无</span>
              <el-link v-else type="primary" :underline="false" @click="viewContractDetail(row.contractNo)">
                {{ row.contractNo }}
              </el-link>
            </template>
          </el-table-column>
          <el-table-column label="交付方式" min-width="100" show-overflow-tooltip>
            <template #default="{ row }">
              {{ row.deliveryMethodLabel || getDeliveryMethodText(row.deliveryMethod) || '无' }}
            </template>
          </el-table-column>
          <el-table-column prop="orderTypeName" label="订单类型" min-width="110" show-overflow-tooltip>
            <template #default="{ row }">{{ row.orderTypeName || '无' }}</template>
          </el-table-column>
          <el-table-column prop="paymentMethodLabel" label="付款方式" min-width="110" show-overflow-tooltip>
            <template #default="{ row }">{{ row.paymentMethodLabel || '无' }}</template>
          </el-table-column>
          <el-table-column label="订单金额" min-width="110" show-overflow-tooltip>
            <template #default="{ row }">{{ formatAmount(row.totalAmount) }}</template>
          </el-table-column>
          <el-table-column label="提供方服务费" min-width="110" show-overflow-tooltip>
            <template #default="{ row }">{{ formatAmount(row.sellerFeeAmount) }}</template>
          </el-table-column>
          <el-table-column label="使用方服务费" min-width="110" show-overflow-tooltip>
            <template #default="{ row }">{{ formatAmount(row.buyerFeeAmount) }}</template>
          </el-table-column>
          <el-table-column prop="typeName" label="审核类型" min-width="100" show-overflow-tooltip>
            <template #default="{ row }">{{ row.typeName || '无' }}</template>
          </el-table-column>
          <el-table-column label="审核状态" min-width="100" show-overflow-tooltip>
            <template #default="{ row }">
              <dict-tag :options="wf_business_status" :value="row.status" />
            </template>
          </el-table-column>
          <el-table-column prop="createTime" label="创建时间" width="170" show-overflow-tooltip>
            <template #default="{ row }">{{ row.createTime || '无' }}</template>
          </el-table-column>
          <el-table-column label="操作" width="120" fixed="right" align="center">
            <template #default="{ row }">
              <el-button type="primary" link @click="openDetail(row)">详情</el-button>
              <el-button v-if="canShowAuditButton(row)" type="primary" link @click="handleAudit(row)">审核</el-button>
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
  </div>
</template>

<script lang="ts" setup name="DataTradeOrderAudit">
import { reactive, ref, onMounted, computed, getCurrentInstance, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRouter } from 'vue-router';
import { useUserStore } from '@/store/modules/user';
import { listPendingAudit, batchAuditOrderIndependent, type PendingAuditQuery, type TraderOrderAuditBillVo } from '@/api/dataTrade/orderAudit';
import IndustryCategorySidebar from '@/components/IndustryCategorySidebar/index.vue';
import type { IndustryCategoryOption } from '@/components/IndustryCategorySidebar/types';
import { BatchAuditButton, BatchAuditDialog, useBatchAudit } from '@trustspace/components';
import type { BatchAuditColumn } from '@trustspace/components';
import { useOrderDict } from '@/composables/useOrderDict';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';

const router = useRouter();
const userStore = useUserStore();
const selectedIndustries = ref<string[]>([]);
const sidebarCollapsed = ref(false);
const industryOptions = ref<IndustryCategoryOption[]>([]);
const industrySidebarRef = ref<InstanceType<typeof IndustryCategorySidebar>>();

const handleIndustryOptionsLoaded = (options: IndustryCategoryOption[]) => {
  industryOptions.value = options;
};

// ==================== 字典数据（使用 composable）====================
const { delivery_type, order_audit_type, order_type, payment_method, getDeliveryMethodText } = useOrderDict();

// 审核状态字典（wf_business_status，与身份审核/资源审核等模块保持一致）
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { wf_business_status } = toRefs<any>(proxy?.useDict('wf_business_status'));

// ==================== 查询参数接口 ====================
interface QueryParam {
  auditNo: string;
  orderNo: string;
  type: string;
  status: string;
  productKeyword: string;
  providerKeyword: string;
  buyerKeyword: string;
  deliveryMethod: string;
  orderType: string;
  paymentMethod: string;
  createTimeRange: string[] | null;
  pageNum: number;
  pageSize: number;
}

const initQuery = (): QueryParam => ({
  auditNo: '',
  orderNo: '',
  type: '',
  status: '',
  productKeyword: '',
  providerKeyword: '',
  buyerKeyword: '',
  deliveryMethod: '',
  orderType: '',
  paymentMethod: '',
  createTimeRange: null,
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive<QueryParam>(initQuery());
const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'auditNo', label: '审核单号', type: 'input', placeholder: '请输入审核单号' },
  { prop: 'orderNo', label: '订单编号', type: 'input', placeholder: '请输入订单编号' },
  { prop: 'productKeyword', label: '产品名称', type: 'input', placeholder: '请输入产品名称/标识' },
  { prop: 'providerKeyword', label: '提供方', type: 'input', placeholder: '请输入提供方名称/标识' },
  { prop: 'buyerKeyword', label: '使用方', type: 'input', placeholder: '请输入使用方名称/标识' },
  { prop: 'deliveryMethod', label: '交付方式', type: 'select', options: delivery_type.value, placeholder: '请选择交付方式' },
  { prop: 'orderType', label: '订单类型', type: 'select', options: order_type.value, placeholder: '请选择订单类型' },
  { prop: 'paymentMethod', label: '付款方式', type: 'select', options: payment_method.value, placeholder: '请选择付款方式' },
  { prop: 'type', label: '审核类型', type: 'select', options: order_audit_type.value, placeholder: '请选择审核类型' },
  { prop: 'status', label: '审核状态', type: 'select', options: wf_business_status.value || [], placeholder: '请选择审核状态' },
  {
    prop: 'createTimeRange',
    label: '创建时间',
    type: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  }
]);
const tableList = ref<TraderOrderAuditBillVo[]>([]);
const total = ref(0);
const loading = ref(false);

const canShowAuditButton = (row: TraderOrderAuditBillVo) => {
  if (!row.canAudit) return false;
  if (String(row.type ?? '') === 'SERVICE_FEE' || String(row.type ?? '') === 'serviceFee' || String(row.typeName ?? '') === '服务费调整审批') {
    return userStore.roles.includes('deptManger');
  }
  return true;
};

/**
 * 格式化金额（单位：元）
 */
const formatAmount = (value?: number | string) => {
  if (value === undefined || value === null || value === '') return '无';
  const num = Number(value);
  if (Number.isNaN(num)) return `¥ ${String(value)}`;
  return `¥ ${num.toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
};

/**
 * 构建查询参数
 */
const buildQueryParams = (): PendingAuditQuery => {
  const params: PendingAuditQuery = {
    pageNum: queryParams.pageNum,
    pageSize: queryParams.pageSize
  };

  // 审核单号
  if (queryParams.auditNo) {
    params.auditNo = queryParams.auditNo;
  }
  // 订单号
  if (queryParams.orderNo) {
    params.orderNo = queryParams.orderNo;
  }
  // 审批类型
  if (queryParams.type) {
    params.type = queryParams.type;
  }
  // 产品名称/标识
  if (queryParams.productKeyword) {
    params.productKeyword = queryParams.productKeyword;
  }
  // 提供方/标识
  if (queryParams.providerKeyword) {
    params.providerKeyword = queryParams.providerKeyword;
  }
  // 使用方/标识
  if (queryParams.buyerKeyword) {
    params.buyerKeyword = queryParams.buyerKeyword;
  }
  // 交付方式
  if (queryParams.deliveryMethod) {
    params.deliveryMethod = queryParams.deliveryMethod;
  }
  // 订单类型
  if (queryParams.orderType) {
    params.orderType = queryParams.orderType;
  }
  // 付款方式
  if (queryParams.paymentMethod) {
    params.paymentMethod = queryParams.paymentMethod;
  }
  // 审核状态
  if (queryParams.status) {
    params.status = queryParams.status;
  }
  // 创建时间范围
  if (queryParams.createTimeRange?.length === 2) {
    params.beginCreateTime = queryParams.createTimeRange[0] + ' 00:00:00';
    params.endCreateTime = queryParams.createTimeRange[1] + ' 23:59:59';
  }
  // 行业分类（左侧勾选，多选）
  if (selectedIndustries.value.length) {
    params.industryCatCodes = selectedIndustries.value;
  }

  return params;
};

/**
 * 加载待审核列表数据
 */
const loadTableData = async () => {
  loading.value = true;
  try {
    const params = buildQueryParams();
    const res = await listPendingAudit(params);
    tableList.value = res.rows || [];
    total.value = res.total || 0;
  } catch {
    tableList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

const handleDateChange = () => {
  // 日期变化时不需要额外处理，直接在查询时使用
};

/** 批量审核：仅审核中（可审核）的数据可被选中，提交成功后刷新列表 */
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
  // 与单条审核按钮口径一致：服务费审批仅部门负责人可批量审核
  selectable: (row) => canShowAuditButton(row as TraderOrderAuditBillVo),
  /** 批量提交：订单独立审批批量办理（合同 / 服务费 / 凭证） */
  submitFn: ({ rows, result, opinion }) =>
    batchAuditOrderIndependent({
      auditIds: rows.map((row) => row.id).filter((id) => id != null && id !== ''),
      approved: result === 'agree',
      message: opinion
    }),
  onSuccess: () => loadTableData()
});

/** 批量审核弹窗预览列 */
const batchAuditColumns: BatchAuditColumn[] = [
  { prop: 'auditNo', label: '审核单号', minWidth: 160 },
  { prop: 'productName', label: '产品名称', minWidth: 160 },
  { prop: 'totalAmount', label: '订单金额', minWidth: 110, formatter: (row) => formatAmount(row.totalAmount) },
  { prop: 'typeName', label: '审核类型', minWidth: 110 }
];

const handleIndustryChange = () => {
  queryParams.pageNum = 1;
  clearSelection();
  loadTableData();
};

const openDetail = (row: TraderOrderAuditBillVo) => {
  const query: Record<string, string> = {
    mode: 'view',
    auditBillId: row.id != null ? String(row.id) : ''
  };
  if (String(row.type ?? '') === 'SERVICE_FEE') {
    query.auditType = 'SERVICE_FEE';
  }
  router
    .push({
      path: `/dataTradeDemandAuditDetail/orderDetail/${row.orderId}`,
      query
    })
    .catch(() => {
      // 路由跳转失败静默处理
    });
};

/**
 * 查看数字合约详情
 * @param contractNo 合约标识
 * @description 跳转到数字合约详情页面
 */
const viewContractDetail = (contractNo: string) => {
  router.push(`/dataTradeDemandAuditDetail/digitalContractDetail/${contractNo}`);
};

const handleAudit = (row: TraderOrderAuditBillVo) => {
  router
    .push({
      path: `/dataTradeDemandAuditDetail/orderDetail/${row.orderId}`,
      query: {
        mode: 'audit',
        auditBillId: row.id,
        auditType: row.type
      }
    })
    .catch(() => {
      // 路由跳转失败静默处理
    });
};

const handleSearch = () => {
  queryParams.pageNum = 1;
  clearSelection();
  loadTableData();
};

const handleReset = () => {
  Object.assign(queryParams, initQuery());
  industrySidebarRef.value?.reset();
  clearSelection();
  loadTableData();
};

const changePage = () => {
  clearSelection();
  loadTableData();
};

onMounted(() => {
  loadTableData();
});
</script>

<style lang="scss" scoped>
.list-page.list-page--split {
  position: relative;

  &.is-sidebar-collapsed {
    gap: 0;
  }

  :deep(.industry-category-sidebar) {
    height: 100%;
  }
}

.main-content {
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.query-card,
.table-card {
  border: 0;
  border-radius: 8px;
}

.query-card {
  flex-shrink: 0;
}

/* 卡片 flex 拉伸、表格内部滚动与分页固定由全局 fixed-pagination-card 公共规范承担 */

.table-toolbar {
  flex-shrink: 0;
  margin-bottom: 16px;

  :deep(.el-button:not(.is-link):not(.is-text):not(.is-circle):not(.is-round)) {
    height: 32px;
    min-height: 32px;
    --el-button-size: 32px;
  }
}

.order-table {
  color: #334155;
  font-size: 13px;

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
