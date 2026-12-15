<template>
  <div class="list-page process-instance-page">
    <div class="list-page--split">
      <!-- 流程分类树 -->
      <el-card class="category-tree-panel" shadow="never">
        <el-input v-model="categoryName" placeholder="请输入流程分类名" prefix-icon="Search" clearable />
        <el-tree
          ref="categoryTreeRef"
          class="mt-2"
          node-key="id"
          :data="categoryOptions"
          :props="{ label: 'label', children: 'children' } as any"
          :expand-on-click-node="false"
          :filter-node-method="filterNode"
          highlight-current
          default-expand-all
          @node-click="handleNodeClick"
        ></el-tree>
      </el-card>

      <!-- 主区 -->
      <div class="list-page__main">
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
          <div class="table-btn">
            <el-button
              class="workflow-toolbar-btn"
              v-hasPermi="['workflow:instance:remove']"
              type="primary"
              icon="Delete"
              :disabled="multiple"
              @click="handleDelete"
              >删除</el-button
            >
          </div>
          <el-tabs v-model="tab" @tab-click="changeTab">
            <el-tab-pane name="running" label="运行中"></el-tab-pane>
            <el-tab-pane name="finish" label="已完成"></el-tab-pane>
            <el-table v-loading="loading" border :data="processInstanceList" @selection-change="handleSelectionChange">
              <el-table-column type="selection" width="55" align="center" />
              <el-table-column align="center" type="index" label="序号" width="60"></el-table-column>
              <el-table-column :show-overflow-tooltip="true" prop="businessCode" align="center" label="业务编码"></el-table-column>
              <el-table-column :show-overflow-tooltip="true" prop="businessTitle" align="center" label="业务标题"></el-table-column>
              <el-table-column :show-overflow-tooltip="true" align="center" width="120" label="流程定义名称">
                <template #default="scope">
                  <span>{{ scope.row.flowName }}v{{ scope.row.version }}</span>
                </template>
              </el-table-column>
              <el-table-column :show-overflow-tooltip="true" align="center" prop="flowCode" width="120" label="流程定义编码"></el-table-column>
              <el-table-column :show-overflow-tooltip="true" align="center" prop="categoryName" label="流程分类"></el-table-column>
              <el-table-column :show-overflow-tooltip="true" align="center" prop="nodeName" label="任务名称"></el-table-column>
              <el-table-column align="center" prop="createByName" :show-overflow-tooltip="true" label="申请人"></el-table-column>
              <el-table-column align="center" prop="version" label="版本号" width="90">
                <template #default="scope"> v{{ scope.row.version }}.0</template>
              </el-table-column>
              <el-table-column
                v-if="tab === 'running'"
                v-hasPermi="['workflow:instance:active']"
                align="center"
                prop="isSuspended"
                label="状态"
                min-width="70"
              >
                <template #default="scope">
                  <el-tag v-if="!scope.row.isSuspended" type="success">激活</el-tag>
                  <el-tag v-else type="danger">挂起</el-tag>
                </template>
              </el-table-column>
              <el-table-column align="center" label="流程状态" min-width="80">
                <template #default="scope">
                  <dict-tag :options="wf_business_status" :value="scope.row.flowStatus"></dict-tag>
                </template>
              </el-table-column>
              <el-table-column :show-overflow-tooltip="true" align="center" prop="createTime" label="启动时间" width="160"></el-table-column>
              <el-table-column v-if="tab === 'finish'" :show-overflow-tooltip="true" align="center" prop="updateTime" label="结束时间" width="160"></el-table-column>
              <el-table-column label="操作" align="center" :width="130" fixed="right" class-name="table-ops-cell">
                <template #default="scope">
                  <el-row v-if="tab === 'running'" :gutter="10" class="mb8">
                    <el-col :span="1.5">
                      <el-popover :ref="`popoverRef${scope.$index}`" trigger="click" placement="left" :width="300">
                        <el-input v-model="deleteReason" resize="none" :rows="3" type="textarea" placeholder="请输入作废原因" />
                        <div style="text-align: right; margin: 5px 0px 0px 0px">
                          <el-button size="small" text @click="cancelPopover(scope.$index)">取消</el-button>
                          <el-button size="small" type="primary" @click="handleInvalid(scope.row)">确认</el-button>
                        </div>
                        <template #reference>
                          <el-button link type="primary">作废</el-button>
                        </template>
                      </el-popover>
                    </el-col>
                    <el-col :span="1.5">
                      <el-button v-hasPermi="['workflow:instance:remove']" link type="primary" @click="handleDelete(scope.row)">删除</el-button>
                    </el-col>
                  </el-row>
                  <el-row :gutter="10" class="mb8">
                    <el-col :span="1.5">
                      <el-button v-hasPermi="['workflow:instance:query']" link type="primary" @click="handleView(scope.row)">查看</el-button>
                    </el-col>
                    <el-col :span="1.5">
                      <el-button v-hasPermi="['workflow:instance:variableQuery']" link type="primary" @click="handleInstanceVariable(scope.row)"
                        >变量</el-button
                      >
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
      </div>
    </div>
    <el-dialog v-if="processDefinitionDialog.visible" v-model="processDefinitionDialog.visible" :title="processDefinitionDialog.title" width="70%">
      <el-table v-loading="loading" :data="processDefinitionHistoryList">
        <el-table-column fixed align="center" type="index" label="序号" width="60"></el-table-column>
        <el-table-column fixed align="center" prop="name" label="流程定义名称"></el-table-column>
        <el-table-column fixed align="center" prop="nodeName" label="任务名称"></el-table-column>
        <el-table-column align="center" prop="key" label="标识Key"></el-table-column>
        <el-table-column align="center" prop="version" label="版本号" width="90">
          <template #default="scope"> v{{ scope.row.version }}.0</template>
        </el-table-column>
        <el-table-column v-hasPermi="['workflow:instance:active']" align="center" prop="suspensionState" label="状态" min-width="70">
          <template #default="scope">
            <el-tag v-if="scope.row.suspensionState == 1" type="success">激活</el-tag>
            <el-tag v-else type="danger">挂起</el-tag>
          </template>
        </el-table-column>
        <el-table-column align="center" prop="deploymentTime" label="部署时间" :show-overflow-tooltip="true"></el-table-column>
      </el-table>
    </el-dialog>
    <!-- 流程变量开始 -->
    <el-dialog v-model="variableVisible" v-if="variableVisible" draggable title="流程变量" width="60%" :close-on-click-modal="false">
      <el-card v-loading="variableLoading" shadow="never">
        <template #header>
          <div class="clearfix">
            <span
              >流程定义名称：<el-tag>{{ processDefinitionName }}</el-tag></span
            >
          </div>
        </template>
        <div class="max-h-500px overflow-y-auto">
          <VueJsonPretty :data="formatToJsonObject(variables)" />
        </div>
      </el-card>
      <el-card v-loading="variableLoading" shadow="never">
        <el-form ref="ruleFormRef" :model="form" :inline="true" :rules="rules" label-width="120px">
          <el-form-item label="变量KEY" prop="key">
            <el-input v-model="form.key" placeholder="请输入变量KEY" />
          </el-form-item>
          <el-form-item label="变量值" prop="value">
            <el-input v-model="form.value" placeholder="请输入变量值" />
          </el-form-item>
          <el-form-item>
            <el-button v-hasPermi="['workflow:instance:variable']" type="primary" @click="handleVariable(ruleFormRef)">确认</el-button>
          </el-form-item>
        </el-form>
      </el-card>
    </el-dialog>
    <!-- 流程变量结束 -->

    <!-- 申请人 -->
    <UserSelect ref="userSelectRef" :multiple="true" :data="selectUserIds" @confirm-call-back="userSelectCallBack"></UserSelect>
  </div>
