<!--
  标题：         连接器信息管理
  功能：         查询并展示接入主体下的连接器信息
  说明：         包含多条件筛选、列表分页、连接器类型/运行状态展示、详情弹窗能力
  当前版本：     1.0
  创建信息：     Created by 曹奇虎 on 2026-06-09
  修改记录：
  修改人：        曹奇虎
    - 2026-06-09：参考 demoIndex 页面排版完成连接器信息列表、详情弹窗与 API 接入结构
  修改人：        XXX
    - 2026-08-03：新增「注销」操作，二次确认后调用 forceLogoutConnector 接口
    - 2026-08-04：注销改为复用 changeStatus 接口（status=2），并补充「已注销」状态展示
  修改人：        yaolei
    - 2026-10-22：禁用按钮隐藏条件改为含 BuyerUser 或 MerchantUser 即隐藏
-->
<template>
  <div class="list-page">
    <!-- 查询条件区域 -->
    <PageQueryForm
      ref="queryFormRef"
      :model="queryParams"
      :fields="queryFields"
      label-width="100px"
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
      :data="tableList"
      :columns="tableColumns"
      :total="total"
      :loading="loading"
      row-key="connectorId"
      table-class="connector-table"
      toolbar-inside
      v-model:page="queryParams.pageNum"
      v-model:limit="queryParams.pageSize"
      @pagination="changePage"
    >
      <template #toolbar>
        <el-button type="primary" icon="Plus" @click="handleAdd">新增连接器</el-button>
        <el-button type="primary" plain class="export-btn" @click="handleExport">
          <svg class="svg-icon" aria-hidden="true">
            <use xlink:href="#icon-downloadBtn"></use>
          </svg>
          导出
        </el-button>
      </template>
      <template #status="{ row }">
        <dict-tag :options="connector_status" :value="row.status" />
      </template>
      <template #connectorType="{ row }">
        <span class="connector-type">
          {{ getConnectorTypeText(row.connectorType) }}
        </span>
      </template>
      <template #runningStatus="{ row }">
        <dict-tag :options="connector_running_status" :value="row.runningStatus" />
      </template>
      <template #actions="{ row }">
        <el-button type="primary" link @click="openDetail(row)">详情</el-button>
        <el-button v-if="!hideDisableBtn(row)" type="primary" link @click="handleStatusChange(row)">{{ getStatusActionText(row.status) }}</el-button>
        <el-button type="primary" link v-if="row.status != 2 && row.status != 1" @click="handleForceLogout(row)">注销</el-button>
      </template>
    </PageDataTable>
  </div>
</template>

