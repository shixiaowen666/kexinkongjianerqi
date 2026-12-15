<!--
  标题：         连接器组网
  功能：         查询并展示路由节点上报列表
  说明：         使用 /routeNodeReport/list 接口获取连接器名称、连接器标识、IP 信息与分配时间；查询区使用 PageQueryForm
  当前版本：     1.2
  创建信息：     Created by 曹奇虎 on 2026-06-09
  修改记录：
  修改人：        曹奇虎
    - 2026-06-09：参考 connector/auth 页面排版完成连接器组网列表、编辑弹窗与 API 接入结构
    - 2026-08-10：切换为路由节点上报列表，移除 Tab 与本地模拟数据
  修改人：        郭旭东
    - 2026-09-17：查询区改用 PageQueryForm 公共组件
-->
<template>
  <div class="list-page">
    <!-- 查询条件区域 -->
    <PageQueryForm
      :model="queryParams"
      :fields="queryFields"
      :loading="loading"
      label-width="100px"
      actions-inline
      reset-button-type="primary"
      input-background="#f7f8fa"
      :reset-fields-on-reset="false"
      @search="handleSearch"
      @reset="handleReset"
    />

    <!-- 表格列表区域 -->
    <el-card class="table-card" shadow="never">
      <el-table v-loading="loading" :data="tableList" border class="network-table" row-key="id">
        <el-table-column type="index" label="序号" width="70" fixed="left" />
        <el-table-column prop="connectorName" label="连接器名称" min-width="170" show-overflow-tooltip :formatter="emptyCellFormatter" />
        <el-table-column prop="connectorIdentifier" label="连接器标识" min-width="220" show-overflow-tooltip :formatter="emptyCellFormatter" />
        <el-table-column prop="ip" label="IP地址" min-width="140" show-overflow-tooltip :formatter="emptyCellFormatter" />
        <el-table-column prop="networkType" label="组网类型" min-width="150" show-overflow-tooltip :formatter="emptyCellFormatter" />
        <el-table-column prop="allocateTime" label="IP分配时间" min-width="180" :formatter="emptyCellFormatter" />
      </el-table>

      <pagination
        v-show="total > 0"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        :total="total"
        @pagination="changePage"
      />
    </el-card>
  </div>
</template>

<script lang="ts" setup name="ConnectorNetwork">
import { onMounted, reactive, ref } from 'vue';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';
import { listRouteNodeReport } from '@/api/connector/network';
import type { BasicRouteNodeReportListVo, Request as RouteNodeReportRequest } from '@/api/connector/network/types';

/** 初始化查询参数 */
const initQuery = (): RouteNodeReportRequest => ({
  connectorIdentifier: '',
  connectorName: '',
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive(initQuery());
const tableList = ref<BasicRouteNodeReportListVo[]>([]);
const total = ref(0);
const loading = ref(false);

/** 查询字段配置 */
const queryFields: PageQueryFieldConfig[] = [
  {
    prop: 'connectorName',
    label: '连接器名称',
    type: 'input',
    placeholder: '请输入连接器名称',
    clearable: true
  },
  {
    prop: 'connectorIdentifier',
    label: '连接器标识',
    type: 'input',
    placeholder: '请输入连接器标识',
    clearable: true
  }
];

/** 单元格空值占位：无值时统一显示「无」 */
const emptyCellFormatter = (_row: unknown, _column: unknown, value: unknown) =>
  value === undefined || value === null || value === '' ? '无' : String(value);

/** 组装列表接口查询参数，保留分页与筛选条件 */
const getApiQueryParams = () => {
  const params: RouteNodeReportRequest = {
    connectorIdentifier: queryParams.connectorIdentifier,
    connectorName: queryParams.connectorName,
    isAsc: queryParams.isAsc,
    orderByColumn: queryParams.orderByColumn,
    pageNum: queryParams.pageNum,
    pageSize: queryParams.pageSize
  };
  return params;
};

/** 加载列表数据 */
const loadTableData = async () => {
  loading.value = true;
  try {
    const res = await listRouteNodeReport(getApiQueryParams());
    tableList.value = res.rows || [];
    total.value = res.total || 0;
  } finally {
    loading.value = false;
  }
};

/** 查询：重置页码后重新加载数据 */
const handleSearch = () => {
  queryParams.pageNum = 1;
  loadTableData();
};

/** 重置：清空查询条件后重新加载数据 */
const handleReset = () => {
  Object.assign(queryParams, initQuery());
  loadTableData();
};

/** 分页切换 */
const changePage = () => {
  loadTableData();
};

onMounted(() => {
  loadTableData();
});
</script>

<style lang="scss" scoped>
.list-page {
  width: 100%;
}

.table-card {
  border: 0;
  border-radius: 8px;
  height: auto;

  :deep(.el-card__body) {
    padding: 0;
  }
}

.network-table {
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
