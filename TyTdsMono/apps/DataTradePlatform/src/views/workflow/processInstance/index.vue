<!--
  标题：         index.vue
  功能：         流程实例列表
  说明：         流程实例列表：筛选、分页、状态展示；详情/审核入口预留
  当前版本：     1.1
  修改记录：
  修改人：       yaolei
    - 2026-10-27：流程实例列表UI改造
  修改人：       沈鑫
    - 2026-11-09：分页器固定底部改造：表格卡片套用全局 fixed-pagination-card 公共规范，表格 height=100% 内部滚动，分页常驻卡片底部
-->
<template>
  <div class="list-page process-instance-page">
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
        />
      </transition>
      <!-- fixed-pagination-card：全局公共规范，分页器固定卡片底部，表格内部滚动 -->
      <el-card class="table-card fixed-pagination-card" shadow="never">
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
          <el-table v-loading="loading" border :data="processInstanceList" height="100%" @selection-change="handleSelectionChange">
            <el-table-column type="selection" width="55" align="left" />
            <el-table-column align="left" type="index" label="序号" width="60"></el-table-column>
            <el-table-column :show-overflow-tooltip="true" prop="businessCode" align="left" label="业务编码" min-width="140"></el-table-column>
            <el-table-column :show-overflow-tooltip="true" prop="businessTitle" align="left" label="业务标题" min-width="140"></el-table-column>
            <el-table-column :show-overflow-tooltip="true" align="left" min-width="150" label="流程定义名称">
              <template #default="scope">
                <span>{{ scope.row.flowName }}v{{ scope.row.version }}</span>
              </template>
            </el-table-column>
            <el-table-column :show-overflow-tooltip="true" align="left" prop="flowCode" min-width="140" label="流程定义编码"></el-table-column>
            <el-table-column :show-overflow-tooltip="true" align="left" prop="categoryName" label="流程分类" min-width="110"></el-table-column>
            <el-table-column :show-overflow-tooltip="true" align="left" prop="nodeName" label="任务名称" min-width="110"></el-table-column>
            <el-table-column align="left" prop="createByName" :show-overflow-tooltip="true" label="申请人" min-width="100"></el-table-column>
            <el-table-column align="left" prop="version" label="版本号" min-width="90">
              <template #default="scope"> v{{ scope.row.version }}.0</template>
            </el-table-column>
            <el-table-column
              v-if="tab === 'running'"
              v-hasPermi="['workflow:instance:active']"
              align="left"
              prop="isSuspended"
              label="状态"
              min-width="80"
            >
              <template #default="scope">
                <el-tag v-if="!scope.row.isSuspended" type="success">激活</el-tag>
                <el-tag v-else type="danger">挂起</el-tag>
              </template>
            </el-table-column>
            <el-table-column align="left" label="流程状态" min-width="100">
              <template #default="scope">
                <dict-tag :options="wf_business_status" :value="scope.row.flowStatus"></dict-tag>
              </template>
            </el-table-column>
            <el-table-column :show-overflow-tooltip="true" align="left" prop="createTime" label="启动时间" min-width="180"></el-table-column>
            <el-table-column
              v-if="tab === 'finish'"
              :show-overflow-tooltip="true"
              align="left"
              prop="updateTime"
              label="结束时间"
              min-width="180"
            ></el-table-column>
            <el-table-column label="操作" align="left" min-width="220" fixed="right" class-name="table-ops-cell">
              <template #default="scope">
                <div class="process-instance-ops">
                  <el-popover v-if="tab === 'running'" :ref="`popoverRef${scope.$index}`" trigger="click" placement="left" :width="300">
                    <el-input v-model="deleteReason" resize="none" :rows="3" type="textarea" placeholder="请输入作废原因" />
                    <div style="text-align: right; margin: 5px 0px 0px 0px">
                      <el-button size="small" text @click="cancelPopover(scope.$index)">取消</el-button>
                      <el-button size="small" type="primary" @click="handleInvalid(scope.row)">确认</el-button>
                    </div>
                    <template #reference>
                      <el-button link type="primary">作废</el-button>
                    </template>
                  </el-popover>
                  <el-button v-if="tab === 'running'" v-hasPermi="['workflow:instance:remove']" link type="primary" @click="handleDelete(scope.row)"
                    >删除</el-button
                  >
                  <el-button v-hasPermi="['workflow:instance:query']" link type="primary" @click="handleView(scope.row)">查看</el-button>
                  <el-button v-hasPermi="['workflow:instance:variableQuery']" link type="primary" @click="handleInstanceVariable(scope.row)"
                    >变量</el-button
                  >
                </div>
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
      <el-card v-loading="variableLoading">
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
      <el-card v-loading="variableLoading">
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
import { FlowInstanceQuery, FlowInstanceVO } from '@/api/workflow/instance/types';
import workflowCommon from '@/api/workflow/workflowCommon';
import { RouterJumpVo } from '@/api/workflow/workflowCommon/types';
import { listUser } from '@/api/system/user';
import VueJsonPretty from 'vue-json-pretty';
import 'vue-json-pretty/lib/styles.css';
import { FormInstance } from 'element-plus';
import { PageQueryForm } from '@trustspace/components';
import type { PageQueryFieldConfig, PageQueryFormOption } from '@trustspace/components';
//审批记录组件
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { wf_business_status } = toRefs<any>(proxy?.useDict('wf_business_status'));

