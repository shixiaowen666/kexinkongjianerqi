<!--
  标题：         连接器认证管理
  功能：         查询并展示连接器认证申请记录
  说明：         包含多条件筛选、列表分页、审核状态展示、详情/审核操作、新建编辑弹窗能力
  当前版本：     1.3
  创建信息：     Created by 曹奇虎 on 2026-06-09
  修改记录：
  修改人：        曹奇虎
    - 2026-06-09：参考 demoIndex 页面排版完成连接器认证列表、新建编辑弹窗与 API 接入结构
    - 2026-08-10：按设计稿调整字段与筛选，新增申请类型 applyType，移除接入主体
  修改人：        郭旭东
    - 2026-08-14：查询区改用 PageQueryForm
    - 2026-09-14：审核状态后新增「总流程状态」（字段 overallApprovalStatus，公共色阶样式）
    - 2026-09-14：列表删除「当前审核节点」列
    - 2026-09-14：删除「总流程状态」；审核状态后新增「连接器状态」（currentNodeName / current_approval_node_type）
    - 2026-09-14：列表「审核状态」取原总流程状态字段 overallApprovalStatus（字典仍为 wf_business_status）
    - 2026-09-14：查询区审核状态筛选入参改为 overallApprovalStatus
  修改人：        沈鑫
    - 2026-10-23：新增批量审核（通用组件 BatchAudit），列表支持多选，仅审核中（canAudit）的数据可选
    -  2026-10-27：批量审核组件迁入公共包 @trustspace/components，导入改为统一包入口
    -  2026-11-09：分页器统一固定底部：卡片套用全局 fixed-pagination-card 公共规范，表格启用 height=100% 内部滚动，移除页内重复的卡片高度/内边距样式
  修改人：        yaolei
    -  2026-11-23：列表 loadTableData 加临时假数据兜底（接口空/异常时撑列表，canAudit=true 让审核按钮出现便于进入审核页），联调后删除
-->
<template>
  <div class="list-page">
    <!-- 查询条件卡片 -->
    <PageQueryForm
      :model="queryParams"
      :fields="queryFields"
      label-width="110px"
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
        <el-button type="primary" class="export-btn" @click="handleExport">
          <svg class="svg-icon" aria-hidden="true">
            <use xlink:href="#icon-downloadBtn"></use>
          </svg>
          导出
        </el-button>
        <BatchAuditButton :count="batchSelectedCount" item-name="连接器" @click="openBatchAudit" />
      </div>
      <el-table
        ref="batchTableRef"
        v-loading="loading"
        :data="tableList"
        border
        class="auth-table"
        row-key="applyCode"
        height="100%"
        @selection-change="handleBatchSelectionChange"
      >
        <el-table-column type="selection" width="50" fixed="left" align="center" :selectable="batchSelectable" />
        <el-table-column type="index" label="序号" width="70" fixed="left" />
        <el-table-column prop="applyCode" label="审核单号" width="160" fixed="left" :formatter="emptyCellFormatter" />
        <el-table-column prop="connectorName" label="连接器名称" min-width="170" show-overflow-tooltip :formatter="emptyCellFormatter" />
        <el-table-column prop="applyType" label="申请类型" min-width="110">
          <template #default="{ row }">{{ getApplyTypeText(row.applyType) }}</template>
        </el-table-column>
        <el-table-column prop="supplierName" label="供应商名称" min-width="150" show-overflow-tooltip :formatter="emptyCellFormatter" />
        <el-table-column prop="connectorVersion" label="版本号" min-width="110" show-overflow-tooltip :formatter="emptyCellFormatter" />
        <el-table-column prop="overallApprovalStatus" label="审核状态" min-width="120" align="center">
          <template #default="{ row }"><dict-tag :options="wf_business_status" :value="row.overallApprovalStatus" /></template>
        </el-table-column>
        <el-table-column prop="currentNodeName" label="连接器状态" min-width="180" align="center" show-overflow-tooltip>
          <template #default="{ row }"><dict-tag :options="current_approval_node_type" :value="row.currentNodeName" /></template>
        </el-table-column>
        <el-table-column prop="applyTime" label="申请时间" min-width="180" :formatter="emptyCellFormatter" />
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <div>
              <el-button type="primary" link @click="openDetail(row)">详情</el-button>
              <el-button v-if="row.canAudit" type="primary" link @click="handleApprove(row)">审核</el-button>
            </div>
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
    <!-- 页面预览 -->
    <FileViewer v-if="showPreview" :is-dialog="false" :file-url="previewFileUrl" />

    <!-- 弹框预览 -->

    <FileViewer v-model="showDialogPreview" :file-url="previewFileUrl" />

    <BatchAuditDialog
      v-model="batchDialogVisible"
      :rows="batchSelectedRows"
      :columns="batchAuditColumns"
      :loading="batchSubmitting"
      row-key="applyCode"
      @confirm="handleBatchConfirm"
    />
  </div>