</template>

<script setup lang="ts">
import {
  pageByRunning,
  pageByFinish,
  deleteByInstanceIds,
  deleteHisByInstanceIds,
  instanceVariable,
  invalid,
  updateVariable
} from '@/api/workflow/instance';
import { categoryTree } from '@/api/workflow/category';
import { CategoryTreeVO } from '@/api/workflow/category/types';
import { FlowInstanceQuery, FlowInstanceVO } from '@/api/workflow/instance/types';
import workflowCommon from '@/api/workflow/workflowCommon';
import { RouterJumpVo } from '@/api/workflow/workflowCommon/types';
import VueJsonPretty from 'vue-json-pretty';
import 'vue-json-pretty/lib/styles.css';
import UserSelect from '@/views/workflow/components/UserSelect/index.vue';
import { ElForm, FormInstance } from 'element-plus';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig } from '@trustspace/components';
//审批记录组件
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { wf_business_status } = toRefs<any>(proxy?.useDict('wf_business_status'));
const categoryTreeRef = ref<ElTreeInstance>();

/** 查询表单字段配置 */
const queryFields: PageQueryFieldConfig[] = [
  { prop: 'createByIds', label: '申请人', type: 'input', slot: 'userSelect' },
  { prop: 'nodeName', label: '任务名称', type: 'input', placeholder: '请输入任务名称' },
  { prop: 'flowName', label: '流程定义名称', type: 'input', placeholder: '请输入流程定义名称' },
  { prop: 'flowCode', label: '流程定义编码', type: 'input', placeholder: '请输入流程定义编码' }
];
import { ref } from 'vue';
import { UserVO } from '@/api/system/user/types';
const form = ref<Record<string, any>>({
  instanceId: undefined,
  key: undefined,
  value: undefined
});
const ruleFormRef = ref<FormInstance>();
const userSelectRef = ref<InstanceType<typeof UserSelect>>();
// 遮罩层
const loading = ref(true);
// 选中数组
const ids = ref<Array<any>>([]);
// 选中实例id数组
const instanceIds = ref<Array<number | string>>([]);
// 非单个禁用
const single = ref(true);
// 非多个禁用
const multiple = ref(true);
// 显示搜索条件
const showSearch = ref(true);
// 总条数
const total = ref(0);
// 实例id
const instanceId = ref(undefined);

