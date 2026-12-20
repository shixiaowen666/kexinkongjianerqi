<!--
  标题：         logManage/alarm/rule/index.vue
  功能：         告警规则
  说明：         基础支撑平台-日志管理-日志告警-告警规则
  当前版本：     1.6
  创建信息：     Created by  郭旭东 on 2026-08-03
  修改记录：
  修改人：        杨一良
    -  2026-08-03：列表/新建编辑/详情
    -  2026-08-13：联调 /basic-support/alert/rule
    -  2026-08-13：通知对象按用户 ID 解析展示名
    -  2026-08-13：通知渠道改用字典 notify_channel
    -  2026-08-13：告警级别改用字典 alert_level
    -  2026-08-13：采集源改用字典 service_code
    -  2026-08-17：查询区改用 PageQueryForm
    -  2026-08-18：监控指标改用字典 metric_code，匹配不到显示原始编码
    -  2026-08-18：提交时按字典文案判定指标联动
    -  2026-09-13：编辑时监控指标不可修改
  修改人：        沈鑫
    -  2026-12-08：从基础支撑平台复制日志管理模块至数据交易平台；接口网关前缀适配为 /data-trade，并按目标平台规范格式化及补充 lint 兼容注释（功能逻辑保持一致）；从数据交易平台复刻至产权登记系统（接口前缀沿用 /data-trade）
-->
<template>
  <div class="list-page">
    <PageQueryForm
      :model="queryParams"
      :fields="queryFields"
      label-width="72px"
      actions-inline
      reset-button-type="primary"
      :reset-fields-on-reset="false"
      @search="handleSearch"
      @reset="handleReset"
    />

    <el-card class="table-card" shadow="never" v-loading="loading">
      <div class="table-actions">
        <el-button type="primary" icon="Plus" @click="handleAdd" class="alarm-rule-add-btn">新建告警规则</el-button>
      </div>
      <el-table :data="tableList" border row-key="id">
        <el-table-column label="规则名称" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">{{ row.ruleName || '无' }}</template>
        </el-table-column>
        <el-table-column label="监控指标" min-width="120" show-overflow-tooltip>
          <template #default="{ row }">
            <span class="metric-text">{{ getMetricLabel(row, metric_code) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="触发条件" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">{{ buildTriggerConditionText(row) }}</template>
        </el-table-column>
        <el-table-column label="告警级别" align="center" width="110">
          <template #default="{ row }">
            <dict-tag v-if="row.alertLevel" :options="alert_level" :value="row.alertLevel" />
            <span v-else>无</span>
          </template>
        </el-table-column>
        <el-table-column label="采集源" min-width="120" show-overflow-tooltip>
          <template #default="{ row }">{{ getCollectSourceText(row, service_code) }}</template>
        </el-table-column>
        <el-table-column label="通知方式" min-width="120" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.notifyEnabled === 0 ? '不通知' : getNotifyChannelsText(row.notifyChannels, notify_channel) }}
          </template>
        </el-table-column>
        <el-table-column label="通知对象" min-width="120" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.notifyEnabled === 0 ? '无' : getNotifyReceiversText(row.notifyReceivers, notifyReceiverNameMap) }}
          </template>
        </el-table-column>
        <el-table-column label="状态" align="center" width="100">
          <template #default="{ row }">
            <el-switch v-model="row.status" :active-value="1" :inactive-value="0" @change="handleStatusChange(row)" />
          </template>
        </el-table-column>
        <el-table-column label="创建时间" width="170" show-overflow-tooltip>
          <template #default="{ row }">{{ row.createTime || '无' }}</template>
        </el-table-column>
        <el-table-column label="操作" align="center" width="180" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="handleOpenDetail(row)">详情</el-button>
            <el-button link type="primary" @click="handleOpenEdit(row)">编辑</el-button>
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

    <AlarmRuleFormDialog
      ref="formDialogRef"
      :visible="formDialog.visible"
      :title="formDialog.title"
      :submitting="submitting"
      :is-edit="isFormEdit"
      v-model:form="form"
      @cancel="handleCancel"
      @submit="handleSubmit"
    />

    <AlarmRuleDetailDialog
      :visible="detailDialog.visible"
      :detail="detailDialog.data"
      :loading="detailDialog.loading"
      :receiver-name-map="notifyReceiverNameMap"
      @close="handleCloseDetail"
    />
  </div>
</template>

