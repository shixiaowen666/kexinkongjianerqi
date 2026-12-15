<!--
  标题：      index.vue
  功能：      数据产权审批列表
  说明：      状态筛选、条件查询、分页列表，支持查看与审批跳转
  当前版本：   1.4
  开发信息：   Created by 杨一良 2026-06-12
  修改记录：
  修改人：        杨一良
    -  2026-06-12：审批列表页初版
  修改人：        周鹤松
    -  2026-07-03：筛选卡片筛选项自适应，大屏 4 列、小屏 3 列
  修改人：        杨一良
    -  2026-07-20：接入审批分页接口
    -  2026-07-21：数据产权审批接口联调（列表/详情/通过/驳回）；流程步骤按状态动态展示
    -  2026-07-28：登记类型 / 审批状态改为系统字典（registration_type / instance_status）
    -  2026-08-20：查询区改用 PageQueryForm
    -  2026-09-15：状态 Tab 接入 statusCount 接口展示数量统计
    -  2026-09-23：待审批按钮状态统一按字符串比较
  修改人：        沈鑫
    -  2026-11-24：状态列改用字典 instance_status 渲染（dict-tag），移除圆点色阶样式与 instanceStatusLabel 文案函数
-->
<template>
  <div class="list-page">
    <PageQueryForm
      :model="queryParams"
      :fields="queryFields"
      :loading="loading"
      label-width="84px"
      actions-inline
      reset-button-type="primary"
      :reset-fields-on-reset="false"
      @search="handleSearch"
      @reset="handleReset"
    >
      <template #header>
        <el-tabs v-model="activeStatusTab" class="status-filter-tabs" @tab-change="handleStatusTabChange">
          <el-tab-pane v-for="tab in statusTabs" :key="tab.value" :name="tab.value">
            <template #label>
              <span>{{ tab.label }}</span>
              <span class="status-tab-count">{{ getStatusCount(tab.value) }}</span>
            </template>
          </el-tab-pane>
        </el-tabs>
      </template>
    </PageQueryForm>

    <el-card class="table-card" shadow="never">
      <el-table v-loading="loading" :data="tableList" border class="approval-table" row-key="propertyId">
        <el-table-column type="index" label="序号" width="55" fixed="left" />
        <el-table-column label="数据名称" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">{{ row.dataName || '无' }}</template>
        </el-table-column>
        <el-table-column prop="propertyNo" label="申请编号" min-width="150" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.propertyNo || '无' }}
          </template>
        </el-table-column>
        <el-table-column prop="registrationTypeText" label="登记类型" min-width="110" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.registrationTypeText || registrationTypeLabel(row.registrationType) }}
          </template>
        </el-table-column>
        <el-table-column label="提交时间" width="170" show-overflow-tooltip>
          <template #default="{ row }">{{ row.instanceTime || '无' }}</template>
        </el-table-column>
        <el-table-column prop="instanceStatus" label="状态" min-width="100" align="center" show-overflow-tooltip>
          <template #default="{ row }">
            <dict-tag v-if="row.instanceStatus != null && row.instanceStatus !== ''" :options="instance_status" :value="row.instanceStatus" />
            <span v-else>无</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="100" fixed="right" align="center">
          <template #default="{ row }">
            <!-- 待审批且有待办任务 ID 才进审批页，否则查看详情 -->
            <el-button v-if="String(row.instanceStatus) === '0' && row.currentTaskId != null && row.currentTaskId !== ''" type="primary" link @click="handleApprove(row)">审批</el-button>
            <el-button v-else type="primary" link @click="openDetail(row)">详情</el-button>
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
  </div>
</template>

<script lang="ts" setup name="DataPropertyApproval">
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs } from 'vue';
import { PageQueryForm, type PageQueryFieldConfig } from '@trustspace/components';
import {
  countDataPropertyApprovalByStatus,
  listDataPropertyApproval,
  type DataPropertyApproveListQuery,
  type DataPropertyApproveListResult,
  type DataPropertyApprovePageVo,
  type DataPropertyApproveStatusCountQuery,
  type DataPropertyApproveStatusCountResult
} from '@/api/dataProperty/approval';

const router = useRouter();
const { proxy } = getCurrentInstance() as any;
/** 字典：登记类型 / 审批状态（instance_status） */
const { registration_type, instance_status } = toRefs<any>(proxy?.useDict('registration_type', 'instance_status'));

/** 列表查询表单，字段名与接口入参对齐（时间拆成起止后写入请求体） */
interface QueryParam {
  dataName: string;
  propertyNo: string;
  /** 接口 registrationType：0首次 1转让 2变更 3续期 4注销 */
  registrationType: string;
  /** 日期范围选择器绑定值，YYYY-MM-DD */
  submitTime: string[];
  /** 对应接口 instanceStartTime / instanceEndTime */
  params: {
    startTime: string;
    endTime: string;
  };
  pageNum: number;
  pageSize: number;
}

/** Tab：全部 + 各审批状态，value 直接作为 instanceStatus 入参 */
const statusTabs = computed(() => [
  { label: '全部状态', value: 'all' },
  ...(instance_status.value || []).map((item: DictDataOption) => ({
    label: item.label,
    value: item.value
  }))
]);

/** 查询区字段配置 */
const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'dataName', label: '数据名称', type: 'input', placeholder: '请输入数据名称' },
  { prop: 'propertyNo', label: '申请编号', type: 'input', placeholder: '请输入申请编号' },
  { prop: 'registrationType', label: '登记类型', type: 'select', placeholder: '请选择登记类型', options: registration_type.value },
  {
    prop: 'submitTime',
    label: '提交时间',
    type: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间'
  }
]);

