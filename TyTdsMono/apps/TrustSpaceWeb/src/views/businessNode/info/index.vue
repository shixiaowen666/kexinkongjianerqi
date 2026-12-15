<!--
  标题：         业务节点信息管理
  功能：         查询并展示业务节点信息
  说明：         包含多条件筛选、列表分页、新建/编辑跳转、详情跳转、启用禁用二次确认能力；查询区使用 PageQueryForm
  当前版本：     1.1
  创建信息：     Created by 曹奇虎 on 2026-06-10
  修改记录：
  修改人：        曹奇虎
    - 2026-06-10：参考连接器信息管理页面完成业务节点列表、新建编辑、详情路由接入
  修改人：        郭旭东
    - 2026-09-17：查询区对齐 PageQueryForm 规范，label-width 调整为 140px 避免标签截断
-->
<template>
  <div class="list-page">
    <!-- 查询条件区域 -->
    <PageQueryForm
      ref="queryFormRef"
      :model="queryParams"
      :fields="queryFields"
      label-width="95px"
      actions-inline
      reset-button-type="primary"
      input-background="#f7f8fa"
      :reset-fields-on-reset="false"
      @search="handleSearch"
      @reset="handleReset"
    />
    <!-- 表格列表区域：使用 PageDataTable 统一工具栏与分页 -->
    <PageDataTable
      :data="tableList"
      :columns="tableColumns"
      :total="total"
      :loading="loading"
      row-key="nodeId"
      table-class="business-node-table"
      toolbar-inside
      v-model:page="queryParams.pageNum"
      v-model:limit="queryParams.pageSize"
      @pagination="changePage"
    >
      <template #toolbar>
        <el-button type="primary" icon="Plus" @click="openCreate">新建业务节点</el-button>
      </template>
      <template #nodeStatus="{ row }">
        <dict-tag :options="business_node_status" :value="row.nodeStatus" />
      </template>
      <template #identityStatus="{ row }">
        <dict-tag :options="node_identity_status" :value="row.identityStatus" />
      </template>
      <template #isOnline="{ row }">
        <dict-tag :options="node_online_status" :value="row.isOnline" />
      </template>
      <template #actions="{ row }">
        <div>
          <el-button type="primary" link @click="openDetail(row)">详情</el-button>
          <el-button
            v-hasPermi="['basicsupport:connConnector:statusCancel']"
            v-if="isCancellableNode(row)"
            type="primary"
            link
            @click="openCancel(row)"
            >注销</el-button
          >
          <el-button
            v-hasPermi="['basicsupport:connConnector:statusDisabled']"
            v-if="isIdentityEnabled(row)"
            type="primary"
            link
            @click="handleStatusChange(row)"
            >禁用</el-button
          >
          <el-button
            v-hasPermi="['basicsupport:connConnector:statusEnabled']"
            v-if="isIdentityDisabled(row)"
            type="primary"
            link
            @click="handleStatusChange(row)"
            >启用</el-button
          >
          <el-button v-if="isEditableNode(row)" type="primary" link @click="openEdit(row)">编辑</el-button>
        </div>
      </template>
    </PageDataTable>
  </div>
</template>

