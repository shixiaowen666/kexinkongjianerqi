<template>
  <div class="list-page all-task-waiting-page">
    <transition>
      <PageQueryForm
        v-show="showSearch"
        :model="queryParams"
        :fields="queryFields"
        :loading="loading"
        label-width="110px"
        actions-inline
        reset-button-type="primary"
        input-background="#f7f8fa"
        :reset-fields-on-reset="false"
        @search="handleQuery"
        @reset="resetQuery"
      >
        <template #userSelect>
          <el-badge :value="userSelectCount" :max="10" class="item">
            <el-button class="workflow-toolbar-btn" type="primary" @click="openUserSelect">选择申请人</el-button>
          </el-badge>
        </template>
      </PageQueryForm>
    </transition>
    <el-card class="table-card" shadow="never">
      <div v-if="tab === 'waiting'" class="table-btn">
        <el-button class="workflow-toolbar-btn" type="primary" icon="Edit" :disabled="multiple" @click="handleUserOpen()">修改办理人</el-button>
        <el-button class="workflow-toolbar-btn" type="primary" icon="Bell" :disabled="multiple" @click="handleUrgeTaskOpen()">催办</el-button>
      </div>
      <el-tabs v-model="tab" @tab-click="changeTab">
        <el-tab-pane name="waiting" label="待办任务"> </el-tab-pane>
        <el-tab-pane name="finish" label="已办任务"> </el-tab-pane>
        <el-table v-loading="loading" border :data="taskList" @selection-change="handleSelectionChange">
          <el-table-column type="selection" width="55" align="left" />
          <el-table-column align="left" type="index" label="序号" width="60"></el-table-column>
          <el-table-column :show-overflow-tooltip="true" prop="businessCode" align="left" label="业务编码" min-width="140"></el-table-column>
          <el-table-column :show-overflow-tooltip="true" prop="businessTitle" align="left" label="业务标题" min-width="160"></el-table-column>
          <el-table-column :show-overflow-tooltip="true" prop="flowName" align="left" label="流程定义名称" min-width="140"></el-table-column>
          <el-table-column :show-overflow-tooltip="true" align="left" prop="flowCode" label="流程定义编码" min-width="120"></el-table-column>
          <el-table-column :show-overflow-tooltip="true" align="left" prop="categoryName" label="流程分类" min-width="100"></el-table-column>
          <el-table-column align="left" prop="version" label="版本号" width="90">
            <template #default="scope"> v{{ scope.row.version }}.0</template>
          </el-table-column>
          <el-table-column align="left" prop="nodeName" :show-overflow-tooltip="true" label="任务名称" min-width="100"></el-table-column>
          <el-table-column align="left" prop="createByName" :show-overflow-tooltip="true" label="申请人" min-width="90"></el-table-column>
          <el-table-column align="left" label="办理人" min-width="260" class-name="assignee-cell">
            <template #default="scope">
              <template v-if="tab === 'waiting'">
                <template v-if="scope.row.assigneeNames">
                  <el-tag v-for="(name, index) in scope.row.assigneeNames.split(',')" :key="index" type="success">
                    {{ name }}
                  </el-tag>
                </template>
                <template v-else>
                  <el-tag type="success"> 无</el-tag>
                </template>
              </template>
              <template v-else>
                <el-tag type="success"> {{ scope.row.approveName }}</el-tag>
              </template>
            </template>
          </el-table-column>
          <el-table-column align="left" label="流程状态" prop="flowStatus" min-width="120">
            <template #default="scope">
              <dict-tag :options="wf_business_status" :value="scope.row.flowStatus"></dict-tag>
            </template>
          </el-table-column>
          <el-table-column v-if="tab === 'finish'" align="left" label="任务状态" prop="flowTaskStatus" min-width="70">
            <template #default="scope">
              <dict-tag :options="wf_task_status" :value="scope.row.flowTaskStatus"></dict-tag>
            </template>
          </el-table-column>
          <el-table-column align="left" prop="createTime" label="创建时间" min-width="190"></el-table-column>
          <el-table-column label="操作" align="left" :width="tab === 'finish' ? '80' : '130'" fixed="right" class-name="table-ops-cell">
            <template #default="scope">
              <el-button v-if="tab === 'waiting' || tab === 'finish'" link type="primary" @click="handleView(scope.row)">查看</el-button>
              <el-button v-if="tab === 'waiting'" link type="primary" @click="handleMeddle(scope.row)">流程干预</el-button>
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
      </el-tabs>
    </el-card>
    <!-- 选人组件 -->
    <UserSelect ref="userSelectRef" :multiple="userMultiple" @confirm-call-back="submitCallback"></UserSelect>
    <!-- 流程干预组件 -->
    <processMeddle ref="processMeddleRef" @submitCallback="getWaitingList"></processMeddle>
    <!-- 申请人 -->
    <UserSelect ref="applyUserSelectRef" :multiple="true" :data="selectUserIds" @confirm-call-back="userSelectCallBack"></UserSelect>
    <!-- 流程干预组件 -->
    <messageType ref="messageTypeRef" @submitCallback="handleUserTask"></messageType>
  </div>
</template>

