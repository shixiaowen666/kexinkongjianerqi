<!--
  标题：         allTaskWaiting.vue
  功能：         全部待办 / 已办任务列表页（tab 切换 + 查询区 + 任务表格 + 分页）
  说明：         表格在 el-tabs 内，tab 内容区需纵向 flex 使表格拿到剩余高度；分页器固定底部由全局 fixed-pagination 公共规范承担
  当前版本：     1.1
  创建信息：     历史文件，创建信息不详
  修改记录：
  修改人：       沈鑫
  -  2026-11-09：分页器固定底部改造：根容器套 fixed-pagination-page、表格卡片套 fixed-pagination-card，补 el-tabs 纵向 flex 链路，表格 height=100% 内部滚动；el-tabs__content 补 display:flex 纵向布局，修复分页器被 tab 上方内容顶出可视区的问题
-->

<template>
  <div class="p-2 fixed-pagination-page">
    <transition>
      <!-- search-card：fixed-pagination-page 规范下查询区不参与高度分配 -->
      <div v-show="showSearch" class="mb-[10px] search-card">
        <el-card shadow="hover">
          <el-form v-show="showSearch" ref="queryFormRef" :model="queryParams" :inline="true">
            <el-form-item>
              <el-badge :value="userSelectCount" :max="10" class="item">
                <el-button type="primary" @click="openUserSelect">选择申请人</el-button>
              </el-badge>
            </el-form-item>
            <el-form-item label="任务名称" prop="nodeName">
              <el-input v-model="queryParams.nodeName" placeholder="请输入任务名称" @keyup.enter="handleQuery" />
            </el-form-item>
            <el-form-item label="流程定义名称" label-width="100" prop="flowName">
              <el-input v-model="queryParams.flowName" placeholder="请输入流程定义名称" @keyup.enter="handleQuery" />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
              <el-button icon="Refresh" @click="resetQuery">重置</el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </div>
    </transition>
    <!-- fixed-pagination-card：全局公共规范，分页器固定卡片底部，表格内部滚动 -->
    <el-card shadow="hover" class="fixed-pagination-card">
      <template #header>
        <el-row :gutter="10" class="mb8">
          <el-col :span="1.5" v-if="tab === 'waiting'">
            <el-button
              class="todo-action-btn todo-action-btn--primary"
              type="primary"
              plain
              icon="Edit"
              :disabled="multiple"
              @click="handleUserOpen()"
              >修改办理人
            </el-button>
            <el-button
              class="todo-action-btn todo-action-btn--warning"
              type="warning"
              plain
              icon="Bell"
              :disabled="multiple"
              @click="handleUrgeTaskOpen()"
              >催办
            </el-button>
          </el-col>
          <right-toolbar v-model:show-search="showSearch" @query-table="handleQuery"></right-toolbar>
        </el-row>
      </template>
      <el-tabs v-model="tab" @tab-click="changeTab">
        <el-tab-pane name="waiting" label="待办任务"> </el-tab-pane>
        <el-tab-pane name="finish" label="已办任务"> </el-tab-pane>
        <el-table v-loading="loading" border :data="taskList" height="100%" @selection-change="handleSelectionChange">
          <el-table-column type="selection" width="55" align="left" />
          <el-table-column align="left" type="index" label="序号" width="60"></el-table-column>
          <el-table-column :show-overflow-tooltip="true" prop="businessCode" align="left" label="业务编码"></el-table-column>
          <el-table-column :show-overflow-tooltip="true" prop="businessTitle" align="left" label="业务标题"></el-table-column>
          <el-table-column :show-overflow-tooltip="true" prop="flowName" align="left" width="120" label="流程定义名称"></el-table-column>
          <el-table-column align="left" prop="flowCode" width="120" label="流程定义编码"></el-table-column>
          <el-table-column align="left" prop="categoryName" label="流程分类"></el-table-column>
          <el-table-column align="left" prop="version" label="版本号" width="90">
            <template #default="scope"> v{{ scope.row.version }}.0</template>
          </el-table-column>
          <el-table-column align="left" prop="nodeName" :show-overflow-tooltip="true" label="任务名称"></el-table-column>
          <el-table-column align="left" prop="createByName" :show-overflow-tooltip="true" label="申请人"></el-table-column>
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
          <el-table-column label="操作" align="left" :width="tab === 'finish' ? '88' : '188'">
            <template #default="scope">
              <el-row :gutter="10" class="mb8">
                <el-col :span="1.5" v-if="tab === 'waiting' || tab === 'finish'">
                  <el-button type="primary" size="small" icon="View" @click="handleView(scope.row)">查看</el-button>
                </el-col>
                <el-col :span="1.5" v-if="tab === 'waiting'">
                  <el-button type="primary" size="small" icon="Setting" @click="handleMeddle(scope.row)">流程干预 </el-button>
                </el-col>
              </el-row>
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
//选人组件
const userSelectRef = ref<InstanceType<typeof UserSelect>>();
//流程干预组件
const processMeddleRef = ref<InstanceType<typeof processMeddle>>();
//选人组件
const applyUserSelectRef = ref<InstanceType<typeof UserSelect>>();
//消息组件
const messageTypeRef = ref<InstanceType<typeof messageType>>();
const queryFormRef = ref<ElFormInstance>();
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
  queryFormRef.value?.resetFields();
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
/* 卡片 flex 拉伸、表格内部滚动与分页固定由全局 fixed-pagination-card 公共规范承担 */
/* 卡片头部（工具行）不参与高度分配 */
:deep(.el-card__header) {
  flex-shrink: 0;
}