</template>

<script lang="ts" setup name="ConnectorAuth">
import { reactive, ref, onMounted, getCurrentInstance, toRefs, computed } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { ElMessage } from 'element-plus';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';
import FileViewer from '@/components/FileViewer/index.vue';
import { BatchAuditButton, BatchAuditDialog, useBatchAudit } from '@trustspace/components';
import type { BatchAuditColumn } from '@trustspace/components';
import { listConnectorInfo } from '@/api/connector/auth';
import { ConnectorInfoVO } from '@/api/connector/auth/types';
import { batchAuditTask } from '@/api/workflow/task';

const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { wf_business_status, current_approval_node_type } = toRefs<any>(proxy?.useDict('wf_business_status', 'current_approval_node_type'));

/** 申请类型选项，后端无字典，按接口注释（0注册 1编辑 2注销）本地维护 */
const APPLY_TYPE_OPTIONS = [
  { value: '0', label: '注册' },
  { value: '1', label: '更新' },
  { value: '2', label: '注销' }
];

// 初始化查询参数
const initQuery = () => ({
  connectorName: '',
  applyType: '',
  supplierName: '',
  overallApprovalStatus: '',
  applyCode: '',
  applyTimeQuery: '',
  applyTimeRange: [] as string[],
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive(initQuery());
const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'connectorName', label: '连接器名称', type: 'input', placeholder: '请输入连接器名称' },
  { prop: 'applyType', label: '申请类型', type: 'select', options: APPLY_TYPE_OPTIONS, placeholder: '请选择申请类型' },
  { prop: 'supplierName', label: '供应商名称', type: 'input', placeholder: '请输入供应商名称' },
  { prop: 'overallApprovalStatus', label: '审核状态', type: 'select', options: wf_business_status.value, placeholder: '请选择审核状态' },
  {
    prop: 'applyTimeRange',
    label: '申请时间',
    type: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  },
  { prop: 'applyCode', label: '审核单号', type: 'input', placeholder: '请输入审核单号' }
]);
const showPreview = ref(false);
const showDialogPreview = ref(false);
const previewFileUrl = 'http://192.168.2.36:81/EnterpriseIcon.svg';
// 表格当前页数据、勾选行、总条数、加载状态
const tableList = ref<ConnectorInfoVO[]>([]);
const total = ref(0);
const loading = ref(false);

// 日期变化：补齐后端需要的起止时间，并用逗号拼接传参
const handleDateChange = (val?: string[]) => {
  queryParams.applyTimeQuery = val && val.length === 2 ? `${val[0]} 00:00:00,${val[1]} 23:59:59` : '';
};

const buildConnectorQuery = () => {
  handleDateChange(queryParams.applyTimeRange);
  // 复制后删除日期范围字段，避免结构赋值产生未使用变量
  const rest = { ...queryParams };
  delete rest.applyTimeRange;
  return rest;
};

