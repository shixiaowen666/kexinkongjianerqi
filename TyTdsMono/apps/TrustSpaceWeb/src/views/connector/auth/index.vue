<!--
  标题：         连接器认证管理
  功能：         查询并展示连接器认证申请记录
  说明：         包含多条件筛选、列表分页、审核状态展示、批量审批、详情/审核操作、新建编辑弹窗能力
  当前版本：     1.3
  创建信息：     Created by 曹奇虎 on 2026-06-09
  修改记录：
  修改人：        曹奇虎
    - 2026-06-09：参考 demoIndex 页面排版完成连接器认证列表、新建编辑弹窗与 API 接入结构
    - 2026-08-10：按设计稿调整字段与筛选，新增申请类型 applyType，移除接入主体
  修改人：        郭旭东
    - 2026-08-10：查询区新增审核单号（applyCode），列表文案与查询统一为审核单号
    - 2026-08-10：申请时间 daterange 对齐业务节点认证（占位文案与 220px 样式）
  修改人：        沈鑫
    - 2026-10-27：新增批量审批：列表勾选（仅 canAudit 的行可选）+ 工具栏批量审批按钮 + 审批弹窗，接入 POST /workflow/task/batchAudit；批量入参字段确认：taskIds 取行 currentTaskId
  修改人：        沈鑫
    - 2026-11-13：审核状态列改用字典 wf_business_status 渲染（dict-tag），移除本地圆点配色样式
-->
<template>
  <div class="list-page">
    <!-- 查询条件卡片 -->
    <PageQueryForm
      ref="queryFormRef"
      :model="queryParams"
      :fields="queryFields"
      label-width="92px"
      actions-inline
      :actions-col-span="12"
      reset-button-type="primary"
      input-background="#f7f8fa"
      :reset-fields-on-reset="false"
      :default-expanded="false"
      @search="handleSearch"
      @reset="handleReset"
    />

    <!-- 表格列表区域：使用 PageDataTable 统一工具栏与分页 -->
    <PageDataTable
      ref="batchTableRef"
      :data="tableList"
      :columns="tableColumns"
      :total="total"
      :loading="loading"
      row-key="applyId"
      table-class="auth-table"
      toolbar-inside
      v-model:page="queryParams.pageNum"
      v-model:limit="queryParams.pageSize"
      @pagination="changePage"
      @selection-change="handleBatchSelectionChange"
    >
      <template #toolbar>
        <el-button type="primary" class="export-btn" @click="handleExport">
          <svg class="svg-icon" aria-hidden="true">
            <use xlink:href="#icon-downloadBtn"></use>
          </svg>
          导出
        </el-button>
        <BatchAuditButton :count="batchSelectedCount" item-name="连接器" text="批量审批" @click="openBatchAudit" />
      </template>
      <template #applyType="{ row }">{{ getApplyTypeText(row.applyType) }}</template>
      <template #approvalStatus="{ row }">
        <dict-tag :options="wf_business_status" :value="row.approvalStatus" />
      </template>
      <template #actions="{ row }">
        <div>
          <el-button type="primary" link @click="openDetail(row)">详情</el-button>
          <el-button v-if="row.canAudit" type="primary" link @click="handleApprove(row)">审核</el-button>
        </div>
      </template>
    </PageDataTable>

    <!-- 页面预览 -->
    <FileViewer v-if="showPreview" :is-dialog="false" :file-url="previewFileUrl" />

    <!-- 弹框预览 -->
    <FileViewer v-model="showDialogPreview" :file-url="previewFileUrl" />

    <!-- 批量审批弹窗：预览已勾选的连接器认证申请，统一提交审批结果与意见 -->
    <BatchAuditDialog
      v-model="batchAuditVisible"
      :rows="batchSelectedRows"
      :columns="batchAuditColumns"
      :loading="batchSubmitting"
      row-key="applyId"
      title="批量审批"
      @confirm="handleBatchConfirm"
    />
  </div>
</template>