<script lang="ts" setup name="ConnectorInfo">
import { computed, reactive, ref, onMounted, watch, getCurrentInstance, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import type { PageQueryFieldConfig } from '@trustspace/components';
import { PageQueryForm } from '@trustspace/components';
import PageDataTable from '@/components/PageDataTable/index.vue';
import type { PageTableColumn } from '@/components/PageDataTable/types';
import { changeConnectorStatus, listConnectorNewInfo } from '@/api/connector/info';
import { ConnectorInfoQuery, ConnectorInfoVO } from '@/api/connector/info/types';

type ConnectorInfoFormQuery = ConnectorInfoQuery & {
  joinTimeRange: string[];
};

// 初始化查询参数
const initQuery = (): ConnectorInfoFormQuery => ({
  ownerIdentityName: '',
  connectorName: '',
  identityId: '',
  approvalStatus: 'finish',
  status: '',
  runningStatus: '',
  joinTimeRange: [] as string[],
  joinTimeQuery: '',
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive(initQuery());
const queryFormRef = ref<InstanceType<typeof PageQueryForm>>();
// 表格当前页数据、勾选行、总条数、加载状态
const tableList = ref<ConnectorInfoVO[]>([]);
const selectedRows = ref<ConnectorInfoVO[]>([]);
const total = ref(0);
const loading = ref(false);
const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { connector_type, connector_status, connector_running_status } = toRefs<any>(
  proxy?.useDict('connector_type', 'connector_status', 'connector_running_status')
);

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  {
    prop: 'ownerIdentityName',
    label: '供应商名称',
    type: 'input',
    placeholder: '请输入供应商名称'
  },
  {
    prop: 'connectorName',
    label: '连接器名称',
    type: 'input',
    placeholder: '请输入连接器名称'
  },
  {
    prop: 'identityId',
    label: '唯一标识编码',
    type: 'input',
    placeholder: '请输入唯一标识编码'
  },
  {
    prop: 'status',
    label: '连接器状态',
    type: 'select',
    options: connector_status.value || [],
    placeholder: '请选择连接器状态'
  },
  {
    prop: 'runningStatus',
    label: '运行状态',
    type: 'select',
    options: connector_running_status.value || [],
    placeholder: '请选择运行状态'
  },
  {
    prop: 'joinTimeRange',
    label: '接入时间',
    type: 'daterange',
    valueFormat: 'YYYY-MM-DD',
    format: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  }
]);

// 加载列表数据
const getApiQueryParams = () => {
  const params: Record<string, any> = { ...queryParams };
  delete params.joinTimeRange;
  return params;
};

const loadTableData = async () => {
  loading.value = true;
  try {
    const res = await listConnectorNewInfo(getApiQueryParams());
    tableList.value = res.rows || [];
    total.value = res.total || 0;
  } finally {
    loading.value = false;
  }
};

/** 单元格空值占位：无值时统一显示「无」（PageDataTable 列格式化函数入参为单元格值） */
const emptyCellFormatter = (value: unknown) => (value === undefined || value === null || value === '' ? '无' : String(value));

// 表格列配置（PageDataTable）：连接器状态/类型与运行状态、操作列沿用原有单元格逻辑与样式
const tableColumns = computed<PageTableColumn[]>(() => [
  { type: 'index', label: '序号', width: 70, align: 'center', fixed: 'left' },
  { prop: 'connectorName', label: '连接器名称', minWidth: 170, showOverflowTooltip: true, formatter: (value) => emptyCellFormatter(value) },
  { prop: 'ownerIdentityName', label: '供应商名称', minWidth: 170, showOverflowTooltip: true, formatter: (value) => emptyCellFormatter(value) },
  { prop: 'identityId', label: '唯一标识编码', minWidth: 170, showOverflowTooltip: true, formatter: (value) => emptyCellFormatter(value) },
  { prop: 'status', label: '连接器状态', minWidth: 120, align: 'center', slot: 'status' },
  { prop: 'connectorType', label: '连接器类型', minWidth: 200, align: 'center', slot: 'connectorType' },
  { prop: 'joinTime', label: '接入时间', minWidth: 180, formatter: (value) => emptyCellFormatter(value) },
  { prop: 'runningStatus', label: '运行状态', minWidth: 120, align: 'center', slot: 'runningStatus' },
  { label: '操作', width: 180, fixed: 'right', slot: 'actions' }
]);

// 导出连接器信息列表
const handleExport = () => {
  // const connectorIds = selectedRows.value
  //   .map((item) => item.connectorId)
  //   .filter(Boolean)
  //   .join(',');
  const exportParams = {
    ...getApiQueryParams()
  };

  proxy?.download('/basic-support/connConnector/export', exportParams, `连接器信息管理${new Date().getTime()}.xlsx`).then(() => {
    ElMessage.success('导出成功');
  });
};

// 获取连接器状态操作文本
const getStatusActionText = (value?: string) => {
  return value === '1' ? '禁用' : '启用';
};

/**
 * 隐藏启用/禁用按钮：
 * - 已注销 status=2
 * - 业务身份含 BuyerUser（买）或 MerchantUser（卖）任一即隐藏
 */
const hideDisableBtn = (row: ConnectorInfoVO) => {
  const types = (row.businessIdentities || []).map((item: { identityType?: string }) => item.identityType);
  const isBuyer = types.includes('BuyerUser');
  const isSeller = types.includes('MerchantUser');
  return String(row.status) === '2' || isBuyer || isSeller;
};

// // 获取连接器类型展示样式
// const getConnectorTypeClass = (value?: number | string) => {
//   if (String(value) === '1') return 'standard';
//   if (String(value) === '2') return 'full';
//   return 'other';
// };

// 获取连接器类型展示文本
const getConnectorTypeText = (value?: number | string) => {
  if (value === undefined || value === null || value === '') return '无';
  return connector_type.value.find((item: any) => item.value === String(value))?.label || '其他';
};

// 日期变化：补齐后端需要的起止时间，并用逗号拼接传参
const handleDateChange = (val?: string[]) => {
  queryParams.joinTimeQuery = val && val.length === 2 ? `${val[0]} 00:00:00,${val[1]} 23:59:59` : '';
};

watch(
  () => queryParams.joinTimeRange,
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
  router.push(`/connectorInfoDetail/connectorInfoDetail/${row.connectorId}`);
};

// 启用/禁用连接器
const handleStatusChange = async (row: ConnectorInfoVO) => {
  const nextStatus = row.status === '1' ? '0' : '1';
  const actionText = getStatusActionText(row.status);
  await proxy?.$modal.confirm(`是否确认${actionText}连接器“${row.connectorName}”？`);
  await changeConnectorStatus({
    connectorId: row.connectorId,
    status: nextStatus
  });
  proxy?.$modal.msgSuccess(`${actionText}成功`);
  loadTableData();
};

// 注销连接器：与启用/禁用共用 changeStatus 接口，status 传 2，不可恢复，二次确认后执行
const handleForceLogout = async (row: ConnectorInfoVO) => {
  await ElMessageBox.confirm(`注销后连接器“${row.connectorName}”将立即断开接入并回收接入资格，且无法恢复，是否继续？`, '注销确认', {
    type: 'warning',
    confirmButtonText: '确认注销',
    cancelButtonText: '取消',
    confirmButtonClass: 'el-button--danger'
  });

  await changeConnectorStatus({
    connectorId: row.connectorId,
    status: '2'
  });
  proxy?.$modal.msgSuccess('注销成功');
  loadTableData();
};

// 查询：重置页码后重新加载数据
const handleSearch = () => {
  queryParams.pageNum = 1;
  selectedRows.value = [];
  loadTableData();
};

// 重置：清空查询条件后重新加载数据
const handleReset = () => {
  Object.assign(queryParams, initQuery());
  selectedRows.value = [];
  queryFormRef.value?.clearValidate();
  loadTableData();
};
const handleAdd = () => {
  router.push('/connectorInfoForm/connectorInfoForm');
};
// 分页切换
const changePage = () => {
  selectedRows.value = [];
  loadTableData();
};

// 页面初始化
onMounted(() => {
  loadTableData();
});
</script>

<style lang="scss" scoped>
.connector-page {
  background: #fff;
}

.query-card {
  border: 0;
  border-radius: 8px;
}

.query-item-width,
.query-date-picker {
  width: 220px !important;
}

.query-date-picker {
  --el-date-editor-width: 220px !important;
  --el-date-editor-daterange-width: 220px !important;
  --el-date-editor-datetimerange-width: 220px !important;
}

.query-form {
  :deep(.el-form-item) {
    margin-bottom: 14px;
  }

  :deep(.el-form-item__label) {
    color: #1f2d3d;
    font-weight: 00;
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

.connector-table {
  color: #1f2937;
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

</style>