<script setup lang="ts">
import { pageByAllTaskWait, pageByAllTaskFinish, updateAssignee, urgeTask } from '@/api/workflow/task';
import UserSelect from '@/views/workflow/components/UserSelect';
import { TaskQuery } from '@/api/workflow/task/types';
import workflowCommon from '@/api/workflow/workflowCommon';
import { RouterJumpVo } from '@/api/workflow/workflowCommon/types';
import processMeddle from '@/views/workflow/components/Process/processMeddle';
import messageType from '@/views/workflow/components/Process/MessageType';
import { UserVO } from '@/api/system/user/types';
import { TabsPaneContext } from 'element-plus';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';
//选人组件
const userSelectRef = ref<InstanceType<typeof UserSelect>>();
//流程干预组件
const processMeddleRef = ref<InstanceType<typeof processMeddle>>();
//选人组件
const applyUserSelectRef = ref<InstanceType<typeof UserSelect>>();
//消息组件
const messageTypeRef = ref<InstanceType<typeof messageType>>();
const queryFormRef = ref<ElFormInstance>();

/** 查询表单字段配置 */
const queryFields: PageQueryFieldConfig[] = [
  { prop: 'createByIds', label: '申请人', type: 'input', slot: 'userSelect' },
  { prop: 'nodeName', label: '任务名称', type: 'input', placeholder: '请输入任务名称' },
  { prop: 'flowName', label: '流程定义名称', type: 'input', placeholder: '请输入流程定义名称' }
];
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { wf_business_status } = toRefs<any>(proxy?.useDict('wf_business_status'));
const { wf_task_status } = toRefs<any>(proxy?.useDict('wf_task_status'));
// 遮罩层
const loading = ref(true);
// 选中数组
const ids = ref<Array<any>>([]);
// 非单个禁用
const single = ref(true);
// 非多个禁用
const multiple = ref(true);
const userMultiple = ref(false);
// 显示搜索条件
const showSearch = ref(true);
// 总条数
const total = ref(0);
// 模型定义表格数据
const taskList = ref([]);
const buttonType = ref('');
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
const tab = ref('waiting');

/** 搜索按钮操作 */
const handleQuery = () => {
  if ('waiting' === tab.value) {
    getWaitingList();
  } else {
    getFinishList();
  }
};
/** 重置按钮操作 */
const resetQuery = () => {
  queryParams.value.nodeName = undefined;
  queryParams.value.flowName = undefined;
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
const changeTab = async (data: TabsPaneContext) => {
  taskList.value = [];
  queryParams.value.pageNum = 1;
  if ('waiting' === data.paneName) {
    getWaitingList();
  } else {
    getFinishList();
  }
};
//分页
const getWaitingList = () => {
  loading.value = true;
  pageByAllTaskWait(queryParams.value).then((resp) => {
    taskList.value = resp.rows;
    total.value = resp.total;
    loading.value = false;
  });
};
const getFinishList = () => {
  loading.value = true;
  pageByAllTaskFinish(queryParams.value).then((resp) => {
    taskList.value = resp.rows;
    total.value = resp.total;
    loading.value = false;
  });
};
// 打开催办
const handleUrgeTaskOpen = () => {
  messageTypeRef.value.open();
};
//打开修改选人
const handleUserOpen = () => {
  userSelectRef.value.open();
};

//打开修改选人
const handleUserTask = async (data) => {
  await proxy?.$modal.confirm('是否确认提交？');
  data.taskIdList = ids.value;
  await urgeTask(data);
  messageTypeRef.value.close();
  proxy?.$modal.msgSuccess('操作成功');
  handleQuery();
};
//修改办理人
const submitCallback = async (data) => {
  if (data && data.length > 0) {
    await proxy?.$modal.confirm('是否确认提交？');
    loading.value = true;
    await updateAssignee(ids.value, data[0].userId);
    handleQuery();
    proxy?.$modal.msgSuccess('操作成功');
  } else {
    proxy?.$modal.msgWarning('请选择用户！');
  }
};
/** 查看按钮操作 */
const handleView = (row) => {
  const routerJumpVo = reactive<RouterJumpVo>({
    businessId: row.businessId,
    taskId: row.id,
    type: 'view',
    formCustom: row.formCustom,
    formPath: row.formPath
  });
  workflowCommon.routerJump(routerJumpVo, proxy);
};
const handleMeddle = (row) => {
  processMeddleRef.value.open(row.id);
};
//打开申请人选择
const openUserSelect = () => {
  applyUserSelectRef.value.open();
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
onMounted(() => {
  getWaitingList();
});
</script>

<style lang="scss" scoped>
.all-task-waiting-page {
  padding: 16px;
}

/* 覆盖全局操作按钮 36px：表格上方按钮、选择申请人 */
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

// 表格区：工具栏无下边线，Tabs 内表格伸缩、分页常驻可见
.table-card {
  .table-btn {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    margin-bottom: 6px;
  }

  :deep(.el-tabs) {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;

    .el-tabs__header {
      flex-shrink: 0;
    }

    .el-tabs__content {
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;

      // 覆盖全局 .table-card .el-table 的 calc 高度，适配 Tabs 结构
      > .el-table {
        flex: 1;
        min-height: 0;
        height: auto !important;
      }
    }
  }
}
</style>
