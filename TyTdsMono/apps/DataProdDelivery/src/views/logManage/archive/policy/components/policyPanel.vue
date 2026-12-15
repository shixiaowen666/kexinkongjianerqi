<!--
  标题：      policyPanel.vue
  功能：      清理策略列表面板
  说明：      策略筛选、列表、启停与增删改入口；布局同告警列表；支持 query-header 插槽
  当前版本：  1.4
  创建信息：  Created by 杨一良 on 2026-08-03
  修改记录：
  修改人：    杨一良
    -  2026-08-05：query-card 支持 query-header 插槽，供 Tab 与表单同盒
    -  2026-08-13：联调对齐后端字段与状态枚举
    -  2026-08-13：适用范围/执行方式改用数据字典
    -  2026-08-17：查询区改用 PageQueryForm
    -  2026-09-23：列表状态转成字符串，避免开关挂载时误调 changeStatus
    -  2026-09-23：开关改为 before-change 提交，挂载不再请求 changeStatus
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

    <el-card class="table-card" shadow="never" v-loading="loading">
      <div class="table-actions">
        <el-button class="export-btn" type="primary" icon="Plus" @click="handleAdd">新建策略</el-button>
      </div>
      <el-table :data="tableList" border row-key="cleanStrategyId">
        <el-table-column prop="strategyName" label="策略名称" min-width="160" show-overflow-tooltip />
        <el-table-column label="适用范围" min-width="110" show-overflow-tooltip>
          <template #default="{ row }">{{ getLogTypeLabel(row.logType, clean_log_type) }}</template>
        </el-table-column>
        <el-table-column label="保留期限" width="100" show-overflow-tooltip>
          <template #default="{ row }">{{ getConfigValueText(row) }}</template>
        </el-table-column>
        <el-table-column label="执行方式" min-width="130" show-overflow-tooltip>
          <template #default="{ row }">{{ getExecuteTypeLabel(row.executeType, log_clean_execute_type) }}</template>
        </el-table-column>
        <el-table-column prop="description" label="清理条件" min-width="200" show-overflow-tooltip />
        <el-table-column label="状态" align="center" width="90">
          <template #default="{ row }">
            <!-- 后端：0 正常(启用) / 1 停用；单向绑定，仅用户拨动时走 before-change -->
            <el-switch
              :model-value="row.status"
              active-value="0"
              inactive-value="1"
              :before-change="() => handleToggleStatus(row)"
            />
          </template>
        </el-table-column>
        <el-table-column prop="lastExecuteTime" label="上次执行" min-width="170" show-overflow-tooltip>
          <template #default="{ row }">{{ row.lastExecuteTime || '无' }}</template>
        </el-table-column>
        <el-table-column label="操作" align="center" width="180" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="emit('detail', row)">详情</el-button>
            <el-button link type="primary" @click="emit('edit', row)">编辑</el-button>
            <el-button link type="primary" @click="handleDelete(row)">删除</el-button>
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

<script setup lang="ts" name="PolicyPanel">
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs } from 'vue';
import { ElMessageBox } from 'element-plus';
import { PageQueryForm, type PageQueryFieldConfig } from '@trustspace/components';
import { changeCleanupPolicyStatus, deleteCleanupPolicy, listCleanupPolicy, type CleanupPolicyVo } from '@/api/logManage/archive/policy';
import { CLEAN_LOG_TYPE_DICT, getConfigValueText, getExecuteTypeLabel, getLogTypeLabel, LOG_CLEAN_EXECUTE_TYPE_DICT, normalizePolicyStatus } from '../constants';

const emit = defineEmits<{
  add: [];
  edit: [row: CleanupPolicyVo];
  detail: [row: CleanupPolicyVo];
}>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { clean_log_type, log_clean_execute_type } = toRefs<any>(proxy?.useDict(CLEAN_LOG_TYPE_DICT, LOG_CLEAN_EXECUTE_TYPE_DICT));

const loading = ref(false);
const total = ref(0);
const tableList = ref<CleanupPolicyVo[]>([]);

const queryParams = reactive({
  logType: '',
  strategyName: '',
  pageNum: 1,
  pageSize: 10
});

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'logType', label: '适用范围', type: 'select', placeholder: '请选择适用范围', options: clean_log_type.value },
  { prop: 'strategyName', label: '策略名称', type: 'input', placeholder: '请输入策略名称' }
]);

/** 查询列表 */
const getList = async () => {
  loading.value = true;
  try {
    const res = (await listCleanupPolicy({
      pageNum: queryParams.pageNum,
      pageSize: queryParams.pageSize,
      logType: queryParams.logType || undefined,
      strategyName: queryParams.strategyName.trim() || undefined
    })) as unknown as { rows?: CleanupPolicyVo[]; total?: number; data?: { rows?: CleanupPolicyVo[]; total?: number } };
    const page = res?.data ?? res;
    tableList.value = (page?.rows ?? []).map((row) => ({
      ...row,
      status: normalizePolicyStatus(row.status)
    }));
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
  queryParams.strategyName = '';
  queryParams.pageNum = 1;
  queryParams.pageSize = 10;
  getList();
};

const handleAdd = () => emit('add');

const handleToggleStatus = async (row: CleanupPolicyVo) => {
  if (row.cleanStrategyId == null || row.cleanStrategyId === '') return false;
  const nextStatus = normalizePolicyStatus(row.status) === '0' ? '1' : '0';
  try {
    await changeCleanupPolicyStatus({ cleanStrategyId: row.cleanStrategyId, status: nextStatus });
    row.status = nextStatus;
    proxy?.$modal.msgSuccess(`已${nextStatus === '0' ? '启用' : '停用'}策略：${row.strategyName}`);
  } catch {
    // 失败保持原状态，开关不翻转
  }
  return false;
};

const handleDelete = (row: CleanupPolicyVo) => {
  ElMessageBox.confirm('确认要删除该清理策略吗？', '删除', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  })
    .then(async () => {
      await deleteCleanupPolicy(row.cleanStrategyId);
      proxy?.$modal.msgSuccess('删除成功');
      getList();
    })
    .catch(() => undefined);
};

onMounted(() => {
  getList();
});

defineExpose({ getList });
</script>

<style scoped lang="scss">
.table-actions {
  margin-bottom: 16px;
}

.panel {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.export-btn {
  height: 32px !important;
  min-height: 32px !important;
}
</style>