/** 申请人下拉选项，数据来自用户列表 */
const applicantOptions = ref<PageQueryFormOption[]>([]);

/** 查询表单字段配置 */
const queryFields = computed<PageQueryFieldConfig[]>(() => [
  {
    prop: 'createByIds',
    label: '申请人',
    type: 'select',
    placeholder: '请选择申请人',
    options: applicantOptions.value,
    componentProps: {
      multiple: true,
      filterable: true,
      collapseTags: true,
      collapseTagsTooltip: true
    }
  },
  { prop: 'nodeName', label: '任务名称', type: 'input', placeholder: '请输入任务名称' },
  { prop: 'flowName', label: '流程定义名称', type: 'input', placeholder: '请输入流程定义名称' },
  { prop: 'flowCode', label: '流程定义编码', type: 'input', placeholder: '请输入流程定义编码' }
]);
const form = ref<Record<string, any>>({
  instanceId: undefined,
  key: undefined,
  value: undefined
});
const ruleFormRef = ref<FormInstance>();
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

const processDefinitionDialog = reactive<DialogOption>({
  visible: false,
  title: '流程定义'
});

const tab = ref('running');
// 作废原因
const deleteReason = ref('');

// 查询参数
const queryParams = ref<FlowInstanceQuery>({
  pageNum: 1,
  pageSize: 10,
  nodeName: undefined,
  flowName: undefined,
  flowCode: undefined,
  createByIds: []
});

/** 拉取申请人下拉，分页固定 999 */
const loadApplicantOptions = async () => {
  try {
    const res = await listUser({ pageNum: 1, pageSize: 999 });
    applicantOptions.value = (res.rows ?? []).map((item) => ({
      label: item.nickName || item.userName,
      value: item.userId
    }));
  } catch (error) {
    console.error('申请人列表请求失败：', error);
  }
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
  queryParams.value.pageNum = 1;
  queryParams.value.pageSize = 10;
  queryParams.value.createByIds = [];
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
  loadApplicantOptions();
});
</script>

<style lang="scss" scoped>
.process-instance-page {
  .list-page__main {
    flex: 1;
    min-width: 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  :deep(.workflow-toolbar-btn.el-button) {
    --el-button-size: 32px !important;
    height: 32px !important;
    min-height: 32px !important;
    padding: 0 16px !important;
    line-height: 1 !important;
  }

  :deep(.el-table td.table-ops-cell) {
    height: auto !important;

    > .cell {
      overflow: visible;
    }
  }
}

.process-instance-ops {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: 8px;
  white-space: nowrap;

  :deep(.el-button) {
    margin-left: 0 !important;
    padding: 0 4px;
    flex-shrink: 0;
  }
}

.table-card {
  .table-btn {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    margin-bottom: 6px;
  }

  /* el-tabs 纵向 flex 链路：tab 内容区撑满剩余高度，表格 height=100% 内部滚动，分页由全局 fixed-pagination-card 承担 flex-shrink:0 */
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

      > .el-table {
        flex: 1;
        min-height: 0;
      }
    }
  }
}
</style>
