<!--
  标题：         dataAnalysis/connectorAccess/detail/index.vue
  功能：         连接器接入分析-在线分析详情（连接器接入统计列表）
  说明：         蓝湖「连接器接入分析-详情」；PageQueryForm + PageDataTable；返回分析看板
  当前版本：     1.4
  创建信息：     Created by 郭旭东 on 2026-08-12
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-09-16
  修改内容：      表格空值展示由“--”/“-”改为“无”
  修改人：        郭旭东
  修改时间：      2026-08-18
  修改内容：      查询区改为默认收起
  修改人：        郭旭东
  修改时间：      2026-08-12
  修改内容：      初始接入连接器接入统计分页查询与导出
  修改人：        郭旭东
  修改时间：      2026-08-12
  修改内容：      按蓝湖稿核对查询项与表格列（连接器标识、最近离线时间、时长单位 min）
  修改人：        郭旭东
  修改时间：      2026-09-10
  修改内容：      连接器状态 / 运行状态改用 list-status-tone 公共样式
  修改人：        沈鑫
  修改时间：      2026-11-13
  修改内容：      连接器状态/运行状态改用字典 connector_status、connector_running_status 渲染（dict-tag），移除本地状态选项与 statusTone 五色体系
-->
<template>
  <div class="list-page connector-access-detail">
    <div class="detail-title-bar" @click="handleGoBack">
      <img src="@/assets/images/back.png" alt="返回" />
      <span class="page-title">返回</span>
    </div>

    <PageQueryForm
      ref="queryFormRef"
      :model="queryParams"
      :fields="queryFields"
      :loading="loading"
      label-width="95px"
      actions-inline
      :actions-col-span="12"
      reset-button-type="primary"
      input-background="#f7f8fa"
      :reset-fields-on-reset="false"
      :default-expanded="false"
      @search="handleSearch"
      @reset="handleReset"
    />

    <PageDataTable
      :data="tableList"
      :columns="tableColumns"
      :total="total"
      :loading="loading"
      row-key="connectorId"
      v-model:page="queryParams.pageNum"
      v-model:limit="queryParams.pageSize"
      stripe
      toolbar-inside
      table-class="data-table"
      @pagination="handlePagination"
    >
      <template #toolbar>
        <el-button type="primary" class="export-btn" :loading="exportLoading" @click="handleExport">
          <svg class="svg-icon" aria-hidden="true">
            <use xlink:href="#icon-downloadBtn"></use>
          </svg>
          导出
        </el-button>
      </template>
      <template #status="{ row }">
        <dict-tag :options="connector_status" :value="row.status" />
      </template>
      <template #runningStatus="{ row }">
        <dict-tag :options="connector_running_status" :value="row.runningStatus" />
      </template>
    </PageDataTable>
  </div>
</template>

<script lang="ts" setup name="ConnectorAccessDetail">
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRouter } from 'vue-router';
import type { PageQueryFieldConfig } from '@trustspace/components';
import { PageQueryForm } from '@trustspace/components';
import PageDataTable from '@/components/PageDataTable/index.vue';
import type { PageTableColumn } from '@/components/PageDataTable/types';
import { exportConnectorAccessPage, listConnectorAccessPage } from '@/api/dataAnalysis/connectorAccess';
import type { ConnectorAccessDetailVO, ConnectorAccessFormQuery, ConnectorAccessPageQuery } from '@/api/dataAnalysis/connectorAccess/types';

const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
// 连接器状态（0 禁用/1 启用/2 注销）与运行状态（1 在线/2 离线/3 异常）字典
const { connector_type, connector_status, connector_running_status } = toRefs<any>(
  proxy?.useDict('connector_type', 'connector_status', 'connector_running_status')
);

const queryFormRef = ref<InstanceType<typeof PageQueryForm>>();
const loading = ref(false);
const exportLoading = ref(false);
const total = ref(0);
const tableList = ref<ConnectorAccessDetailVO[]>([]);

