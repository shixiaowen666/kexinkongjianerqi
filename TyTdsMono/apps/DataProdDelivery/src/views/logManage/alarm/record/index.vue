<!--
  标题：         logManage/alarm/record/index.vue
  功能：         告警记录
  说明：         基础支撑平台-日志管理-日志告警-告警记录；布局复用 list-page 公共样式
  当前版本：     1.7
  创建信息：     Created by  郭旭东 on 2026-08-03
  修改记录：
  修改人：        杨一良
    -  2026-08-03：列表/详情
    -  2026-08-11：列表字段对齐原型（采集源/通知状态/重新通知/导出）
    -  2026-08-13：告警级别改用字典 alert_level
    -  2026-08-13：采集源改用字典 service_code
    -  2026-08-14：联调 /basic-support/alert/record
    -  2026-08-14：字段对齐 alertCode / triggerValue / notifyStatus 0~5
    -  2026-08-15：重新通知改调 failed-detail 失败渠道详情
    -  2026-08-17：查询区改用 PageQueryForm
    -  2026-08-18：监控指标改用字典 metric_code，匹配不到显示原始编码
    -  2026-09-09：通知状态色对齐全局状态颜色规范
    -  2026-09-23：详情触发条件为空时回退规则阈值文案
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
        <el-button type="primary" class="export-btn" :loading="exporting" @click="handleExport">
          <svg class="svg-icon" aria-hidden="true">
            <use xlink:href="#icon-downloadBtn"></use>
          </svg>
          导出</el-button
        >
      </div>
      <el-table :data="tableList" border :row-key="getAlarmRecordId">
        <el-table-column label="告警ID" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">{{ getAlarmRecordDisplayId(row) }}</template>
        </el-table-column>
        <el-table-column label="监控指标" min-width="130" show-overflow-tooltip>
          <template #default="{ row }">
            <span class="metric-text">{{ getMetricLabel(row, metric_code) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="ruleName" label="告警名称" min-width="160" show-overflow-tooltip />
        <el-table-column label="告警级别" align="center" width="110">
          <template #default="{ row }">
            <dict-tag :options="alert_level" :value="row.alertLevel" />
          </template>
        </el-table-column>
        <el-table-column label="采集源" min-width="120" show-overflow-tooltip>
          <template #default="{ row }">{{ getServiceCodeLabel(row, service_code) }}</template>
        </el-table-column>
        <el-table-column label="触发时间" width="170" show-overflow-tooltip>
          <template #default="{ row }">{{ getTriggerTime(row) }}</template>
        </el-table-column>
        <el-table-column label="通知状态" min-width="120" show-overflow-tooltip>
          <template #default="{ row }">
            <dict-tag :options="log_notify_status" :value="normalizeNotifyStatusDictValue(row.notifyStatus)" />
          </template>
        </el-table-column>
        <el-table-column label="操作" align="center" width="160" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="handleOpenDetail(row)">详情</el-button>
            <el-button v-if="canRenotifyRecord(row)" link type="primary" @click="handleOpenRenotify(row)">重新通知</el-button>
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

    <AlarmRecordDetailDialog :visible="detailDialog.visible" :detail="detailDialog.data" :loading="detailDialog.loading" @close="handleCloseDetail" />
    <AlarmRecordRenotifyDialog
      :visible="renotifyDialog.visible"
      :detail="renotifyDialog.data"
      :failed-list="renotifyDialog.failedList"
      :loading="renotifyDialog.loading"
      @close="handleCloseRenotify"
      @success="getList"
    />
  </div>
</template>

<script setup lang="ts" name="LogAlarmRecord">
import { computed, getCurrentInstance, onMounted, reactive, ref, toRefs } from 'vue';
import { PageQueryForm, type PageQueryFieldConfig } from '@trustspace/components';
import {
  ALERT_RECORD_EXPORT_URL,
  getAlarmRecord,
  getAlarmRecordFailedDetail,
  listAlarmRecord,
  type AlarmRecordFailedReceiverVo,
  type AlarmRecordVo
} from '@/api/logManage/alarm/record';
import { getAlarmRule, type AlarmRuleVo } from '@/api/logManage/alarm/rule';
import AlarmRecordDetailDialog from './components/alarmRecordDetailDialog.vue';
import AlarmRecordRenotifyDialog from './components/alarmRecordRenotifyDialog.vue';
import {
  ALERT_LEVEL_DICT_TYPE,
  METRIC_CODE_DICT_TYPE,
  NOTIFY_STATUS_DICT_TYPE,
  SERVICE_CODE_DICT_TYPE,
  canRenotifyRecord,
  getAlarmRecordDisplayId,
  getAlarmRecordId,
  getMetricLabel,
  getServiceCodeLabel,
  getTriggerConditionText,
  getTriggerTime,
  normalizeFailedDetailList,
  normalizeNotifyStatusDictValue
} from './constants';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { alert_level, service_code, metric_code, log_notify_status } = toRefs<any>(
  proxy?.useDict(ALERT_LEVEL_DICT_TYPE, SERVICE_CODE_DICT_TYPE, METRIC_CODE_DICT_TYPE, NOTIFY_STATUS_DICT_TYPE)
);

const defaultTimeRange: [Date, Date] = [new Date(2000, 0, 1, 0, 0, 0), new Date(2000, 0, 1, 23, 59, 59)];

const loading = ref(false);
const exporting = ref(false);
const total = ref(0);
const tableList = ref<AlarmRecordVo[]>([]);

const queryParams = reactive({
  metricCode: '',
  ruleName: '',
  alertLevel: '',
  serviceCode: '',
  dateRange: [] as string[],
  pageNum: 1,
  pageSize: 10
});

const queryFields = computed<PageQueryFieldConfig[]>(() => [
  { prop: 'metricCode', label: '监控指标', type: 'select', placeholder: '请选择监控指标', options: metric_code.value },
  { prop: 'ruleName', label: '告警名称', type: 'input', placeholder: '请输入告警名称' },
  { prop: 'alertLevel', label: '告警级别', type: 'select', placeholder: '请选择告警级别', options: alert_level.value },
  { prop: 'serviceCode', label: '采集源', type: 'select', placeholder: '请选择采集源', options: service_code.value },
  {
    prop: 'dateRange',
    label: '触发时间',
    type: 'daterange',
    format: 'YYYY-MM-DD',
    valueFormat: 'YYYY-MM-DD HH:mm:ss',
    rangeSeparator: '-',
    startPlaceholder: '开始时间',
    endPlaceholder: '结束时间',
    componentProps: { defaultTime: defaultTimeRange }
  }
]);

const detailDialog = reactive<{ visible: boolean; loading: boolean; data: AlarmRecordVo | null }>({
  visible: false,
  loading: false,
  data: null
});

const renotifyDialog = reactive<{
  visible: boolean;
  loading: boolean;
  data: AlarmRecordVo | null;
  failedList: AlarmRecordFailedReceiverVo[];
}>({
  visible: false,
  loading: false,
  data: null,
  failedList: []
});

/** 组装列表/导出查询参数 */
const buildQueryParams = () => ({
  pageNum: queryParams.pageNum,
  pageSize: queryParams.pageSize,
  metricCode: queryParams.metricCode || undefined,
  ruleName: queryParams.ruleName.trim() || undefined,
  alertLevel: queryParams.alertLevel || undefined,
  serviceCode: queryParams.serviceCode || undefined,
  startTime: queryParams.dateRange?.[0],
  endTime: queryParams.dateRange?.[1]
});

/** 重置查询条件 */
const resetQueryParams = () => {
  queryParams.metricCode = '';
  queryParams.ruleName = '';
  queryParams.alertLevel = '';
  queryParams.serviceCode = '';
  queryParams.pageNum = 1;
  queryParams.pageSize = 10;
  queryParams.dateRange = [];
};

/** 查询列表 */
const getList = async () => {
  loading.value = true;
  try {
    const res = (await listAlarmRecord(buildQueryParams())) as unknown as {
      data?: { rows?: AlarmRecordVo[]; total?: number };
      rows?: AlarmRecordVo[];
      total?: number;
    };
    const page = res?.data ?? res;
    tableList.value = page?.rows ?? [];
    total.value = page?.total ?? 0;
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

/** 导出 */
const handleExport = async () => {
  exporting.value = true;
  try {
    const { pageNum: _pageNum, pageSize: _pageSize, ...exportParams } = buildQueryParams() as Record<string, any>;
    await proxy?.download(ALERT_RECORD_EXPORT_URL, exportParams, `alert_record_${new Date().getTime()}.xlsx`);
  } finally {
    exporting.value = false;
  }
};

/** 打开详情 */
const handleOpenDetail = async (row: AlarmRecordVo) => {
  detailDialog.visible = true;
  detailDialog.loading = true;
  detailDialog.data = null;
  const recordId = getAlarmRecordId(row);
  try {
    if (!recordId) {
      detailDialog.data = await fillTriggerCondition({ ...row });
      return;
    }
    const res = (await getAlarmRecord(recordId)) as unknown as { data?: AlarmRecordVo } & AlarmRecordVo;
    const detail = (res?.data ?? res) as AlarmRecordVo;
    detailDialog.data = await fillTriggerCondition({ ...row, ...detail });
  } catch {
    detailDialog.data = await fillTriggerCondition({ ...row });
  } finally {
    detailDialog.loading = false;
  }
};

/** 记录详情未带回触发条件时，用规则阈值拼文案 */
const fillTriggerCondition = async (record: AlarmRecordVo): Promise<AlarmRecordVo> => {
  if (getTriggerConditionText(record) !== '无') return record;
  if (record.ruleId == null || record.ruleId === '') return record;
  try {
    const res = (await getAlarmRule(record.ruleId)) as unknown as { data?: AlarmRuleVo } & AlarmRuleVo;
    const rule = (res?.data ?? res) as AlarmRuleVo;
    const text = getTriggerConditionText(rule);
    if (text === '无') return record;
    return { ...record, ruleDetail: text };
  } catch {
    return record;
  }
};

/** 关闭详情 */
const handleCloseDetail = () => {
  detailDialog.visible = false;
  detailDialog.data = null;
};

/** 打开重新通知（失败渠道走 failed-detail） */
const handleOpenRenotify = async (row: AlarmRecordVo) => {
  renotifyDialog.visible = true;
  renotifyDialog.loading = true;
  renotifyDialog.data = { ...row };
  renotifyDialog.failedList = [];
  const recordId = getAlarmRecordId(row);
  try {
    if (!recordId) return;
    const res = (await getAlarmRecordFailedDetail(recordId)) as unknown as {
      data?: AlarmRecordFailedReceiverVo[] | { data?: AlarmRecordFailedReceiverVo[] };
    };
    renotifyDialog.failedList = normalizeFailedDetailList(res?.data ?? res);
  } catch {
    renotifyDialog.failedList = [];
  } finally {
    renotifyDialog.loading = false;
  }
};

/** 关闭重新通知 */
const handleCloseRenotify = () => {
  renotifyDialog.visible = false;
  renotifyDialog.data = null;
  renotifyDialog.failedList = [];
};

onMounted(() => {
  getList();
});
</script>

<style scoped lang="scss">
.table-actions {
  margin-bottom: 16px;
}

.metric-text {
  color: var(--el-color-primary);
}

.export-btn {
  height: 32px !important;
  min-height: 32px !important;
}
</style>