// 流程变量是否显示
const variableVisible = ref(false);
const variableLoading = ref(true);
const variables = ref<string>('');
//流程定义名称
const processDefinitionName = ref();
// 模型定义表格数据
const processInstanceList = ref<FlowInstanceVO[]>([]);
const processDefinitionHistoryList = ref<Array<any>>([]);
const categoryOptions = ref<CategoryOption[]>([]);
const categoryName = ref('');

const processDefinitionDialog = reactive<DialogOption>({
  visible: false,
  title: '流程定义'
});

type CategoryOption = {
  id: string;
  categoryName: string;
  children?: CategoryOption[];
};

const tab = ref('running');
// 作废原因
const deleteReason = ref('');

//申请人id
const selectUserIds = ref<Array<number | string>>([]);
//申请人选择数量
const userSelectCount = ref(0);
// 查询参数
const queryParams = ref<FlowInstanceQuery>({
  pageNum: 1,
  pageSize: 10,
  nodeName: undefined,
  flowName: undefined,
  flowCode: undefined,
  createByIds: [],
  category: undefined
});

/** 节点单击事件 */
const handleNodeClick = (data: CategoryTreeVO) => {
  queryParams.value.category = data.id;
  if (data.id === '0') {
    queryParams.value.category = '';
  }
  handleQuery();
};
/** 通过条件过滤节点  */
const filterNode = (value: string, data: any) => {
  if (!value) return true;
  return data.categoryName.indexOf(value) !== -1;
};
/** 根据名称筛选部门树 */
watchEffect(
  () => {
    categoryTreeRef.value.filter(categoryName.value);
  },
  {
    flush: 'post' // watchEffect会在DOM挂载或者更新之前就会触发，此属性控制在DOM元素更新后运行
  }
);

/** 查询流程分类下拉树结构 */
const getTreeselect = async () => {
  const res = await categoryTree();
  categoryOptions.value = res.data;
};

