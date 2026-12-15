<template>
  <div class="list-page task-waiting-page">
    <transition>
      <PageQueryForm v-show="showSearch" :model="queryParams" :fields="queryFields" :loading="loading" label-width="110px" actions-inline
        reset-button-type="primary" input-background="#f7f8fa" :reset-fields-on-reset="false" @search="handleQuery" @reset="resetQuery">
        <template #userSelect>
          <el-badge :value="userSelectCount" :max="10" class="item">
            <el-button class="workflow-toolbar-btn" type="primary" @click="openUserSelect">选择申请人</el-button>
          </el-badge>
        </template>
      </PageQueryForm>
    </transition>
    <el-card class="table-card" shadow="never">
      <el-table v-loading="loading" border :data="taskList" @selection-change="handleSelectionChange">
        <el-table-column type="selection" width="55" align="left" />
        <el-table-column align="left" type="index" label="序号" width="60"></el-table-column>
        <el-table-column :show-overflow-tooltip="true" prop="businessCode" align="left" label="业务编码" min-width="140"></el-table-column>
        <el-table-column :show-overflow-tooltip="true" prop="businessTitle" align="left" label="业务标题" min-width="160"></el-table-column>
        <el-table-column :show-overflow-tooltip="true" prop="flowName" align="left" label="流程定义名称" min-width="140"></el-table-column>
        <el-table-column :show-overflow-tooltip="true" align="left" prop="flowCode" label="流程定义编码" min-width="120"></el-table-column>
        <el-table-column :show-overflow-tooltip="true" align="left" prop="categoryName" label="流程分类" min-width="100"></el-table-column>
        <el-table-column :show-overflow-tooltip="true" align="left" prop="nodeName" label="任务名称" min-width="100"></el-table-column>
        <el-table-column :show-overflow-tooltip="true" align="left" prop="createByName" label="申请人" min-width="90"></el-table-column>
        <el-table-column align="left" label="办理人" min-width="260" class-name="assignee-cell">
          <template #default="scope">
            <template v-if="scope.row.assigneeNames">
              <el-tag v-for="(name, index) in scope.row.assigneeNames.split(',')" :key="index" type="success">
                {{ name }}
              </el-tag>
            </template>
            <template v-else>
              <el-tag type="success"> 无</el-tag>
            </template>
          </template>
        </el-table-column>
        <el-table-column align="left" label="流程状态" prop="flowStatusName" min-width="120">
          <template #default="scope">
            <dict-tag :options="wf_business_status" :value="scope.row.flowStatus"></dict-tag>
          </template>
        </el-table-column>
        <el-table-column align="left" prop="createTime" label="创建时间" min-width="190"></el-table-column>
        <el-table-column label="操作" align="left" width="80" fixed="right" class-name="table-ops-cell">
          <template #default="scope">
            <el-button link type="primary" @click="handleOpen(scope.row)">办理</el-button>
          </template>
        </el-table-column>
      </el-table>
      <pagination
        v-show="total > 0"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        :total="total"
        @pagination="handleQuery"
      />
    </el-card>
    <!-- 申请人 -->
    <UserSelect ref="userSelectRef" :multiple="true" :data="selectUserIds" @confirm-call-back="userSelectCallBack"></UserSelect>
  </div>
</template>

<script setup lang="ts">
import { pageByTaskWait } from '@/api/workflow/task';
import { TaskQuery, FlowTaskVO } from '@/api/workflow/task/types';
import workflowCommon from '@/api/workflow/workflowCommon';
import { RouterJumpVo } from '@/api/workflow/workflowCommon/types';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { wf_business_status } = toRefs<any>(proxy?.useDict('wf_business_status'));
import UserSelect from '@/views/workflow/components/UserSelect';
import { ref } from 'vue';
import { UserVO } from '@/api/system/user/types';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';

const userSelectRef = ref<InstanceType<typeof UserSelect>>();

