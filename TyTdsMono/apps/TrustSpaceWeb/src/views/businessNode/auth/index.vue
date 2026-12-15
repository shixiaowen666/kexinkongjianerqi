<!--
  标题：         业务节点认证管理
  功能：         查询并展示业务节点认证申请列表
  说明：         包含多条件筛选、列表分页、批量审批、详情跳转和审核跳转能力；查询区使用 PageQueryForm
  当前版本：     1.3
  创建信息：     Created by 曹奇虎 on 2026-06-10
  修改记录：
  修改人：        曹奇虎
    - 2026-06-10：参考业务节点信息管理页面完成认证列表
  修改人：        郭旭东、曹奇虎
    - 2026-08-10：查询区新增审核单号（approveCode）
    - 2026-08-10：修复申请时间 daterange 列宽过窄导致占位文案挤叠
    - 2026-08-21：列表在业务节点名称右侧新增申请类型（serviceNodeType）列，0注册/1更新/2注销
    - 2026-08-21：对齐后端 VO 字段：approveCode→approvalNo、apiUrl→serviceUrl、申请时间列→createTime
    - 2026-08-21：审批状态改本地维护（waiting审批中/finish审批通过/back审批驳回/cancel注销），不再依赖 service_node_approve_status 字典；cancel 状态样式调整为灰色
    - 2026-08-28：审批状态选项改用 wf_business_status 字典获取，不再本地硬编码维护
  修改人：        郭旭东
    - 2026-09-17：查询区对齐 PageQueryForm 规范，label-width 调整为 140px 避免标签截断
  修改人：        沈鑫
    - 2026-10-27：新增批量审批：列表勾选（仅 canAudit 的行可选）+ 工具栏批量审批按钮 + 审批弹窗，接入 POST /basic-support/node/batch-audit；批量入参按 Apifox 更新为 recordId/approveId（必填）+ nodeId/serviceNodeType（通过时必填）；确认 recordId 取行 serviceNodeRecordId
  修改人：        沈鑫
    - 2026-11-13：审核状态列改用字典 wf_business_status 渲染（dict-tag），移除本地圆点配色样式
-->
<template>
  <div class="list-page">
    <PageQueryForm
      ref="queryFormRef"
      :model="queryParams"
      :fields="queryFields"
      :loading="loading"
      label-width="95px"
      actions-inline
      reset-button-type="primary"
      input-background="#f7f8fa"
      :reset-fields-on-reset="false"
      :default-expanded="false"
      @search="handleSearch"
      @reset="handleReset"
    />
    <!-- 表格列表区域：使用 PageDataTable 统一分页 -->
    <PageDataTable
      ref="batchTableRef"
      :data="tableList"
      :columns="tableColumns"
      :total="total"
      :loading="loading"
      row-key="nodeId"
      table-class="business-node-auth-table"
      toolbar-inside
      v-model:page="queryParams.pageNum"
      v-model:limit="queryParams.pageSize"
      @pagination="changePage"
      @selection-change="handleBatchSelectionChange"
    >
      <template #toolbar>
        <BatchAuditButton :count="batchSelectedCount" item-name="业务节点" text="批量审批" @click="openBatchAudit" />
      </template>
      <!-- 审批状态：waiting审批中 finish审批通过 back审批驳回 cancel注销 -->
      <template #approvalStatus="{ row }">
        <dict-tag :options="wf_business_status" :value="row.approvalStatus" />
      </template>
      <template #actions="{ row }">
        <div>
          <el-button type="primary" link @click="openDetail(row)">详情</el-button>
          <!-- 审核权限由后端 canAudit 字段统一控制 -->
          <el-button v-if="row.canAudit" type="primary" link @click="openApprove(row)">审核</el-button>
        </div>
      </template>
    </PageDataTable>

    <!-- 批量审批弹窗：预览已勾选的业务节点认证申请，统一提交审批结果与意见 -->
    <BatchAuditDialog
      v-model="batchAuditVisible"
      :rows="batchSelectedRows"
      :columns="batchAuditColumns"
      :loading="batchSubmitting"
      row-key="nodeId"
      title="批量审批"
      @confirm="handleBatchConfirm"
    />
  </div>
</template>

