<!--
  标题：      alarmRuleFormDialog.vue
  功能：      告警规则新增/编辑弹窗
  说明：      监控指标联动阈值单位/持续时长/统计周期；通知方式互斥多选；通知对象多选折叠
  当前版本：  1.6
  创建信息：  Created by 杨一良 on 2026-08-03
  修改记录：
  修改人：        杨一良
    -  2026-08-11：对齐原型联动与通知规则
    -  2026-08-13：联调字段对齐 RemoteAlertRuleBo
    -  2026-08-13：通知对象改为部门树 + 部门用户选择
    -  2026-08-13：通知渠道改用字典 notify_channel
    -  2026-08-13：告警级别改用字典 alert_level
    -  2026-08-13：采集源改用字典 service_code
    -  2026-08-18：监控指标改用字典 metric_code
    -  2026-08-18：对齐原型布局与指标联动（持续时长数字框、阈值单位）
    -  2026-09-13：编辑时监控指标不可修改
  修改人：        沈鑫
    -  2026-12-08：从基础支撑平台复制日志管理模块至数据交易平台；接口网关前缀适配为 /data-trade，并按目标平台规范格式化及补充 lint 兼容注释（功能逻辑保持一致）；从数据交易平台复刻至产权登记系统（接口前缀沿用 /data-trade）
-->
<template>
  <el-dialog v-model="dialogVisible" :title="title" width="640px" append-to-body destroy-on-close @close="handleClose">
    <el-form ref="formRef" :model="formModel" :rules="rules" label-width="140px" class="alarm-rule-form">
      <el-form-item label="规则名称" prop="ruleName">
        <el-input v-model="formModel.ruleName" maxlength="128" clearable placeholder="请输入规则名称" />
      </el-form-item>
      <el-form-item label="监控指标" prop="metricCode">
        <el-select
          v-model="formModel.metricCode"
          :clearable="!isEdit"
          :disabled="isEdit"
          placeholder="请选择监控指标"
          style="width: 100%"
          @change="handleMetricChange"
        >
          <el-option v-for="item in metricOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="告警级别" prop="alertLevel">
        <el-select v-model="formModel.alertLevel" clearable placeholder="请选择告警级别" style="width: 100%">
          <el-option v-for="item in alarmLevelOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="比较运算符" prop="operator">
        <el-select v-model="formModel.operator" clearable placeholder="请选择比较运算符" style="width: 100%">
          <el-option v-for="item in compareOperatorOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="阈值" prop="thresholdValue">
        <div class="threshold-field">
          <el-input-number
            v-model="formModel.thresholdValue"
            :min="0"
            :precision="thresholdPrecision"
            placeholder="如95"
            class="threshold-field__input"
            @change="handleThresholdChange"
          />
          <span v-if="thresholdUnit" class="threshold-field__unit">{{ thresholdUnit }}</span>
        </div>
      </el-form-item>
      <el-form-item v-if="showDuration" label="持续时间（分钟）" prop="durationMinutes" required>
        <el-input-number
          v-model="formModel.durationMinutes"
          :min="1"
          :precision="0"
          placeholder="请输入持续时间"
          style="width: 100%"
          @change="handleDurationChange"
        />
      </el-form-item>
      <el-form-item v-if="showStatPeriod" label="统计周期" prop="calculationWindowMinutes" required>
        <el-select v-model="formModel.calculationWindowMinutes" clearable placeholder="请选择统计周期" style="width: 100%">
          <el-option v-for="item in statPeriodOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="采集源" prop="serviceCodes">
        <el-select
          v-model="formModel.serviceCodes"
          multiple
          filterable
          clearable
          collapse-tags
          :max-collapse-tags="3"
          collapse-tags-tooltip
          placeholder="请选择采集源"
          style="width: 100%"
          @change="handleServiceCodesChange"
        >
          <el-option v-for="item in collectSourceOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="告警内容" prop="notifyMessage">
        <el-input
          v-model="formModel.notifyMessage"
          type="textarea"
          :rows="4"
          maxlength="2000"
          placeholder="数据库主节点-CPU使用率>95%，已持续1分钟，请注意监控"
        />
      </el-form-item>

      <el-form-item label="通知方式" prop="notifyChannels">
        <el-checkbox-group v-model="formModel.notifyChannels" @change="handleNotifyMethodsChange">
          <el-checkbox v-for="item in notifyMethodOptions" :key="item.value" :value="item.value">
            {{ item.label }}
          </el-checkbox>
        </el-checkbox-group>
      </el-form-item>

      <template v-if="needNotifyTarget">
        <el-form-item label="重复通知间隔" prop="notifyRepeatIntervalMinutes" required>
          <el-select v-model="formModel.notifyRepeatIntervalMinutes" clearable placeholder="请选择重复通知间隔" style="width: 100%">
            <el-option v-for="item in repeatIntervalOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="通知对象" prop="notifyReceivers" required>
          <NotifyReceiverSelect v-model="formModel.notifyReceivers" @change="handleNotifyReceiversChange" />
        </el-form-item>
      </template>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain @click="handleCancel">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSubmit">确定</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts" name="AlarmRuleFormDialog">