/* 表格在 el-tabs 内，tab 区需打通纵向 flex 链路，表格才能拿到剩余高度 */
.fixed-pagination-card :deep(.el-tabs) {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.fixed-pagination-card :deep(.el-tabs__header) {
  flex-shrink: 0;
}

/* content 必须自身也是纵向 flex，表格 flex:1、分页器才不会被顶出可视区 */
.fixed-pagination-card :deep(.el-tabs__content) {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

/* 表格占满 content 剩余高度（tab 空面板高度为 0，不影响分配） */
.fixed-pagination-card :deep(.el-tabs__content .el-table) {
  flex: 1;
  min-height: 0;
}

.todo-action-btn {
  height: 32px;
  padding: 0 14px;
  border-radius: var(--app-radius-md);
  font-weight: 600;
  --el-button-bg-color: var(--el-fill-color-lighter);
  --el-button-border-color: var(--el-border-color-light);
  --el-button-text-color: var(--el-text-color-regular);
  --el-button-hover-bg-color: var(--el-fill-color-light);
  --el-button-hover-border-color: var(--el-border-color);
}

.todo-action-btn--primary {
  --el-button-text-color: var(--el-color-primary);
  --el-button-border-color: var(--el-color-primary-light-5);
  --el-button-bg-color: var(--el-color-primary-light-9);
  --el-button-hover-bg-color: var(--el-color-primary-light-8);
  --el-button-hover-border-color: var(--el-color-primary-light-5);
}

.todo-action-btn--warning {
  --el-button-text-color: var(--el-color-warning);
  --el-button-border-color: var(--el-color-warning-light-5);
  --el-button-bg-color: var(--el-color-warning-light-9);
  --el-button-hover-bg-color: var(--el-color-warning-light-8);
  --el-button-hover-border-color: var(--el-color-warning-light-5);
}

:global(html.dark) {
  .todo-action-btn {
    --el-button-bg-color: rgba(148, 163, 184, 0.12);
    --el-button-border-color: rgba(148, 163, 184, 0.3);
    --el-button-text-color: var(--el-text-color-regular);
    --el-button-hover-bg-color: rgba(148, 163, 184, 0.2);
    --el-button-hover-border-color: rgba(148, 163, 184, 0.45);
  }

  .todo-action-btn--primary {
    --el-button-bg-color: rgba(99, 113, 150, 0.14);
    --el-button-border-color: rgba(99, 113, 150, 0.45);
    --el-button-text-color: #c4cfdd;
    --el-button-hover-bg-color: rgba(99, 113, 150, 0.22);
    --el-button-hover-border-color: rgba(99, 113, 150, 0.65);
  }

  .todo-action-btn--warning {
    --el-button-bg-color: rgba(214, 149, 59, 0.16);
    --el-button-border-color: rgba(214, 149, 59, 0.55);
    --el-button-text-color: #ffe6bb;
    --el-button-hover-bg-color: rgba(214, 149, 59, 0.24);
    --el-button-hover-border-color: rgba(214, 149, 59, 0.75);
  }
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