<script lang="ts" setup name="BusinessNodeAuth">
import { computed, reactive, ref, onMounted, watch } from 'vue';
import type { BatchAuditColumn, PageQueryFieldConfig } from '@trustspace/components';
import { BatchAuditButton, BatchAuditDialog, PageQueryForm, useBatchAudit } from '@trustspace/components';
import PageDataTable from '@/components/PageDataTable/index.vue';
import type { PageTableColumn } from '@/components/PageDataTable/types';
import { batchAuditBusinessNodeAuth, listBusinessNodeAuth } from '@/api/businessNode/auth';

const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { wf_business_status } = toRefs<any>(proxy?.useDict('wf_business_status'));

/** 审批状态选项（字典 wf_business_status：waiting审批中 finish审批通过 back审批驳回 cancel注销） */
const approvalStatusOptions = computed(() => wf_business_status.value || []);

// 初始化列表查询参数
const initQuery = () => ({
  approvalNo: '',
  srvnodeIdentityid: '',
  entryName: '',
  submitTime: [] as string[],
  approvalStatus: '',
  submitBeginTime: '',
  submitEndTime: '',
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive(initQuery());
const queryFormRef = ref<InstanceType<typeof PageQueryForm>>();
const tableList = ref<Record<string, any>[]>([]);
const total = ref(0);
const loading = ref(false);

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  {
    prop: 'approvalNo',
    label: '审核单号',
    type: 'input',
    placeholder: '请输入审核单号',
    clearable: true
  },
  {
    prop: 'srvnodeIdentityid',
    label: '业务节点标识码',
    type: 'input',
    placeholder: '请输入业务节点标识码',
    clearable: true
  },
  {
    prop: 'entryName',
    label: '业务节点名称',
    type: 'input',
    placeholder: '请输入业务节点名称',
    clearable: true
  },
  {
    prop: 'submitTime',
    label: '申请时间',
    type: 'daterange',
    startPlaceholder: '开始日期',
    endPlaceholder: '结束日期',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD',
    rangeSeparator: '-',
    clearable: true
  },
  {
    prop: 'approvalStatus',
    label: '审核状态',
    type: 'select',
    placeholder: '请选择审核状态',
    clearable: true,
    options: approvalStatusOptions.value
  }
]);

// 表格列配置（PageDataTable）：审核状态列与操作列沿用原有单元格逻辑与样式
/**
 * 批量审批：勾选管理 + 弹窗开关 + 提交
 * submitFn 为适配层：把通用 payload 映射为后端 Bo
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
  rowKey: 'nodeId',
  submitFn: ({ rows, result, opinion }) =>
    batchAuditBusinessNodeAuth({
      // 字段映射（Apifox + 后端确认）：recordId ← 行 serviceNodeRecordId，approveId ← 行 approveId；
      // nodeId、serviceNodeType 为通过时必填，驳回时不传
      items: rows.map((row) => ({
        recordId: String(row.serviceNodeRecordId ?? ''),
        approveId: String(row.approveId ?? ''),
        ...(result === 'agree' ? { nodeId: row.nodeId, serviceNodeType: String(row.serviceNodeType ?? '') } : {})
      })),
      approved: result === 'agree',
      message: opinion
    }),
  onSuccess: () => loadTableData()
});

/** 批量审批弹窗预览列 */
const batchAuditColumns: BatchAuditColumn[] = [
  { prop: 'approvalNo', label: '审核单号', minWidth: 160 },
  { prop: 'entryName', label: '业务节点名称', minWidth: 150 },
  { prop: 'serviceNodeType', label: '申请类型', width: 100, formatter: (row) => getServiceNodeTypeText(row.serviceNodeType) },
  { prop: 'approvalStatus', label: '审核状态', width: 100, formatter: (row) => getAuditStatusText(row.approvalStatus) }
];