import { computed, getCurrentInstance, nextTick, ref, toRefs } from 'vue';
import type { FormInstance, FormRules } from 'element-plus';
import type { AlarmRuleForm } from '@/api/logManage/alarm/rule/types';
import {
  ALERT_LEVEL_DICT_TYPE,
  buildCollectSourceOptions,
  buildNotifyMethodOptions,
  COLLECT_SOURCE_ALL_VALUE,
  COMPARE_OPERATOR_OPTIONS,
  DEFAULT_DURATION_MINUTES,
  DEFAULT_STAT_PERIOD_MINUTES,
  getMetricFieldMode,
  getThresholdUnitLabel,
  METRIC_CODE_DICT_TYPE,
  NOTIFY_CHANNEL_DICT_TYPE,
  NOTIFY_NONE_VALUE,
  REPEAT_INTERVAL_OPTIONS,
  SERVICE_CODE_DICT_TYPE,
  STAT_PERIOD_OPTIONS
} from '../constants';
import NotifyReceiverSelect from './notifyReceiverSelect.vue';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { notify_channel, alert_level, service_code, metric_code } = toRefs<any>(
  proxy?.useDict(NOTIFY_CHANNEL_DICT_TYPE, ALERT_LEVEL_DICT_TYPE, SERVICE_CODE_DICT_TYPE, METRIC_CODE_DICT_TYPE)
);

const props = withDefaults(
  defineProps<{
    visible: boolean;
    title: string;
    submitting?: boolean;
    /** 编辑模式：监控指标不可修改 */
    isEdit?: boolean;
  }>(),
  {
    submitting: false,
    isEdit: false
  }
);

const emit = defineEmits<{
  cancel: [];
  submit: [];
}>();

const formModel = defineModel<AlarmRuleForm>('form', { required: true });
const formRef = ref<FormInstance>();

const metricOptions = computed(() => metric_code.value || []);
const alarmLevelOptions = computed(() => alert_level.value || []);
const compareOperatorOptions = COMPARE_OPERATOR_OPTIONS;
const statPeriodOptions = STAT_PERIOD_OPTIONS;
/** 「全部」+ 字典微服务编码 */
const collectSourceOptions = computed(() => buildCollectSourceOptions(service_code.value || []));
/** 「不通知」+ 字典渠道 */
const notifyMethodOptions = computed(() => buildNotifyMethodOptions(notify_channel.value || []));
const repeatIntervalOptions = REPEAT_INTERVAL_OPTIONS;

const dialogVisible = computed({
  get: () => props.visible,
  set: (val: boolean) => {
    if (!val) emit('cancel');
  }
});

