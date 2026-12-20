<!--
  标题：         logManage/archive/policy/index.vue
  功能：         清理策略
  说明：         基础支撑平台-日志管理-清理归档-清理策略；布局同告警列表，仅多 Tab 切换
  当前版本：     1.6
  创建信息：     Created by  郭旭东 on 2026-08-03
  修改记录：
  修改人：        杨一良
    -  2026-08-03：对齐告警列表样式，Tab 独立于筛选卡片上方
    -  2026-08-05：Tab 与筛选表单合并至同一 query-card
    -  2026-08-05：Tab 下方补充页面说明小字
    -  2026-08-13：联调 /basic-support/logCleanStrategy*
    -  2026-09-23：列表开关状态与接口 0/1 类型对齐，避免进页误改
  修改人：        沈鑫
    -  2026-12-08：从基础支撑平台复制日志管理模块至数据交易平台；接口网关前缀适配为 /data-trade，并按目标平台规范格式化及补充 lint 兼容注释（功能逻辑保持一致）；从数据交易平台复刻至产权登记系统（接口前缀沿用 /data-trade）
-->
<template>
  <div class="list-page">
    <PolicyPanel v-show="activeTab === 'policy'" ref="policyPanelRef" @add="handleAdd" @edit="handleOpenEdit" @detail="handleOpenDetail">
      <template #query-header>
        <el-tabs v-model="activeTab" class="status-filter-tabs status-filter-tabs--in-card" @tab-change="handleTabChange">
          <el-tab-pane v-for="tab in pageTabs" :key="tab.value" :label="tab.label" :name="tab.value" />
        </el-tabs>
        <p class="query-card-desc">{{ pageDesc }}</p>
      </template>
    </PolicyPanel>

    <ExecutionRecordPanel v-show="activeTab === 'record'" ref="recordPanelRef">
      <template #query-header>
        <el-tabs v-model="activeTab" class="status-filter-tabs status-filter-tabs--in-card" @tab-change="handleTabChange">
          <el-tab-pane v-for="tab in pageTabs" :key="tab.value" :label="tab.label" :name="tab.value" />
        </el-tabs>
        <p class="query-card-desc">{{ pageDesc }}</p>
      </template>
    </ExecutionRecordPanel>

    <PolicyFormDialog
      ref="formDialogRef"
      :visible="formDialog.visible"
      :title="formDialog.title"
      :submitting="submitting"
      v-model:form="form"
      @cancel="handleCancel"
      @submit="handleSubmit"
    />

    <PolicyDetailDialog :visible="detailDialog.visible" :detail="detailDialog.data" :loading="detailDialog.loading" @close="handleCloseDetail" />
  </div>
</template>

<script setup lang="ts" name="LogArchivePolicy">
import { getCurrentInstance, nextTick, reactive, ref, computed } from 'vue';
import {
  addCleanupPolicy,
  getCleanupPolicy,
  updateCleanupPolicy,
  type CleanupPolicyForm,
  type CleanupPolicyVo
} from '@/api/logManage/archive/policy';
import ExecutionRecordPanel from './components/executionRecordPanel.vue';
import PolicyDetailDialog from './components/policyDetailDialog.vue';
import PolicyFormDialog from './components/policyFormDialog.vue';
import PolicyPanel from './components/policyPanel.vue';
import { POLICY_DIALOG_TITLES, POLICY_PAGE_DESC_MAP, POLICY_PAGE_TABS } from './constants';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;

const pageTabs = POLICY_PAGE_TABS;
const activeTab = ref<(typeof POLICY_PAGE_TABS)[number]['value']>('policy');
/** 随 Tab 切换展示对应说明 */
const pageDesc = computed(() => POLICY_PAGE_DESC_MAP[activeTab.value]);

const policyPanelRef = ref<InstanceType<typeof PolicyPanel>>();
const recordPanelRef = ref<InstanceType<typeof ExecutionRecordPanel>>();
const formDialogRef = ref<InstanceType<typeof PolicyFormDialog>>();
const submitting = ref(false);