/** 字典回显 */
const dictLabel = (dict: DictDataOption[], value?: string | number) => {
  if (value === undefined || value === null || value === '') return '无';
  const hit = (dict || []).find((item) => String(item.value) === String(value));
  return hit?.label ?? String(value);
};

/** 登记类型字典回显 */
const registrationTypeLabel = (value?: string | number) => dictLabel(registration_type.value, value);

/** 查询条件初始值，重置时复用 */
const initQuery = (): QueryParam => ({
  dataName: '',
  propertyNo: '',
  registrationType: '',
  submitTime: [],
  params: {
    startTime: '',
    endTime: ''
  },
  pageNum: 1,
  pageSize: 10
});

const queryParams = reactive<QueryParam>(initQuery());
/** 当前状态 Tab，全部时不传状态条件 */
const activeStatusTab = ref('all');
/** 各状态统计数量，key 为 instanceStatus */
const statusCountMap = ref<Record<string, number>>({});
const tableList = ref<DataPropertyApprovePageVo[]>([]);
const total = ref(0);
const loading = ref(false);

/** 从日期范围推导起止时间（拼时分秒） */
const syncDateParams = () => {
  const val = queryParams.submitTime;
  if (val && val.length === 2) {
    queryParams.params = {
      startTime: `${val[0]} 00:00:00`,
      endTime: `${val[1]} 23:59:59`
    };
    return;
  }
  queryParams.params = { startTime: '', endTime: '' };
};

/** 组装列表查询参数 */
const buildListQuery = (): DataPropertyApproveListQuery => {
  syncDateParams();
  return {
    dataName: queryParams.dataName || '',
    propertyNo: queryParams.propertyNo || '',
    instanceStartTime: queryParams.params.startTime || '',
    instanceEndTime: queryParams.params.endTime || '',
    registrationType: queryParams.registrationType || '',
    instanceStatus: activeStatusTab.value === 'all' ? '' : activeStatusTab.value,
    pageNum: queryParams.pageNum,
    pageSize: queryParams.pageSize
  };
};

/** 组装状态统计查询参数（不含分页与状态筛选） */
const buildStatusCountQuery = (): DataPropertyApproveStatusCountQuery => {
  const { pageNum: _pageNum, pageSize: _pageSize, instanceStatus: _instanceStatus, ...rest } = buildListQuery();
  return rest;
};

/** 获取 Tab 对应状态的数量 */
const getStatusCount = (status: string) => {
  if (status === 'all') {
    return Object.values(statusCountMap.value).reduce((sum, count) => sum + count, 0);
  }
  return statusCountMap.value[status] ?? 0;
};

/** 加载各状态统计数量 */
const loadStatusCount = async () => {
  try {
    const res = (await countDataPropertyApprovalByStatus(buildStatusCountQuery())) as unknown as DataPropertyApproveStatusCountResult;
    const nextMap: Record<string, number> = {};
    (res.data ?? []).forEach((item) => {
      if (item.instanceStatus === undefined || item.instanceStatus === null || item.instanceStatus === '') return;
      nextMap[String(item.instanceStatus)] = Number(item.total) || 0;
    });
    statusCountMap.value = nextMap;
  } catch {
    statusCountMap.value = {};
  }
};

/** 加载列表 */
const loadTableData = async () => {
  loading.value = true;
  try {
    const [listRes] = await Promise.all([
      listDataPropertyApproval(buildListQuery()) as unknown as Promise<DataPropertyApproveListResult>,
      loadStatusCount()
    ]);
    tableList.value = listRes.rows ?? [];
    total.value = listRes.total ?? 0;
  } catch (err) {
    console.error('数据请求失败：', err);
    tableList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

/** 切换状态 Tab */
const handleStatusTabChange = () => {
  queryParams.pageNum = 1;
  loadTableData();
};

/** 跳转详情；mode=audit 时进入审批 */
const buildDetailRoute = (row: DataPropertyApprovePageVo, mode?: 'audit') => ({
  path: `/dataPropertyApprovalDetail/dataPropertyApprovalDetail/${row.propertyId}`,
  query: {
    registrationType: row.registrationType,
    status: row.instanceStatus,
    instanceId: row.instanceId != null ? String(row.instanceId) : undefined,
    currentTaskId: row.currentTaskId != null ? String(row.currentTaskId) : undefined,
    ...(mode ? { mode } : {})
  }
});

/** 只读查看详情 */
const openDetail = (row: DataPropertyApprovePageVo) => {
  router.push(buildDetailRoute(row));
};

/** 进入审批模式详情页 */
const handleApprove = (row: DataPropertyApprovePageVo) => {
  router.push(buildDetailRoute(row, 'audit'));
};

/** 条件查询：重置到第一页 */
const handleSearch = () => {
  queryParams.pageNum = 1;
  loadTableData();
};

/** 清空筛选条件与状态 Tab，并重新加载 */
const handleReset = () => {
  Object.assign(queryParams, initQuery());
  activeStatusTab.value = 'all';
  loadTableData();
};

/** 分页组件变更页码/每页条数 */
const changePage = () => {
  loadTableData();
};

onMounted(() => {
  loadTableData();
});
</script>

<style lang="scss" scoped>
.status-tab-count {
  margin-left: 6px;
  color: #404040;
  font-size: 14px;
  font-weight: normal;
}

:deep(.el-tabs__item.is-active) .status-tab-count,
:deep(.el-tabs__item:hover) .status-tab-count {
  color: inherit;
}
</style>