const metricFieldMode = computed(() => getMetricFieldMode(formModel.value.metricCode, metricOptions.value));
const showDuration = computed(() => metricFieldMode.value === 'with_duration');
const showStatPeriod = computed(() => metricFieldMode.value === 'with_stat_period');
const thresholdUnit = computed(() => getThresholdUnitLabel(formModel.value.metricCode, metricOptions.value));
const thresholdPrecision = computed(() => (thresholdUnit.value === '次/条' ? 0 : 2));

/** 选择了有效通知渠道（非仅「不通知」）时需填写通知对象 */
const needNotifyTarget = computed(() => {
  const methods = formModel.value.notifyChannels || [];
  return methods.some((item) => item !== NOTIFY_NONE_VALUE);
});

const validateDuration = (_rule: unknown, value: unknown, callback: (error?: Error) => void) => {
  if (getMetricFieldMode(formModel.value.metricCode, metricOptions.value) !== 'with_duration') {
    callback();
    return;
  }
  if (value == null || value === '') {
    callback(new Error('请输入持续时间'));
    return;
  }
  callback();
};

const validateStatPeriod = (_rule: unknown, value: unknown, callback: (error?: Error) => void) => {
  if (getMetricFieldMode(formModel.value.metricCode, metricOptions.value) !== 'with_stat_period') {
    callback();
    return;
  }
  if (value == null || value === '') {
    callback(new Error('请选择统计周期'));
    return;
  }
  callback();
};

const validateNotifyMethods = (_rule: unknown, value: string[], callback: (error?: Error) => void) => {
  if (!value?.length) {
    callback(new Error('请选择通知方式'));
    return;
  }
  callback();
};

const validateNotifyUsers = (_rule: unknown, value: string[], callback: (error?: Error) => void) => {
  const methods = formModel.value.notifyChannels || [];
  const needTarget = methods.some((item) => item !== NOTIFY_NONE_VALUE);
  if (!needTarget) {
    callback();
    return;
  }
  if (!value?.length) {
    callback(new Error('请选择通知对象'));
    return;
  }
  callback();
};

const validateRepeatInterval = (_rule: unknown, value: unknown, callback: (error?: Error) => void) => {
  const methods = formModel.value.notifyChannels || [];
  const needTarget = methods.some((item) => item !== NOTIFY_NONE_VALUE);
  if (!needTarget) {
    callback();
    return;
  }
  if (value == null || value === '') {
    callback(new Error('请选择重复通知间隔'));
    return;
  }
  callback();
};

/**
 * 规则保持静态引用：勿用 computed 随表单状态重建 rules，
 * 否则勾选通知方式等操作会触发整表校验。
 */
const rules: FormRules = {
  ruleName: [{ required: true, message: '请输入规则名称', trigger: 'blur' }],
  metricCode: [{ required: true, message: '请选择监控指标', trigger: 'change' }],
  alertLevel: [{ required: true, message: '请选择告警级别', trigger: 'change' }],
  operator: [{ required: true, message: '请选择比较运算符', trigger: 'change' }],
  thresholdValue: [{ required: true, message: '请输入阈值', trigger: 'change' }],
  durationMinutes: [{ validator: validateDuration, trigger: 'change' }],
  calculationWindowMinutes: [{ validator: validateStatPeriod, trigger: 'change' }],
  serviceCodes: [{ required: true, message: '请选择采集源', trigger: 'change', type: 'array' }],
  notifyChannels: [{ validator: validateNotifyMethods, trigger: 'change' }],
  notifyReceivers: [{ validator: validateNotifyUsers, trigger: 'change' }],
  notifyRepeatIntervalMinutes: [{ validator: validateRepeatInterval, trigger: 'change' }]
};

/** 阈值变更后触发本项校验 */
const handleThresholdChange = () => {
  nextTick(() => {
    formRef.value?.validateField('thresholdValue');
  });
};

/** 持续时间变更后触发本项校验 */
const handleDurationChange = () => {
  nextTick(() => {
    formRef.value?.validateField('durationMinutes');
  });
};

/**
 * 监控指标变更：清空互斥字段，避免提交脏数据
 */