const formDialog = reactive<{ visible: boolean; title: string; editId?: string | number }>({
  visible: false,
  title: POLICY_DIALOG_TITLES.create,
  editId: undefined
});

const detailDialog = reactive<{ visible: boolean; loading: boolean; data: CleanupPolicyVo | null }>({
  visible: false,
  loading: false,
  data: null
});

const createEmptyForm = (): CleanupPolicyForm => ({
  strategyName: '',
  logType: '0',
  cleanConditionType: '0',
  configValue: 90,
  executeType: 'DAY',
  weekDay: undefined,
  executeTime: '03:00:00',
  description: '',
  status: '0'
});

const form = ref<CleanupPolicyForm>(createEmptyForm());

/** Tab 切换 */
const handleTabChange = (name: string | number) => {
  if (name === 'record') {
    recordPanelRef.value?.getList();
  } else {
    policyPanelRef.value?.getList();
  }
};

const resetForm = () => {
  form.value = createEmptyForm();
};

const handleAdd = async () => {
  resetForm();
  formDialog.title = POLICY_DIALOG_TITLES.create;
  formDialog.editId = undefined;
  formDialog.visible = true;
  await nextTick();
  formDialogRef.value?.clearFormValidate();
};

const handleOpenEdit = async (row: CleanupPolicyVo) => {
  formDialog.title = POLICY_DIALOG_TITLES.edit;
  formDialog.editId = row.cleanStrategyId;
  form.value = {
    cleanStrategyId: row.cleanStrategyId,
    strategyName: row.strategyName,
    logType: row.logType,
    cleanConditionType: row.cleanConditionType || '0',
    configValue: row.configValue,
    executeType: row.executeType || 'DAY',
    weekDay: row.weekDay,
    executeTime: row.executeTime || '',
    description: row.description || '',
    status: String(row.status) === '1' ? '1' : '0'
  };
  formDialog.visible = true;
  await nextTick();
  formDialogRef.value?.clearFormValidate();
};

const handleCancel = async () => {
  formDialog.visible = false;
  formDialog.editId = undefined;
  resetForm();
  await nextTick();
  formDialogRef.value?.clearFormValidate();
};

const handleOpenDetail = async (row: CleanupPolicyVo) => {
  detailDialog.data = { ...row };
  detailDialog.visible = true;
  detailDialog.loading = true;
  try {
    const res = (await getCleanupPolicy(row.cleanStrategyId)) as unknown as { data?: CleanupPolicyVo } & CleanupPolicyVo;
    detailDialog.data = (res?.data ?? res) as CleanupPolicyVo;
  } catch {
    detailDialog.data = { ...row };
  } finally {
    detailDialog.loading = false;
  }
};

const handleCloseDetail = () => {
  detailDialog.visible = false;
  detailDialog.data = null;
};

const handleSubmit = async () => {
  const isValid = await formDialogRef.value?.validateForm();
  if (!isValid) return;

  submitting.value = true;
  try {
    const current = form.value;
    const payload: CleanupPolicyForm = {
      strategyName: current.strategyName,
      logType: current.logType,
      cleanConditionType: current.cleanConditionType,
      configValue: current.configValue,
      executeType: current.executeType,
      weekDay: String(current.executeType || '').toUpperCase() === 'WEEK' ? current.weekDay : undefined,
      executeTime: current.executeTime,
      description: current.description,
      status: current.status || '0'
    };

    if (formDialog.editId != null && formDialog.editId !== '') {
      await updateCleanupPolicy({ ...payload, cleanStrategyId: formDialog.editId });
      proxy?.$modal.msgSuccess(`已更新策略：${current.strategyName}`);
    } else {
      await addCleanupPolicy(payload);
      proxy?.$modal.msgSuccess(`已新增策略：${current.strategyName}`);
    }
    await handleCancel();
    policyPanelRef.value?.getList();
  } finally {
    submitting.value = false;
  }
};
</script>
