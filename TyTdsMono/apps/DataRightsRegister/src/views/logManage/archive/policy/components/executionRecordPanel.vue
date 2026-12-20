<!--
  标题：      executionRecordPanel.vue
  功能：      清理执行记录面板
  说明：      执行记录筛选与列表展示；布局同告警列表；支持 query-header 插槽
  当前版本：  1.5
  创建信息：  Created by 杨一良 on 2026-08-03
  修改记录：
  修改人：    杨一良
    -  2026-08-05：query-card 支持 query-header 插槽，供 Tab 与表单同盒
    -  2026-08-13：联调对齐后端字段
    -  2026-08-13：适用范围/执行方式改用数据字典
    -  2026-08-15：执行结果改用 sys_common_status 数据字典
    -  2026-08-17：查询区改用 PageQueryForm
  修改人：        沈鑫
    -  2026-12-08：从基础支撑平台复制日志管理模块至数据交易平台；接口前缀适配 /data-trade；按目标平台规范格式化并补充 lint 兼容注释；面板容器改为 display:contents，使查询卡与列表卡与日志查询页一致分离；执行记录列表套用固定底部分页规范；从数据交易平台复刻至产权登记系统（接口前缀沿用 /data-trade）
-->
<template>
  <div class="panel">
    <PageQueryForm
      :model="queryParams"
      :fields="queryFields"
      label-width="72px"
      actions-inline
      reset-button-type="primary"
      :reset-fields-on-reset="false"
      @search="handleSearch"
      @reset="handleReset"
    >
      <template v-if="$slots['query-header']" #header>
        <slot name="query-header" />
      </template>
    </PageQueryForm>

    <el-card class="table-card fixed-pagination-card" shadow="never" v-loading="loading">
      <el-table :data="tableList" border row-key="cleanStrategyRecordId" height="100%">
        <el-table-column label="策略名称" min-width="150" show-overflow-tooltip>
          <template #default="{ row }">{{ row.cleanStrategyName || '无' }}</template>
        </el-table-column>
        <el-table-column label="清理范围" min-width="110" show-overflow-tooltip>
          <template #default="{ row }">{{ getLogTypeLabel(row.logType, clean_log_type) }}</template>
        </el-table-column>
        <el-table-column label="执行方式" min-width="130" show-overflow-tooltip>
          <template #default="{ row }">{{ getExecuteTypeLabel(row.executeType, log_clean_execute_type) }}</template>
        </el-table-column>
        <el-table-column label="清理条件" min-width="200" show-overflow-tooltip>
          <template #default="{ row }">{{ row.description || '无' }}</template>
        </el-table-column>
        <el-table-column label="清理日志数" width="110" align="right" show-overflow-tooltip>
          <template #default="{ row }">{{ row.cleanLogCount == null || row.cleanLogCount === '' ? '无' : row.cleanLogCount }}</template>
        </el-table-column>
        <el-table-column label="释放空间" width="100" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.releaseSpace == null ? '无' : `${row.releaseSpace}` }}
          </template>
        </el-table-column>
        <el-table-column label="执行时间" width="170" show-overflow-tooltip>
          <template #default="{ row }">{{ row.executeTime || '无' }}</template>
        </el-table-column>
        <el-table-column label="执行结果" width="100" align="center" show-overflow-tooltip>
          <template #default="{ row }">
            <dict-tag
              v-if="row.executeStaus !== undefined && row.executeStaus !== null && row.executeStaus !== ''"
              :options="sys_common_status"
              :value="row.executeStaus"
            />
            <span v-else>无</span>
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

<script setup lang="ts" name="ExecutionRecordPanel">
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs } from 'vue';
import { PageQueryForm, type PageQueryFieldConfig } from '@trustspace/components';
import { listCleanupExecRecord, type CleanupExecRecordVo } from '@/api/logManage/archive/policy';
import { CLEAN_LOG_TYPE_DICT, getExecuteTypeLabel, getLogTypeLabel, LOG_CLEAN_EXECUTE_TYPE_DICT, SYS_COMMON_STATUS_DICT } from '../constants';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { clean_log_type, log_clean_execute_type, sys_common_status } = toRefs<any>(
  proxy?.useDict(CLEAN_LOG_TYPE_DICT, LOG_CLEAN_EXECUTE_TYPE_DICT, SYS_COMMON_STATUS_DICT)
);
const defaultTimeRange: [Date, Date] = [new Date(2000, 1, 1, 0, 0, 0), new Date(2000, 1, 1, 23, 59, 59)];

const loading = ref(false);
const total = ref(0);
const tableList = ref<CleanupExecRecordVo[]>([]);

const queryParams = reactive({
  logType: '',
  cleanStrategyName: '',
  dateRange: [] as string[],
  pageNum: 1,
  pageSize: 10
});

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'logType', label: '适用范围', type: 'select', placeholder: '请选择适用范围', options: clean_log_type.value },
  { prop: 'cleanStrategyName', label: '策略名称', type: 'input', placeholder: '请输入策略名称' },
  {
    prop: 'dateRange',
    label: '执行时间',
    type: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD HH:mm:ss',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间',
    componentProps: { defaultTime: defaultTimeRange }
  }
]);

const getList = async () => {
  loading.value = true;
  try {
    const params = proxy?.addDateRange(
      {
        pageNum: queryParams.pageNum,
        pageSize: queryParams.pageSize,
        logType: queryParams.logType || undefined,
        cleanStrategyName: queryParams.cleanStrategyName.trim() || undefined
      },
      queryParams.dateRange
    );
    const res = (await listCleanupExecRecord(params)) as unknown as {
      rows?: CleanupExecRecordVo[];
      total?: number;
      data?: { rows?: CleanupExecRecordVo[]; total?: number };
    };
    const page = res?.data ?? res;
    tableList.value = page?.rows ?? [];
    total.value = page?.total ?? 0;
  } finally {
    loading.value = false;
  }
};

const changePage = ({ page, limit }: { page: number; limit: number }) => {
  queryParams.pageNum = page;
  queryParams.pageSize = limit;
  getList();
};

const handleSearch = () => {
  queryParams.pageNum = 1;
  getList();
};

const handleReset = () => {
  queryParams.logType = '';
  queryParams.cleanStrategyName = '';
  queryParams.pageNum = 1;
  queryParams.pageSize = 10;
  queryParams.dateRange = [];
  getList();
};

onMounted(() => {
  getList();
});

defineExpose({ getList });
</script>

<style scoped lang="scss">
// 不生成独立布局盒：让查询卡与列表卡直接成为 .list-page 的子项，与日志查询页结构一致
.panel {
  display: contents;
}
</style>