const handleMetricChange = () => {
  const mode = getMetricFieldMode(formModel.value.metricCode, metricOptions.value);
  if (mode === 'with_duration') {
    if (formModel.value.durationMinutes == null) formModel.value.durationMinutes = DEFAULT_DURATION_MINUTES;
    formModel.value.calculationWindowMinutes = undefined;
  } else if (mode === 'with_stat_period') {
    if (formModel.value.calculationWindowMinutes == null) {
      formModel.value.calculationWindowMinutes = DEFAULT_STAT_PERIOD_MINUTES;
    }
    formModel.value.durationMinutes = undefined;
  } else {
    formModel.value.durationMinutes = undefined;
    formModel.value.calculationWindowMinutes = undefined;
  }
  nextTick(() => {
    formRef.value?.clearValidate(['durationMinutes', 'calculationWindowMinutes', 'thresholdValue']);
  });
};

/**
 * 采集源互斥：「全部」与具体服务不可同时勾选
 * 选全部时提交会展开为字典全部服务编码
 */
const handleServiceCodesChange = (values: string[]) => {
  const last = values[values.length - 1];
  if (last === COLLECT_SOURCE_ALL_VALUE) {
    formModel.value.serviceCodes = [COLLECT_SOURCE_ALL_VALUE];
  } else if (values.includes(COLLECT_SOURCE_ALL_VALUE)) {
    formModel.value.serviceCodes = values.filter((item) => item !== COLLECT_SOURCE_ALL_VALUE);
  }
  nextTick(() => {
    formRef.value?.clearValidate(['serviceCodes']);
  });
};

/**
 * 通知方式互斥：「不通知」与其他选项不可同时勾选
 * 仅清理本区块校验，避免连带整表报错
 */
const handleNotifyMethodsChange = (values: string[]) => {
  const last = values[values.length - 1];
  if (last === NOTIFY_NONE_VALUE) {
    formModel.value.notifyChannels = [NOTIFY_NONE_VALUE];
    formModel.value.notifyReceivers = [];
  } else if (values.includes(NOTIFY_NONE_VALUE)) {
    formModel.value.notifyChannels = values.filter((item) => item !== NOTIFY_NONE_VALUE);
  }
  nextTick(() => {
    formRef.value?.clearValidate(['notifyChannels', 'notifyReceivers', 'notifyRepeatIntervalMinutes']);
  });
};

/** 通知对象变更后清理本项校验 */
const handleNotifyReceiversChange = () => {
  nextTick(() => {
    formRef.value?.clearValidate(['notifyReceivers']);
  });
};

/** 关闭弹窗 */
const handleClose = () => {
  emit('cancel');
};

/** 取消 */
const handleCancel = () => {
  emit('cancel');
};

/** 提交 */
const handleSubmit = () => {
  emit('submit');
};

/** 校验表单 */
const validateForm = async () => {
  if (!formRef.value) return false;
  try {
    await formRef.value.validate();
    return true;
  } catch {
    return false;
  }
};

/** 清空校验 */
const clearFormValidate = async () => {
  await nextTick();
  formRef.value?.clearValidate();
};

defineExpose({
  validateForm,
  clearFormValidate
});
</script>

<style scoped lang="scss">
.alarm-rule-form {
  :deep(.el-form-item) {
    margin-bottom: 16px;
  }

  :deep(.el-input__wrapper),
  :deep(.el-textarea__inner),
  :deep(.el-select__wrapper) {
    background-color: #f7f8fa;
    box-shadow: none;
  }

  :deep(.el-input-number) {
    width: 100%;
  }

  :deep(.el-checkbox-group) {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 16px;
  }
}

.threshold-field {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
}

.threshold-field__input {
  flex: 1;
}

.threshold-field__unit {
  flex-shrink: 0;
  color: #595959;
  font-size: 14px;
}

.dialog-footer {
  display: flex;
  justify-content: center;
  gap: 12px;
}
</style>