<script setup lang="ts" name="LogAlarmRule">
import { getCurrentInstance, nextTick, onMounted, reactive, ref, toRefs, computed } from 'vue';
import { PageQueryForm, type PageQueryFieldConfig } from '@trustspace/components';
import {
  addAlarmRule,
  deleteAlarmRule,
  disableAlarmRule,
  enableAlarmRule,
  getAlarmRule,
  listAlarmRule,
  updateAlarmRule,
  type AlarmRuleForm,
  type AlarmRuleVo
} from '@/api/logManage/alarm/rule';
import { optionSelect } from '@/api/system/user';
import AlarmRuleDetailDialog from './components/alarmRuleDetailDialog.vue';
import AlarmRuleFormDialog from './components/alarmRuleFormDialog.vue';
import {
  ALARM_RULE_DIALOG_TITLES,
  ALERT_LEVEL_DICT_TYPE,
  buildAlarmRuleBo,
  buildCollectSourceOptions,
  buildTriggerConditionText,
  collectNotifyReceiverIds,
  COLLECT_SOURCE_ALL_VALUE,
  DEFAULT_REPEAT_INTERVAL,
  getCollectSourceText,
  getMetricLabel,
  getNotifyChannelsText,
  getNotifyReceiversText,
  mapVoToAlarmRuleForm,
  METRIC_CODE_DICT_TYPE,
  NOTIFY_CHANNEL_DICT_TYPE,
  SERVICE_CODE_DICT_TYPE
} from './constants';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { notify_channel, alert_level, service_code, metric_code } = toRefs<any>(
  proxy?.useDict(NOTIFY_CHANNEL_DICT_TYPE, ALERT_LEVEL_DICT_TYPE, SERVICE_CODE_DICT_TYPE, METRIC_CODE_DICT_TYPE)
);

const collectSourceOptions = computed(() => buildCollectSourceOptions(service_code.value || []));
const defaultTimeRange: [Date, Date] = [new Date(2000, 1, 1, 0, 0, 0), new Date(2000, 1, 1, 23, 59, 59)];
/** 通知人 ID -> 展示名 */
const notifyReceiverNameMap = ref<Record<string, string>>({});

const formDialogRef = ref<InstanceType<typeof AlarmRuleFormDialog>>();
const loading = ref(false);
const submitting = ref(false);
const total = ref(0);
const tableList = ref<AlarmRuleVo[]>([]);

const queryParams = reactive({
  metricCode: '',
  ruleName: '',
  alertLevel: '',
  collectSource: '',
  dateRange: [] as string[],
  pageNum: 1,
  pageSize: 10
});

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'metricCode', label: '监控指标', type: 'select', placeholder: '请选择监控指标', options: metric_code.value },
  { prop: 'ruleName', label: '规则名称', type: 'input', placeholder: '请输入规则名称' },
  { prop: 'alertLevel', label: '告警级别', type: 'select', placeholder: '请选择告警级别', options: alert_level.value },
  { prop: 'collectSource', label: '采集源', type: 'select', placeholder: '请选择采集源', options: collectSourceOptions.value },
  {
    prop: 'dateRange',
    label: '创建时间',
    type: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD HH:mm:ss',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间',
    componentProps: { defaultTime: defaultTimeRange }
  }
]);

const formDialog = reactive<{ visible: boolean; title: string; editId?: string | number }>({
  visible: false,
  title: ALARM_RULE_DIALOG_TITLES.create,
  editId: undefined
});

/** 编辑弹窗：监控指标不可改 */
const isFormEdit = computed(() => formDialog.editId != null && formDialog.editId !== '');

const detailDialog = reactive<{ visible: boolean; loading: boolean; data: AlarmRuleVo | null }>({
  visible: false,
  loading: false,
  data: null
});

const createEmptyForm = (): AlarmRuleForm => ({
  ruleName: '',
  metricCode: '',
  alertLevel: '',
  operator: '',
  thresholdValue: undefined,
  durationMinutes: undefined,
  calculationWindowMinutes: undefined,
  serviceCodes: [],
  notifyMessage: '',
  notifyChannels: [],
  notifyReceivers: [],
  notifyRepeatIntervalMinutes: DEFAULT_REPEAT_INTERVAL,
  status: 1
});

const form = ref<AlarmRuleForm>(createEmptyForm());

/** 组装列表查询参数 */
const buildQueryParams = () => {
  const collectSource = queryParams.collectSource;
  return {
    pageNum: queryParams.pageNum,
    pageSize: queryParams.pageSize,
    metricCode: queryParams.metricCode || undefined,
    ruleName: queryParams.ruleName.trim() || undefined,
    alertLevel: queryParams.alertLevel || undefined,
    sourceScope: collectSource === COLLECT_SOURCE_ALL_VALUE ? 'ALL' : collectSource ? 'INCLUDE' : undefined,
    serviceCode: collectSource && collectSource !== COLLECT_SOURCE_ALL_VALUE ? collectSource : undefined,
    startTime: queryParams.dateRange?.[0],
    endTime: queryParams.dateRange?.[1]
  };
};

/** 重置查询条件 */
const resetQueryParams = () => {
  queryParams.metricCode = '';
  queryParams.ruleName = '';
  queryParams.alertLevel = '';
  queryParams.collectSource = '';
  queryParams.pageNum = 1;
  queryParams.pageSize = 10;
  queryParams.dateRange = [];
};

/** 重置表单 */
const resetForm = () => {
  form.value = createEmptyForm();
};

