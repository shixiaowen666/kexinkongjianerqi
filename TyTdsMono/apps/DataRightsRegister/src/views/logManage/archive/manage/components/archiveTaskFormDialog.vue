<!--
  标题：      archiveTaskFormDialog.vue
  功能：      新建/重新归档任务弹窗
  说明：      封装任务名称、范围、时间、目标等表单字段（对齐 /logArchiveRecord 入参）
  当前版本：  1.4
  创建信息：  Created by 杨一良 on 2026-08-03
  修改记录：
  修改人：    杨一良
    -  2026-08-14：字段对齐 archiveName / archiveScope / planExecuteTime / retainDay
    -  2026-08-14：任务范围/归档目标改用字典
    -  2026-08-15：执行时间须大于当前时间（重新归档校验）
  修改人：       沈鑫
  -  2026-11-20：弹窗取消按钮统一补充 type="primary" plain（沈鑫）
  修改人：        沈鑫
    -  2026-12-08：从基础支撑平台复制日志管理模块至数据交易平台；接口网关前缀适配为 /data-trade，并按目标平台规范格式化及补充 lint 兼容注释（功能逻辑保持一致）；从数据交易平台复刻至产权登记系统（接口前缀沿用 /data-trade）
-->
<template>
  <el-dialog v-model="dialogVisible" :title="title" width="560px" append-to-body destroy-on-close @close="handleClose">
    <el-form ref="formRef" :model="formModel" :rules="rules" label-width="100px" class="archive-form">
      <el-form-item label="任务名称" prop="archiveName">
        <el-input v-model="formModel.archiveName" maxlength="50" clearable placeholder="请输入任务名称" />
      </el-form-item>
      <el-form-item label="任务范围" prop="archiveScope">
        <el-select v-model="formModel.archiveScope" clearable placeholder="请选择任务范围" style="width: 100%">
          <el-option v-for="item in clean_log_type" :key="String(item.value)" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="时间范围" prop="timeRange">
        <el-date-picker
          v-model="formModel.timeRange"
          type="daterange"
          format="YYYY-MM-DD"
          value-format="YYYY-MM-DD"
          start-placeholder="开始时间"
          end-placeholder="结束时间"
          range-separator="-"
          style="width: 100%"
        />
      </el-form-item>
      <el-form-item label="归档目标" prop="archiveTarget">
        <el-select v-model="formModel.archiveTarget" clearable placeholder="请选择归档目标" style="width: 100%">
          <el-option v-for="item in archive_target" :key="String(item.value)" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="执行时间" prop="planExecuteTime">
        <el-date-picker
          v-model="formModel.planExecuteTime"
          type="datetime"
          format="YYYY-MM-DD HH:mm:ss"
          value-format="YYYY-MM-DD HH:mm:ss"
          placeholder="请选择执行时间"
          :disabled-date="disabledExecuteDate"
          style="width: 100%"
        />
      </el-form-item>
      <el-form-item label="保留期限" prop="retainDay">
        <div class="retention-field">
          <el-input-number v-model="formModel.retainDay" :min="1" :max="3650" controls-position="right" />
          <span class="retention-unit">天</span>
        </div>
      </el-form-item>
      <el-form-item label="压缩方式" prop="compressType">
        <el-select v-model="formModel.compressType" clearable placeholder="请选择压缩方式" style="width: 100%">
          <el-option v-for="item in compressTypeOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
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

<script setup lang="ts" name="ArchiveTaskFormDialog">
import { computed, getCurrentInstance, nextTick, ref, toRefs } from 'vue';
import type { FormInstance, FormRules } from 'element-plus';
import type { ArchiveTaskForm } from '@/api/logManage/archive/manage/types';
import { ARCHIVE_TARGET_DICT, CLEAN_LOG_TYPE_DICT, COMPRESS_TYPE_OPTIONS } from '../constants';

const props = defineProps<{
  visible: boolean;
  title: string;
  submitting?: boolean;
}>();

const emit = defineEmits<{
  cancel: [];
  submit: [];
}>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { clean_log_type, archive_target } = toRefs<any>(proxy?.useDict(CLEAN_LOG_TYPE_DICT, ARCHIVE_TARGET_DICT));

const formModel = defineModel<ArchiveTaskForm>('form', { required: true });
const formRef = ref<FormInstance>();
const compressTypeOptions = COMPRESS_TYPE_OPTIONS;

const dialogVisible = computed({
  get: () => props.visible,
  set: (val: boolean) => {
    if (!val) emit('cancel');
  }
});

/** 不可选今天之前的日期 */
const disabledExecuteDate = (time: Date) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return time.getTime() < today.getTime();
};

/** 执行时间须严格大于当前时刻 */
const validatePlanExecuteTime = (_rule: unknown, value: string, callback: (error?: Error) => void) => {
  if (!value) {
    callback(new Error('请选择执行时间'));
    return;
  }
  const selected = new Date(value.replace(/-/g, '/')).getTime();
  if (Number.isNaN(selected) || selected <= Date.now()) {
    callback(new Error('执行时间须大于当前时间'));
    return;
  }
  callback();
};

const rules: FormRules = {
  archiveName: [{ required: true, message: '请输入任务名称', trigger: 'blur' }],
  archiveScope: [{ required: true, message: '请选择任务范围', trigger: 'change' }],
  timeRange: [{ required: true, message: '请选择时间范围', trigger: 'change' }],
  archiveTarget: [{ required: true, message: '请选择归档目标', trigger: 'change' }],
  planExecuteTime: [
    { required: true, message: '请选择执行时间', trigger: 'change' },
    { validator: validatePlanExecuteTime, trigger: 'change' }
  ],
  retainDay: [{ required: true, message: '请输入保留期限', trigger: 'blur' }],
  compressType: [{ required: true, message: '请选择压缩方式', trigger: 'change' }]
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
.archive-form {
  padding-right: 12px;

  :deep(.el-input-number) {
    width: 160px;
  }
}

.retention-field {
  display: flex;
  align-items: center;
  gap: 8px;
}

.retention-unit {
  color: #595959;
  font-size: 14px;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}
</style>