<script lang="ts" setup name="BusinessNodeInfo">
import { computed, reactive, ref, onMounted, watch, getCurrentInstance, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import type { PageQueryFieldConfig } from '@trustspace/components';
import { PageQueryForm } from '@trustspace/components';
import PageDataTable from '@/components/PageDataTable/index.vue';
import type { PageTableColumn } from '@/components/PageDataTable/types';
import { changeBusinessNodeStatus, cancelBusinessNode, listBusinessNode } from '@/api/businessNode/info';

const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
// 状态字典：业务节点状态（01 待登记/02 已登记/03 已注销）、身份启停（1 启用/0 禁用）、在线状态（1 在线/0 离线/2 异常）
const { business_node_status, node_identity_status, node_online_status } = toRefs<any>(
  proxy?.useDict('business_node_status', 'node_identity_status', 'node_online_status')
);

// 初始化查询参数
const initQuery = () => ({
  srvnodeIdentityid: '',
  entryName: '',
  registerTime: [] as string[],
  submitBeginTime: '',
  submitEndTime: '',
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive(initQuery());
const queryFormRef = ref<InstanceType<typeof PageQueryForm>>();
// 表格当前页数据、总条数、加载状态
const tableList = ref<Record<string, any>[]>([]);
const total = ref(0);
const loading = ref(false);

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  {
    prop: 'srvnodeIdentityid',
    label: '业务节点标识码',
    type: 'input',
    placeholder: '请输入业务节点标识码'
  },
  {
    prop: 'entryName',
    label: '业务节点名称',
    type: 'input',
    placeholder: '请输入业务节点名称'
  },
  {
    prop: 'registerTime',
    label: '注册时间',
    type: 'daterange',
    valueFormat: 'YYYY-MM-DD',
    format: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始日期',
    endPlaceholder: '结束日期'
  }
]);

// 表格列配置（PageDataTable）：状态列与操作列沿用原有单元格逻辑与样式
const tableColumns = computed<PageTableColumn[]>(() => [
  { type: 'index', label: '序号', width: 70, fixed: 'left' },
  { prop: 'entryName', label: '业务节点名称', minWidth: 170, showOverflowTooltip: true, formatter: (value) => emptyCellFormatter(value) },
  { prop: 'srvnodeIdentityid', label: '业务节点标识码', minWidth: 190, showOverflowTooltip: true, formatter: (value) => emptyCellFormatter(value) },
  { prop: 'createTime', label: '注册时间', minWidth: 180, formatter: (value) => emptyCellFormatter(value) },
  { prop: 'nodeStatus', label: '业务节点状态', minWidth: 140, slot: 'nodeStatus' },
  { prop: 'identityStatus', label: '身份状态', minWidth: 120, slot: 'identityStatus' },
  { prop: 'isOnline', label: '在线状态', minWidth: 140, slot: 'isOnline' },
  { label: '操作', width: 230, fixed: 'right', slot: 'actions' }
]);

// 组装列表接口查询参数，移除仅供日期组件使用的字段
const getApiQueryParams = () => {
  const params: Record<string, any> = { ...queryParams };
  delete params.registerTime;
  return params;
};

// 加载列表数据
const loadTableData = async () => {
  loading.value = true;
  try {
    const res = await listBusinessNode(getApiQueryParams());
    tableList.value = res.rows || [];
    total.value = res.total || 0;
  } finally {
    loading.value = false;
  }
};

// 注销按钮：身份状态非禁用且业务节点状态为已登记时显示
const isCancellableNode = (row: Record<string, any>) => String(row.identityStatus) === '0' && String(row.nodeStatus) === '02';

// 编辑按钮：身份状态为禁用且业务节点状态为已登记时显示
const isEditableNode = (row: Record<string, any>) => String(row.identityStatus) === '0' && String(row.nodeStatus) === '02';

// 启用按钮：身份状态为禁用且业务节点已登记时显示
const isIdentityDisabled = (row: Record<string, any>) => String(row.identityStatus) === '0' && String(row.nodeStatus) === '02';

// 禁用按钮：身份状态为启用且业务节点已登记时显示
const isIdentityEnabled = (row: Record<string, any>) => String(row.identityStatus) === '1' && String(row.nodeStatus) === '02';

/** 单元格空值占位：无值时统一显示「无」（PageDataTable 列格式化函数入参为单元格值） */
const emptyCellFormatter = (value: unknown) => (value === undefined || value === null || value === '' ? '无' : String(value));

// 日期变化：转换为接口需要的开始/结束时间
const handleDateChange = (val?: string[]) => {
  queryParams.submitBeginTime = val && val.length === 2 ? `${val[0]} 00:00:00` : '';
  queryParams.submitEndTime = val && val.length === 2 ? `${val[1]} 23:59:59` : '';
};

watch(
  () => queryParams.registerTime,
  (val) => {
    handleDateChange(val);
  },
  {
    deep: true,
    immediate: true
  }
);

// 新建业务节点
const openCreate = () => {
  router.push('/businessNodeForm/businessNodeForm/create');
};

// 跳转详情页面
const openDetail = (row: Record<string, any>) => {
  router.push(`/businessNodeDetail/businessNodeDetail/${row.nodeId}`);
};

// 跳转编辑页面（仅身份状态禁用且业务节点已登记时可编辑）
const openEdit = (row: Record<string, any>) => {
  router.push({ path: `/businessNodeForm/businessNodeForm/${row.nodeId}`, query: { mode: 'edit' } });
};

// 根据身份状态执行启用或禁用（identityStatus：0禁用 1启用）
const handleStatusChange = async (row: Record<string, any>) => {
  const isEnable = String(row.identityStatus) === '0';
  const actionText = isEnable ? '启用' : '禁用';
  const targetStatus = isEnable ? '1' : '0';

  await proxy?.$modal.confirm(`是否确认${actionText}业务节点“${row.entryName}”？`);
  await changeBusinessNodeStatus({ nodeId: row.nodeId, status: targetStatus });
  proxy?.$modal.msgSuccess(`${actionText}成功`);
  loadTableData();
};

// 注销业务节点（nodeStatus：03已注销）
const openCancel = async (row: Record<string, any>) => {
  await proxy?.$modal.confirm(`是否确认注销业务节点“${row.entryName}”？`);
  await cancelBusinessNode({ nodeId: row.nodeId });
  proxy?.$modal.msgSuccess('注销成功');
  loadTableData();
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
// 表格样式需穿透到 PageDataTable 内部渲染的 el-table
:deep(.business-node-table) {
  color: #1f2937;
  font-size: 14px;

  .el-table__header-wrapper th {
    height: 44px;
    color: #111827;
    font-weight: 600;
    background: #fbfcfe;
  }

  .el-table__row {
    height: 44px;
  }
}
</style>