/** 搜索按钮操作 */
const handleQuery = () => {
  if ('running' === tab.value) {
    getProcessInstanceRunningList();
  } else {
    getProcessInstanceFinishList();
  }
};
/** 重置按钮操作 */
const resetQuery = () => {
  queryParams.value.nodeName = undefined;
  queryParams.value.flowName = undefined;
  queryParams.value.flowCode = undefined;
  queryParams.value.category = '';
  queryParams.value.pageNum = 1;
  queryParams.value.pageSize = 10;
  queryParams.value.createByIds = [];
  userSelectCount.value = 0;
  handleQuery();
};
// 多选框选中数据
const handleSelectionChange = (selection: FlowInstanceVO[]) => {
  ids.value = selection.map((item: any) => item.id);
  instanceIds.value = selection.map((item: FlowInstanceVO) => item.id);
  single.value = selection.length !== 1;
  multiple.value = !selection.length;
};
//分页
const getProcessInstanceRunningList = () => {
  loading.value = true;
  pageByRunning(queryParams.value).then((resp) => {
    processInstanceList.value = resp.rows;
    total.value = resp.total;
    loading.value = false;
  });
};
//分页
const getProcessInstanceFinishList = () => {
  loading.value = true;
  pageByFinish(queryParams.value).then((resp) => {
    processInstanceList.value = resp.rows;
    total.value = resp.total;
    loading.value = false;
  });
};

/** 删除按钮操作 */
const handleDelete = async (row: FlowInstanceVO) => {
  const instanceIdList = row.id || instanceIds.value;
  await proxy?.$modal.confirm('是否确认删除？');
  loading.value = true;
  if ('running' === tab.value) {
    await deleteByInstanceIds(instanceIdList).finally(() => (loading.value = false));
    getProcessInstanceRunningList();
  } else {
    await deleteHisByInstanceIds(instanceIdList).finally(() => (loading.value = false));
    getProcessInstanceFinishList();
  }
  proxy?.$modal.msgSuccess('删除成功');
};
const changeTab = async (data: string) => {
  processInstanceList.value = [];
  queryParams.value.pageNum = 1;
  if ('running' === data.paneName) {
    getProcessInstanceRunningList();
  } else {
    getProcessInstanceFinishList();
  }
};
/** 作废按钮操作 */
const handleInvalid = async (row: FlowInstanceVO) => {
  await proxy?.$modal.confirm('是否确认作废？');
  loading.value = true;
  if ('running' === tab.value) {
    const param = {
      id: row.id,
      comment: deleteReason.value
    };
    await invalid(param).finally(() => (loading.value = false));
    getProcessInstanceRunningList();
    proxy?.$modal.msgSuccess('操作成功');
  }
};
const cancelPopover = async (index: any) => {
  (proxy?.$refs[`popoverRef${index}`] as any).hide(); //关闭弹窗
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

//查询流程变量
const handleInstanceVariable = async (row: FlowInstanceVO) => {
  instanceId.value = row.id;
  variableLoading.value = true;
  variableVisible.value = true;
  processDefinitionName.value = row.flowName;
  const data = await instanceVariable(row.id);
  variables.value = data.data.variable;
  variableLoading.value = false;
  form.value.instanceId = undefined;
  form.value.key = undefined;
  form.value.value = undefined;
};

/**
 * json转为对象
 * @param data 原始数据
 */
function formatToJsonObject(data: string) {
  try {
    return JSON.parse(data);
  } catch (error) {
    return data;
  }
}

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
const rules = reactive<Record<string, any>>({
  key: [
    {
      required: true,
      message: '请输入KEY',
      trigger: 'blur'
    }
  ],
  value: [
    {
      required: true,
      message: '请输入变量值',
      trigger: 'blur'
    }
  ]
});

const handleVariable = async (formEl: FormInstance | undefined) => {
  await formEl.validate(async (valid, fields) => {
    if (valid) {
      form.value.instanceId = instanceId.value;
      await proxy?.$modal.confirm('是否确认提交？');
      await updateVariable(form.value);
      proxy?.$modal.msgSuccess('操作成功');
      const data = await instanceVariable(instanceId.value);
      variables.value = data.data.variable;
    }
  });
};

onMounted(() => {
  getProcessInstanceRunningList();
  getTreeselect();
});
</script>

<style lang="scss" scoped>
.process-instance-page {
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

/* 文本列单行省略，超出走 tooltip，避免任务名称等换行撑高 */
:deep(.el-table tbody td.el-table__cell:not(.table-ops-cell) > .cell) {
  display: block;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  line-height: 58px;
}

// 左侧流程分类树容器：固定宽、树区内滚动
.category-tree-panel {
  width: 240px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  border: 0;
  border-radius: 8px;

  :deep(.el-card__body) {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;

    .el-input {
      flex-shrink: 0;
    }

    .el-tree {
      flex: 1;
      min-height: 0;
      overflow: auto;
      margin-top: 8px;
    }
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