/** 查询表单字段配置 */
const queryFields: PageQueryFieldConfig[] = [
  { prop: 'createByIds', label: '申请人', type: 'input', slot: 'userSelect' },
  { prop: 'nodeName', label: '任务名称', type: 'input', placeholder: '请输入任务名称' },
  { prop: 'flowName', label: '流程定义名称', type: 'input', placeholder: '请输入流程定义名称' },
  { prop: 'flowCode', label: '流程定义编码', type: 'input', placeholder: '请输入流程定义编码' }
];
// 遮罩层
const loading = ref(true);
// 选中数组
const ids = ref<Array<any>>([]);
// 非单个禁用
const single = ref(true);
// 非多个禁用
const multiple = ref(true);
// 显示搜索条件
const showSearch = ref(true);
// 总条数
const total = ref(0);
// 模型定义表格数据
const taskList = ref([]);

//申请人id
const selectUserIds = ref<Array<number | string>>([]);
//申请人选择数量
const userSelectCount = ref(0);
// 查询参数
const queryParams = ref<TaskQuery>({
  pageNum: 1,
  pageSize: 10,
  nodeName: undefined,
  flowName: undefined,
  flowCode: undefined,
  createByIds: []
});
onMounted(() => {
  getWaitingList();
});
/** 搜索按钮操作 */
const handleQuery = () => {
  getWaitingList();
};
/** 重置按钮操作 */
const resetQuery = () => {
  queryParams.value.nodeName = undefined;
  queryParams.value.flowName = undefined;
  queryParams.value.flowCode = undefined;
  queryParams.value.pageNum = 1;
  queryParams.value.pageSize = 10;
  queryParams.value.createByIds = [];
  userSelectCount.value = 0;
  selectUserIds.value = [];
  handleQuery();
};
// 多选框选中数据
const handleSelectionChange = (selection: any) => {
  ids.value = selection.map((item: any) => item.id);
  single.value = selection.length !== 1;
  multiple.value = !selection.length;
};
//分页
const getWaitingList = () => {
  loading.value = true;
  pageByTaskWait(queryParams.value).then((resp) => {
    taskList.value = resp.rows;
    total.value = resp.total;
    loading.value = false;
  });
};
//办理
const handleOpen = async (row: FlowTaskVO) => {
  const routerJumpVo = reactive<RouterJumpVo>({
    businessId: row.businessId,
    taskId: row.id,
    type: 'approval',
    formCustom: row.formCustom,
    formPath: row.formPath
  });
  workflowCommon.routerJump(routerJumpVo, proxy);
};
//打开申请人选择
const openUserSelect = () => {
  userSelectRef.value.open();
};
//确认选择申请人
const userSelectCallBack = (data: UserVO[]) => {
  userSelectCount.value = 0;
  selectUserIds.value = [];
  queryParams.value.createByIds = [];

  if (data && data.length > 0) {
    userSelectCount.value = data.length;
    selectUserIds.value = data.map((item) => item.userId);
    queryParams.value.createByIds = selectUserIds.value;
  }
};
</script>

<style lang="scss" scoped>
.task-waiting-page {
  padding: 16px;

  .table-card {
    :deep(.el-card__header) {
      border-bottom: 0;
    }
  }
}

/* 覆盖全局操作按钮 36px：选择申请人 */
:deep(.workflow-toolbar-btn.el-button) {
  --el-button-size: 32px !important;
  height: 32px !important;
  min-height: 32px !important;
  padding: 0 16px !important;
  line-height: 1 !important;
}

/* 纯文本列单行省略；标签列不要用行高裁切，否则办理人、状态会被挡住 */
:deep(.el-table tbody td.el-table__cell:not(.table-ops-cell) > .cell) {
  display: flex;
  align-items: center;
  min-width: 0;
  overflow: hidden;
}

:deep(.el-table tbody td.el-table__cell:not(.table-ops-cell) > .cell:not(:has(*))) {
  display: block;
  text-overflow: ellipsis;
  white-space: nowrap;
  line-height: 58px;
}

/* 多个办理人换行展示，避免第二个名字被裁切 */
:deep(td.assignee-cell.el-table__cell) {
  height: auto !important;

  > .cell {
    display: flex !important;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    height: auto !important;
    min-height: 58px;
    overflow: visible;
    white-space: normal;
    line-height: normal;
    padding-top: 8px;
    padding-bottom: 8px;
  }

  .el-tag {
    flex-shrink: 0;
    max-width: none;
  }
}
</style>