/** 一次 optionselect(userIds) 解析通知人展示名 */
const resolveNotifyReceiverNames = async (rows: AlarmRuleVo[]) => {
  const ids = collectNotifyReceiverIds(rows).filter((id) => !notifyReceiverNameMap.value[id]);
  if (!ids.length) return;
  try {
    const res = await optionSelect(ids);
    const next = { ...notifyReceiverNameMap.value };
    (res.data || []).forEach((user) => {
      const id = String(user.userId);
      next[id] = user.nickName || user.userName || id;
    });
    notifyReceiverNameMap.value = next;
  } catch {
    // 解析失败时列表仍展示 ID
  }
};

/** 查询列表 */
const getList = async () => {
  loading.value = true;
  try {
    const res = (await listAlarmRule(buildQueryParams())) as unknown as {
      data?: { rows?: AlarmRuleVo[]; total?: number };
      rows?: AlarmRuleVo[];
      total?: number;
    };
    const page = res?.data ?? res;
    tableList.value = page?.rows ?? [];
    total.value = page?.total ?? 0;
    await resolveNotifyReceiverNames(tableList.value);
  } finally {
    loading.value = false;
  }
};

/** 分页变更 */
const changePage = ({ page, limit }: { page: number; limit: number }) => {
  queryParams.pageNum = page;
  queryParams.pageSize = limit;
  getList();
};

/** 点击查询 */
const handleSearch = () => {
  queryParams.pageNum = 1;
  getList();
};

/** 重置查询并刷新列表 */
const handleReset = () => {
  resetQueryParams();
  getList();
};

/** 打开新增弹窗 */
const handleAdd = async () => {
  resetForm();
  formDialog.title = ALARM_RULE_DIALOG_TITLES.create;
  formDialog.editId = undefined;
  formDialog.visible = true;
  await nextTick();
  formDialogRef.value?.clearFormValidate();
};

/** 打开编辑弹窗 */
const handleOpenEdit = async (row: AlarmRuleVo) => {
  formDialog.title = ALARM_RULE_DIALOG_TITLES.edit;
  formDialog.editId = row.id;
  form.value = mapVoToAlarmRuleForm(row, service_code.value || []);
  formDialog.visible = true;
  await nextTick();
  formDialogRef.value?.clearFormValidate();
};

/** 关闭表单弹窗 */
const handleCancel = async () => {
  formDialog.visible = false;
  formDialog.editId = undefined;
  resetForm();
  await nextTick();
  formDialogRef.value?.clearFormValidate();
};

/** 打开详情 */
/** 打开详情：等接口返回后再写入，避免详情对 detail 监听触发两次 */
const handleOpenDetail = async (row: AlarmRuleVo) => {
  detailDialog.visible = true;
  detailDialog.loading = true;
  detailDialog.data = null;
  try {
    const res = (await getAlarmRule(row.id)) as unknown as { data?: AlarmRuleVo } & AlarmRuleVo;
    detailDialog.data = (res?.data ?? res) as AlarmRuleVo;
  } catch {
    detailDialog.data = { ...row };
  } finally {
    detailDialog.loading = false;
  }
};

/** 关闭详情 */
const handleCloseDetail = () => {
  detailDialog.visible = false;
  detailDialog.data = null;
};

/** 启停状态切换 */
const handleStatusChange = async (row: AlarmRuleVo) => {
  const nextStatus = Number(row.status);
  const prevStatus = nextStatus === 1 ? 0 : 1;
  try {
    if (nextStatus === 1) {
      await enableAlarmRule(row.id);
    } else {
      await disableAlarmRule(row.id);
    }
    proxy?.$modal.msgSuccess(`已${nextStatus === 1 ? '启用' : '停用'}规则：${row.ruleName}`);
  } catch {
    row.status = prevStatus;
  }
};

/** 删除规则 */
const handleDelete = async (row: AlarmRuleVo) => {
  try {
    await proxy?.$modal.confirm(`是否确认删除名称为"${row.ruleName}"的数据项？`);
    await deleteAlarmRule(row.id);
    proxy?.$modal.msgSuccess('删除成功');
    getList();
  } catch {
    // 取消删除
  }
};

/** 提交新增/编辑 */
const handleSubmit = async () => {
  const isValid = await formDialogRef.value?.validateForm();
  if (!isValid) return;

  submitting.value = true;
  try {
    const payload = buildAlarmRuleBo(form.value, service_code.value || [], metric_code.value || []);
    if (formDialog.editId != null && formDialog.editId !== '') {
      await updateAlarmRule({ ...payload, id: formDialog.editId });
      proxy?.$modal.msgSuccess(`已更新规则：${form.value.ruleName}`);
    } else {
      await addAlarmRule(payload);
      proxy?.$modal.msgSuccess(`已新增规则：${form.value.ruleName}`);
    }
    await handleCancel();
    getList();
  } finally {
    submitting.value = false;
  }
};

onMounted(() => {
  getList();
});
</script>

<style scoped lang="scss">
.table-actions {
  flex-shrink: 0;
  margin-bottom: 16px;
}

:deep(.alarm-rule-add-btn.alarm-rule-add-btn) {
  --el-button-size: 32px !important;
  min-height: 32px !important;
  height: 32px !important;
  padding: 0 16px !important;
  line-height: 1 !important;
}

.metric-text {
  color: var(--el-color-primary);
}
</style>
