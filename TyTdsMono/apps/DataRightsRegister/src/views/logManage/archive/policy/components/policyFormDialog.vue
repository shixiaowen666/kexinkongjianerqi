<!--
  标题：      policyFormDialog.vue
  功能：      清理策略新增/编辑弹窗
  说明：      封装策略名称、适用范围、清理条件等表单字段
  当前版本：  1.2
  创建信息：  Created by 杨一良 on 2026-08-03
  修改记录：
  修改人：        杨一良
    -  2026-08-13：联调对齐 DAY/WEEK、cleanConditionType、weekDay
    -  2026-08-13：适用范围/执行方式/周几改用数据字典
  修改人：       沈鑫
  -  2026-11-20：弹窗取消按钮统一补充 type="primary" plain（沈鑫）
  修改人：        沈鑫
    -  2026-12-08：从基础支撑平台复制日志管理模块至数据交易平台；接口网关前缀适配为 /data-trade，并按目标平台规范格式化及补充 lint 兼容注释（功能逻辑保持一致）；从数据交易平台复刻至产权登记系统（接口前缀沿用 /data-trade）
-->
<template>
  <el-dialog v-model="dialogVisible" :title="title" width="560px" append-to-body destroy-on-close @close="handleClose">
    <el-form ref="formRef" :model="formModel" :rules="rules" label-width="120px" class="policy-form">
      <el-form-item label="策略名称" prop="strategyName">
        <el-input v-model="formModel.strategyName" maxlength="50" clearable placeholder="请输入策略名称" />
      </el-form-item>
      <el-form-item label="适用范围" prop="logType">
        <el-select v-model="formModel.logType" clearable placeholder="请选择适用范围" style="width: 100%">
          <el-option v-for="item in clean_log_type" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="清理条件类型" prop="cleanConditionType">
        <el-select
          v-model="formModel.cleanConditionType"
          clearable
          placeholder="请选择清理条件类型"
          style="width: 100%"
          @change="handleConditionTypeChange"
        >
          <el-option v-for="item in conditionTypeOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item v-if="formModel.cleanConditionType === '0'" label="保留期限(天)" prop="configValue">
        <el-input-number v-model="formModel.configValue" :min="1" :max="3650" controls-position="right" placeholder="请输入保留期限" />
      </el-form-item>
      <el-form-item v-if="formModel.cleanConditionType === '1'" label="存储阈值(%)" prop="configValue">
        <el-input-number v-model="formModel.configValue" :min="1" :max="100" controls-position="right" placeholder="请输入存储阈值" />
      </el-form-item>
      <el-form-item label="执行方式" prop="executeType">
        <el-select v-model="formModel.executeType" clearable placeholder="请选择执行方式" style="width: 100%" @change="handleExecuteTypeChange">
          <el-option v-for="item in log_clean_execute_type" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item v-if="isWeekExecute" label="执行日" prop="weekDay">
        <el-select v-model="formModel.weekDay" clearable placeholder="请选择周几" style="width: 100%">
          <el-option v-for="item in weekDayOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="执行时间" prop="executeTime">
        <el-time-picker v-model="formModel.executeTime" value-format="HH:mm:ss" format="HH:mm:ss" placeholder="请选择执行时间" style="width: 100%" />
      </el-form-item>
      <el-form-item label="清理条件" prop="description" class="form-item--textarea">
        <el-input v-model="formModel.description" type="textarea" :rows="3" maxlength="200" show-word-limit placeholder="请输入清理条件说明" />
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleCancel" type="primary" plain>取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSubmit">确定</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts" name="PolicyFormDialog">
import { computed, getCurrentInstance, nextTick, ref, toRefs } from 'vue';
import type { FormInstance, FormRules } from 'element-plus';
import type { CleanupPolicyForm } from '@/api/logManage/archive/policy/types';
import { buildWeekDayOptions, CLEAN_LOG_TYPE_DICT, CONDITION_TYPE_OPTIONS, LOG_CLEAN_EXECUTE_TYPE_DICT, WEEK_DAY_DICT } from '../constants';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { clean_log_type, log_clean_execute_type, week_day } = toRefs<any>(
  proxy?.useDict(CLEAN_LOG_TYPE_DICT, LOG_CLEAN_EXECUTE_TYPE_DICT, WEEK_DAY_DICT)
);

const props = defineProps<{
  visible: boolean;
  title: string;
  submitting?: boolean;
}>();

const emit = defineEmits<{
  cancel: [];
  submit: [];
}>();

const formModel = defineModel<CleanupPolicyForm>('form', { required: true });
const formRef = ref<FormInstance>();

const conditionTypeOptions = CONDITION_TYPE_OPTIONS;
const weekDayOptions = computed(() => buildWeekDayOptions(week_day.value || []));
const isWeekExecute = computed(() => String(formModel.value.executeType || '').toUpperCase() === 'WEEK');

const dialogVisible = computed({
  get: () => props.visible,
  set: (val: boolean) => {
    if (!val) emit('cancel');
  }
});

const validateWeekDay = (_rule: unknown, value: unknown, callback: (error?: Error) => void) => {
  if (!isWeekExecute.value) {
    callback();
    return;
  }
  if (value == null || value === '') {
    callback(new Error('请选择周几'));
    return;
  }
  callback();
};

const rules = computed<FormRules>(() => ({
  strategyName: [{ required: true, message: '请输入策略名称', trigger: 'blur' }],
  logType: [{ required: true, message: '请选择适用范围', trigger: 'change' }],
  cleanConditionType: [{ required: true, message: '请选择清理条件类型', trigger: 'change' }],
  configValue: [{ required: true, message: '请输入配置值', trigger: 'blur' }],
  executeType: [{ required: true, message: '请选择执行方式', trigger: 'change' }],
  weekDay: [{ validator: validateWeekDay, trigger: 'change' }],
  executeTime: [{ required: true, message: '请选择执行时间', trigger: 'change' }]
}));

/** 条件类型切换时重置配置值 */
const handleConditionTypeChange = () => {
  formModel.value.configValue = formModel.value.cleanConditionType === '1' ? 85 : 90;
};

const handleExecuteTypeChange = () => {
  if (!isWeekExecute.value) {
    formModel.value.weekDay = undefined;
  }
  nextTick(() => formRef.value?.clearValidate(['weekDay']));
};

const handleClose = () => emit('cancel');
const handleCancel = () => emit('cancel');
const handleSubmit = () => emit('submit');

const validateForm = async () => {
  if (!formRef.value) return false;
  try {
    await formRef.value.validate();
    return true;
  } catch {
    return false;
  }
};

const clearFormValidate = async () => {
  await nextTick();
  formRef.value?.clearValidate();
};

defineExpose({ validateForm, clearFormValidate });
</script>

<style scoped lang="scss">
.policy-form {
  padding-right: 12px;

  :deep(.el-input-number) {
    width: 100%;
  }

  .form-item--textarea {
    align-items: flex-start;

    :deep(.el-form-item__label) {
      height: auto;
      line-height: 22px;
      padding-top: 6px;
    }
  }
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}
</style>