<script lang="ts" setup name="ConnectorAuth">
import { computed, reactive, ref, onMounted, watch, getCurrentInstance, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { ElMessage } from 'element-plus';
import type { BatchAuditColumn, PageQueryFieldConfig } from '@trustspace/components';
import { BatchAuditButton, BatchAuditDialog, PageQueryForm, useBatchAudit } from '@trustspace/components';
import PageDataTable from '@/components/PageDataTable/index.vue';
import type { PageTableColumn } from '@/components/PageDataTable/types';
import { listConnectorInfo } from '@/api/connector/info';
import { ConnectorInfoVO } from '@/api/connector/info/types';
import { batchAuditTask } from '@/api/connector/auth';
import FileViewer from '@/components/FileViewer/index.vue';
const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { wf_business_status } = toRefs<any>(proxy?.useDict('wf_business_status'));
const showPreview = ref(false);
const showDialogPreview = ref(false);
const previewFileUrl = 'http://192.168.2.36:80/approvelBgIcon.png';

/** 申请类型选项，后端无字典，按接口注释（0注册 1编辑 2注销）本地维护 */
const APPLY_TYPE_OPTIONS = [
  { value: '0', label: '注册' },
  { value: '1', label: '更新' },
  { value: '2', label: '注销' }
];

// 初始化查询参数
const initQuery = () => ({
  applyCode: '',
  connectorName: '',
  applyType: '',
  supplierName: '',
  approvalStatus: '',
  applyTimeRange: [] as string[],
  applyTimeQuery: '',
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive(initQuery());
const queryFormRef = ref<InstanceType<typeof PageQueryForm>>();
// 表格当前页数据、勾选行、总条数、加载状态
const tableList = ref<ConnectorInfoVO[]>([]);
const total = ref(0);
const loading = ref(false);

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  {
    prop: 'connectorName',
    label: '连接器名称',
    type: 'input',
    placeholder: '请输入连接器名称'
  },
  {
    prop: 'applyType',
    label: '申请类型',
    type: 'select',
    options: APPLY_TYPE_OPTIONS,
    placeholder: '请选择申请类型'
  },
  {
    prop: 'supplierName',
    label: '供应商名称',
    type: 'input',
    placeholder: '请输入供应商名称'
  },
  {
    prop: 'approvalStatus',
    label: '审核状态',
    type: 'select',
    options: wf_business_status.value || [],
    placeholder: '请选择审核状态'
  },
  {
    prop: 'applyCode',
    label: '审核单号',
    type: 'input',
    placeholder: '请输入审核单号'
  },
  {
    prop: 'applyTimeRange',
    label: '申请时间',
    type: 'daterange',
    valueFormat: 'YYYY-MM-DD',
    format: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始日期',
    endPlaceholder: '结束日期'
  }
]);

// 加载列表数据
const getApiQueryParams = () => {
  const params: Record<string, any> = { ...queryParams };
  delete params.applyTimeRange;
  return params;
};

const loadTableData = async () => {
  // 列表刷新（查询/重置/翻页/初始化）时清空勾选，避免带着旧数据提交批量审批
  clearBatchSelection();
  loading.value = true;
  try {
    const res = await listConnectorInfo(getApiQueryParams());
    tableList.value = res.rows || [];
    total.value = res.total || 0;
  } finally {
    loading.value = false;
  }
};

// 获取审核状态展示文本
const getAuditStatusText = (value?: string) => {
  if (value === undefined || value === null || value === '') return '无';
  return wf_business_status.value.find((item: any) => item.value === value)?.label || value;
};

// 获取申请类型展示文本
const getApplyTypeText = (value?: string | number) => {
  if (value === undefined || value === null || value === '') return '无';
  return APPLY_TYPE_OPTIONS.find((item) => item.value === String(value))?.label || value;
};

/** 单元格空值占位：无值时统一显示「无」（PageDataTable 列格式化函数入参为单元格值） */
const emptyCellFormatter = (value: unknown) => (value === undefined || value === null || value === '' ? '无' : String(value));

/**
 * 批量审批：勾选管理 + 弹窗开关 + 提交
 * 连接器认证走工作流任务办理，submitFn 需把行数据映射为待办任务 ID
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
  rowKey: 'applyId',
  submitFn: async ({ rows, result, opinion }) => {
    // 字段映射（后端确认）：批量审批走工作流任务，任务 ID 取行 currentTaskId（与详情页 detail.currentTaskId 同源）
    const taskIds = rows.map((row) => row.currentTaskId).filter((id) => id !== undefined && id !== null && id !== '');

    if (!taskIds.length) {
      ElMessage.warning('所选记录缺少待办任务 ID，无法批量审批');
      throw new Error('connector batch audit: missing currentTaskId');
    }

    return batchAuditTask({
      taskIds,
      approved: result === 'agree',
      message: opinion
    });
  },
  onSuccess: () => loadTableData()
});

/** 批量审批弹窗预览列 */
const batchAuditColumns: BatchAuditColumn[] = [
  { prop: 'applyCode', label: '审核单号', minWidth: 160 },
  { prop: 'connectorName', label: '连接器名称', minWidth: 160 },
  { prop: 'applyType', label: '申请类型', width: 100, formatter: (row) => String(getApplyTypeText(row.applyType)) },
  { prop: 'approvalStatus', label: '审核状态', width: 100, formatter: (row) => getAuditStatusText(row.approvalStatus) }
];

// 表格列配置（PageDataTable）：申请类型/审核状态与操作列沿用原有单元格逻辑与样式
const tableColumns = computed<PageTableColumn[]>(() => [
  // 勾选列：仅后端判定可审批（canAudit）的行可选，配合批量审批弹窗使用
  { type: 'selection', label: '', width: 50, align: 'center', fixed: 'left', selectable: batchSelectable },
  { type: 'index', label: '序号', width: 70, fixed: 'left' },
  { prop: 'applyCode', label: '审核单号', width: 160, fixed: 'left', showOverflowTooltip: true, formatter: (value) => emptyCellFormatter(value) },
  { prop: 'connectorName', label: '连接器名称', minWidth: 170, showOverflowTooltip: true, formatter: (value) => emptyCellFormatter(value) },
  { prop: 'applyType', label: '申请类型', minWidth: 110, slot: 'applyType' },
  { prop: 'supplierName', label: '供应商名称', minWidth: 150, showOverflowTooltip: true, formatter: (value) => emptyCellFormatter(value) },
  { prop: 'connectorVersion', label: '版本号', minWidth: 110, showOverflowTooltip: true, formatter: (value) => emptyCellFormatter(value) },
  { prop: 'approvalStatus', label: '审核状态', minWidth: 120, align: 'center', slot: 'approvalStatus' },
  { prop: 'applyTime', label: '申请时间', minWidth: 180, formatter: (value) => emptyCellFormatter(value) },
  { label: '操作', width: 120, fixed: 'right', slot: 'actions' }
]);

// 导出
const handleExport = () => {
  proxy
    ?.download(
      '/basic-support/connConnectorApply/export',
      {
        ...getApiQueryParams()
      },
      `连接器认证管理${new Date().getTime()}.xlsx`
    )
    .then(() => {
      ElMessage.success('导出成功');
    });
};

// 日期变化：补齐后端需要的起止时间，并用逗号拼接传参
const handleDateChange = (val?: string[]) => {
  queryParams.applyTimeQuery = val && val.length === 2 ? `${val[0]} 00:00:00,${val[1]} 23:59:59` : '';
};

watch(
  () => queryParams.applyTimeRange,
  (val) => {
    handleDateChange(val);
  },
  {
    deep: true,
    immediate: true
  }
);

// 跳转详情页面
const openDetail = (row: ConnectorInfoVO) => {
  router.push(`/connectorAuthDetail/connectorAuthDetail/${row.applyId}`);
};

// 跳转审核页面
const handleApprove = (row: ConnectorInfoVO) => {
  router.push({ path: `/connectorAuthDetail/connectorAuthDetail/${row.applyId}`, query: { mode: 'approve' } });
};

// 查询：重置页码后重新加载数据
const handleSearch = () => {
  queryParams.pageNum = 1;
  loadTableData();
};

// 重置：清空查询条件后重新加载数据
const handleReset = () => {
  Object.assign(queryParams, initQuery());
  queryFormRef.value?.clearValidate();
  loadTableData();
};
// 分页切换
const changePage = () => {
  loadTableData();
};

// 页面初始化
onMounted(() => {
  loadTableData();
});
</script>

<style lang="scss" scoped>
.query-card {
  border: 0;
  border-radius: 8px;
}

.query-item-width {
  width: 220px !important;
}

.query-date-picker {
  width: 220px !important;
  --el-date-editor-width: 220px !important;
  --el-date-editor-daterange-width: 220px !important;
  --el-date-editor-datetimerange-width: 220px !important;
}

.query-form {
  :deep(.el-form-item) {
    margin-bottom: 14px;
  }

  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper) {
    min-height: 34px;
    border-radius: 2px;
    background: #f7f8fa;
    box-shadow: none;
    width: 220px !important;
  }

  :deep(.el-date-editor.query-date-picker) {
    width: 220px !important;
    max-width: 220px;
    --el-date-editor-width: 220px !important;
    --el-date-editor-daterange-width: 220px !important;
    --el-date-editor-datetimerange-width: 220px !important;
  }

  :deep(.query-date-picker .el-range-separator) {
    width: auto !important;
    flex: 0 0 auto !important;
    padding: 0 4px;
  }
}

.auth-table {
  color: #334155;
  font-size: 14px;

  :deep(.el-table__header-wrapper th) {
    height: 44px;
    color: #111827;
    font-weight: 600;
    background: #fbfcfe;
  }

  :deep(.el-table__row) {
    height: 44px;
  }
}

.preview-btn {
  margin-left: 12px;
}
</style>