const tableColumns = computed<PageTableColumn[]>(() => [
  // 勾选列：仅后端判定可审批（canAudit）的行可选，配合批量审批弹窗使用
  { type: 'selection', label: '', width: 50, align: 'center', fixed: 'left', selectable: batchSelectable },
  { prop: 'approvalNo', label: '审核单号', width: 160, fixed: 'left', showOverflowTooltip: true, formatter: (value) => emptyCellFormatter(value) },
  { prop: 'entryName', label: '业务节点名称', minWidth: 120, showOverflowTooltip: true, formatter: (value) => emptyCellFormatter(value) },
  { prop: 'serviceNodeType', label: '申请类型', minWidth: 110, align: 'center', formatter: (value) => getServiceNodeTypeText(value) },
  { prop: 'srvnodeIdentityid', label: '业务节点标识码', minWidth: 170, showOverflowTooltip: true, formatter: (value) => emptyCellFormatter(value) },
  { prop: 'serviceUrl', label: 'IP地址', minWidth: 150, formatter: (value) => emptyCellFormatter(value) },
  { prop: 'apiUrl', label: '域名', minWidth: 190, showOverflowTooltip: true, formatter: (value) => emptyCellFormatter(value) },
  { prop: 'createTime', label: '申请时间', minWidth: 180, formatter: (value) => emptyCellFormatter(value) },
  { prop: 'approvalStatus', label: '审核状态', minWidth: 120, align: 'center', slot: 'approvalStatus' },
  { label: '操作', width: 120, fixed: 'right', slot: 'actions' }
]);

// 组装列表接口查询参数，移除仅供日期组件使用的字段
const getApiQueryParams = () => {
  const params: Record<string, any> = { ...queryParams };
  delete params.submitTime;
  return params;
};

// 加载业务节点认证列表数据
const loadTableData = async () => {
  // 列表刷新（查询/重置/翻页/初始化）时清空勾选，避免带着旧数据提交批量审批
  clearBatchSelection();
  loading.value = true;
  try {
    const res = await listBusinessNodeAuth(getApiQueryParams());
    tableList.value = res.rows || [];
    total.value = res.total || 0;
  } finally {
    loading.value = false;
  }
};

// 审批状态文案转换
const getAuditStatusText = (value?: string) => {
  if (value === undefined || value === null || value === '') return '无';
  return approvalStatusOptions.value.find((item: any) => item.value === value)?.label || value;
};

// 申请类型：0注册 1更新 2注销
const serviceNodeTypeOptions = [
  { label: '注册', value: '0' },
  { label: '更新', value: '1' },
  { label: '注销', value: '2' }
];

// 获取申请类型展示文本
const getServiceNodeTypeText = (value?: string | number) => {
  if (value === undefined || value === null || value === '') return '无';
  return serviceNodeTypeOptions.find((item) => item.value === String(value))?.label || String(value);
};

/** 单元格空值占位：无值时统一显示「无」（PageDataTable 列格式化函数入参为单元格值） */
const emptyCellFormatter = (value: unknown) => (value === undefined || value === null || value === '' ? '无' : String(value));

// 将日期范围转换为接口要求的申请开始时间和结束时间
const handleDateChange = (val?: string[]) => {
  if (val && val.length === 2) {
    queryParams.submitBeginTime = `${val[0]} 00:00:00`;
    queryParams.submitEndTime = `${val[1]} 23:59:59`;
    return;
  }

  queryParams.submitBeginTime = '';
  queryParams.submitEndTime = '';
};

watch(
  () => queryParams.submitTime,
  (val) => {
    handleDateChange(val);
  },
  { deep: true, immediate: true }
);

// 打开业务节点认证详情页
const openDetail = (row: Record<string, any>) => {
  router.push(`/businessNodeAuthDetail/businessNodeAuthDetail/${row.serviceNodeRecordId}`);
};

// 以审核模式打开业务节点认证详情页
const openApprove = (row: Record<string, any>) => {
  router.push({ path: `/businessNodeAuthDetail/businessNodeAuthDetail/${row.serviceNodeRecordId}`, query: { mode: 'approve' } });
};

// 根据当前条件查询并重置到第一页
const handleSearch = () => {
  queryParams.pageNum = 1;
  loadTableData();
};

// 重置查询条件并重新加载列表
const handleReset = () => {
  Object.assign(queryParams, initQuery());
  handleDateChange(queryParams.submitTime);
  loadTableData();
};

// 响应分页变化并重新加载列表
const changePage = () => {
  loadTableData();
};

// 页面初始化时加载列表数据
onMounted(() => {
  loadTableData();
});
</script>

<style lang="scss" scoped></style>