const initQuery = (): ConnectorAccessFormQuery => ({
  ownerIdentityName: '',
  connectorName: '',
  identityId: '',
  status: '',
  joinTime: null,
  joinTimeQuery: undefined,
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive<ConnectorAccessFormQuery>(initQuery());

/**
 * 查询区（蓝湖）：
 * 接入主体名称 / 连接器名称 / 连接器标识 / 连接器状态 / 接入时间
 */
const queryFields = computed<PageQueryFieldConfig[]>(() => [
  {
    prop: 'ownerIdentityName',
    label: '接入主体名称',
    type: 'input',
    placeholder: '请输入接入主体名称',
    row: 1
  },
  {
    prop: 'connectorName',
    label: '连接器名称',
    type: 'input',
    placeholder: '请输入连接器名称',
    row: 1
  },
  {
    prop: 'identityId',
    label: '连接器标识',
    type: 'input',
    placeholder: '请输入连接器标识',
    row: 1
  },
  {
    prop: 'status',
    label: '连接器状态',
    type: 'select',
    options: connector_status.value || [],
    placeholder: '请选择连接器状态',
    row: 1
  },
  {
    prop: 'joinTime',
    label: '接入时间',
    type: 'daterange',
    row: 1,
    valueFormat: 'YYYY-MM-DD',
    format: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  }
]);

/** 空值展示为「无」 */
const formatCellText = (value: unknown) => {
  if (value === undefined || value === null || value === '') return '无';
  return String(value);
};

/** 连接器类型文案（字典 connector_type） */
const formatConnectorType = (value: unknown) => {
  const list = connector_type.value || [];
  const hit = list.find((item: any) => String(item.value) === String(value));
  return hit?.label || formatCellText(value);
};

/** 时长分钟：蓝湖展示原始分钟数 */
const formatDurationMin = (value: unknown) => {
  if (value === undefined || value === null || value === '') return '无';
  const minutes = Number(value);
  return Number.isFinite(minutes) ? String(minutes) : '无';
};

/**
 * 表格列（蓝湖）：
 * 序号 / 连接器名称 / 接入主体名称 / 连接器标识 / 连接器状态 / 连接器类型 /
 * 接入时间 / 运行状态 / 最近离线时间 / 在线时长(min) / 离线时长(min)
 */
const tableColumns = computed<PageTableColumn[]>(() => {
  void connector_type.value;
  return [
    { type: 'index', label: '序号', width: 70, align: 'center', fixed: 'left' },
    {
      prop: 'connectorName',
      label: '连接器名称',
      minWidth: 150,
      showOverflowTooltip: true,
      formatter: (value) => formatCellText(value)
    },
    {
      prop: 'ownerIdentityName',
      label: '接入主体名称',
      minWidth: 140,
      showOverflowTooltip: true,
      formatter: (value) => formatCellText(value)
    },
    {
      prop: 'identityId',
      label: '连接器标识',
      minWidth: 140,
      showOverflowTooltip: true,
      formatter: (value) => formatCellText(value)
    },
    {
      prop: 'status',
      label: '连接器状态',
      width: 110,
      slot: 'status'
    },
    {
      prop: 'connectorType',
      label: '连接器类型',
      minWidth: 120,
      showOverflowTooltip: true,
      formatter: (value) => formatConnectorType(value)
    },
    {
      prop: 'joinTime',
      label: '接入时间',
      minWidth: 170,
      showOverflowTooltip: true,
      formatter: (value) => formatCellText(value)
    },
    {
      prop: 'runningStatus',
      label: '运行状态',
      width: 100,
      slot: 'runningStatus'
    },
    {
      prop: 'lastOfflineTime',
      label: '最近离线时间',
      minWidth: 170,
      formatter: (value) => formatCellText(value)
    },
    {
      prop: 'onlineDurationMin',
      label: '在线时长(min)',
      minWidth: 130,
      formatter: (value) => formatDurationMin(value)
    },
    {
      prop: 'offlineDurationMin',
      label: '离线时长(min)',
      minWidth: 130,
      fixed: 'right',
      formatter: (value) => formatDurationMin(value)
    }
  ];
});

/** 组装列表/导出请求参数 */
const buildListQuery = (): ConnectorAccessPageQuery => {
  const joinTime = queryParams.joinTime;
  return {
    ownerIdentityName: queryParams.ownerIdentityName || undefined,
    connectorName: queryParams.connectorName || undefined,
    identityId: queryParams.identityId || undefined,
    status: queryParams.status || undefined,
    joinTimeQuery: joinTime?.length === 2 ? `${joinTime[0]},${joinTime[1]}` : undefined,
    pageNum: queryParams.pageNum,
    pageSize: queryParams.pageSize
  };
};

const loadTableData = async () => {
  loading.value = true;
  try {
    const res = await listConnectorAccessPage(buildListQuery());
    tableList.value = res?.rows || [];
    total.value = res?.total || 0;
  } catch {
    tableList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

const handleSearch = () => {
  queryParams.pageNum = 1;
  loadTableData();
};

const handleReset = () => {
  Object.assign(queryParams, initQuery());
  loadTableData();
};

const handlePagination = () => {
  loadTableData();
};

const handleExport = async () => {
  exportLoading.value = true;
  try {
    const { pageNum: _pageNum, pageSize: _pageSize, ...exportQuery } = buildListQuery();
    await exportConnectorAccessPage(exportQuery);
  } finally {
    exportLoading.value = false;
  }
};

const handleGoBack = () => {
  if (window.history.length > 1) {
    router.back();
    return;
  }
  router.push({ path: '/dataAnalysis/connectorAccess' });
};

onMounted(() => {
  loadTableData();
});
</script>

<style lang="scss" scoped>
.connector-access-detail {
  padding-top: 0;

  .detail-title-bar {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    width: 100%;
    height: 56px;
    margin-bottom: 16px;
    padding: 0 20px;
    box-sizing: border-box;
    background: #fff;
    border-radius: 8px;
    cursor: pointer;
    user-select: none;

    img {
      width: 16px;
      height: 16px;
      margin-right: 8px;
    }

    .page-title {
      color: #333;
      font-size: 16px;
      font-weight: 500;
      line-height: 24px;
    }
  }

  .export-btn {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }

  .svg-icon {
    width: 16px;
    height: 16px;
    fill: currentColor;
  }

  :deep(.query-card) {
    overflow: hidden;
    border-radius: 8px !important;
  }
}
</style>