// TODO(yaolei): 临时假数据，联调后删除 —— 接口空/异常时撑列表，便于进入审核页查看样式
const mockConnectorList = [
  {
    applyId: '1',
    applyCode: 'CA20261120001',
    connectorName: '示例连接器-数据接入网关',
    applyType: '0',
    supplierName: '示例数据科技公司',
    connectorVersion: 'v1.2.0',
    overallApprovalStatus: '1',
    currentNodeName: '1',
    applyTime: '2026-11-20 10:24:00',
    canAudit: true,
    currentTaskId: '1'
  },
  {
    applyId: '2',
    applyCode: 'CA20261120002',
    connectorName: '示例连接器-实时同步组件',
    applyType: '1',
    supplierName: '示例信息技术有限公司',
    connectorVersion: 'v2.0.1',
    overallApprovalStatus: '1',
    currentNodeName: '1',
    applyTime: '2026-11-21 14:36:00',
    canAudit: true,
    currentTaskId: '2'
  }
] as unknown as ConnectorInfoVO[];

// 加载列表数据
const loadTableData = async () => {
  loading.value = true;
  try {
    const res = await listConnectorInfo(buildConnectorQuery());
    const rows = res.rows || [];
    // TODO(yaolei): 临时假数据兜底，联调后删除 —— 接口返回空时用 mock 撑列表
    if (rows.length) {
      tableList.value = rows;
      total.value = res.total || 0;
    } else {
      tableList.value = mockConnectorList;
      total.value = mockConnectorList.length;
    }
  } catch {
    // TODO(yaolei): 临时假数据兜底，联调后删除 —— 请求异常时用 mock 撑列表
    tableList.value = mockConnectorList;
    total.value = mockConnectorList.length;
  } finally {
    loading.value = false;
  }
};

// 获取申请类型展示文本
const getApplyTypeText = (value?: string | number) => {
  if (value === undefined || value === null || value === '') return '无';
  return APPLY_TYPE_OPTIONS.find((item) => item.value === String(value))?.label || value;
};

/** 单元格空值占位：无值时统一显示「无」 */
const emptyCellFormatter = (_row: unknown, _column: unknown, value: unknown) =>
  value === undefined || value === null || value === '' ? '无' : String(value);

// 导出
const handleExport = () => {
  proxy
    ?.download(
      '/data-trade/connConnectorApply/export',
      {
        ...buildConnectorQuery()
      },
      `连接器信息管理${new Date().getTime()}.xlsx`
    )
    .then(() => {
      ElMessage.success('导出成功');
    });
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
  /** 批量提交：连接器认证审核走工作流任务批量审批，任务ID取列表返回的当前待办任务ID */
  submitFn: ({ rows, result, opinion }) =>
    batchAuditTask({
      taskIds: rows
        .map((row) => row.currentTaskId ?? row.taskId)
        .filter((id) => id != null && id !== '')
        .map((id) => String(id)),
      approved: result === 'agree',
      message: opinion
    }),
  onSuccess: () => loadTableData()
});

/** 批量审核弹窗预览列 */
const batchAuditColumns: BatchAuditColumn[] = [
  { prop: 'applyCode', label: '审核单号', minWidth: 160 },
  { prop: 'connectorName', label: '连接器名称', minWidth: 160 },
  { prop: 'supplierName', label: '供应商名称', minWidth: 140 },
  { prop: 'applyType', label: '申请类型', minWidth: 100, formatter: (row) => String(getApplyTypeText(row.applyType)) }
];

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
  clearSelection();
  loadTableData();
};

// 重置：清空查询条件后重新加载数据
const handleReset = () => {
  Object.assign(queryParams, initQuery());
  clearSelection();
  loadTableData();
};

// 分页切换
const changePage = () => {
  clearSelection();
  loadTableData();
};
// 页面初始化
onMounted(() => {
  loadTableData();
});
</script>

<style lang="scss" scoped>
.query-card,
.table-card {
  border: 0;
  border-radius: 8px;
}

/* 卡片 flex 拉伸、表格内部滚动与分页固定由全局 fixed-pagination-card 公共规范承担；保留卡片内容区零内边距以维持原列表宽度 */
.table-card {
  :deep(.el-card__body) {
    padding: 0;
  }
}

.auth-table {
  color: #334155;
  font-size: 13px;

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

.table-toolbar {
  flex-shrink: 0;
  margin-bottom: 16px;

  :deep(.el-button:not(.is-link):not(.is-text):not(.is-circle):not(.is-round)) {
    height: 32px;
    min-height: 32px;
    --el-button-size: 32px;
  }
}

.preview-btn {
  margin-left: 12px;
}
</style>
