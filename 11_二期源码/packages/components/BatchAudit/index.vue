<!--
  标题：      BatchAudit/index.vue
  功能：      通用批量审核（审批）弹窗
  说明：      1. 顶部统计条展示待审核条数并支持清空；中部预览表格按列配置展示待审核记录，可单条移除
             2. 底部审批结果（同意/驳回）与审批意见，校验通过后 emit confirm
             3. 传入 submitFn 时由弹窗自行提交并 emit submitted；未传入时仅 emit confirm，由页面接管
             4. 公共组件（@trustspace/components），不感知业务字段；ID 组装（items/recordIds/taskIds）由页面 submitFn 适配
  当前版本：   1.2
  创建人：     沈鑫
  创建信息：   Created on 2026-10-23
  修改记录：
  修改人：     沈鑫
    -  2026-10-27：新增 showPublicity 可选配置——审核通过时展示「是否公示 / 公示天数」表单并随 payload 提交；结果/意见标签与选项文案支持自定义；迁入 @trustspace/components 公共包供多端复用；修复弹窗根样式 ::deep 双冒号导致 header/body/footer 样式未生效的问题
    -  2026-10-29：「是否公示」置为否时隐藏「公示天数」输入项
-->
<template>
  <el-dialog
    v-model="dialogVisible"
    :title="title"
    :width="width"
    append-to-body
    destroy-on-close
    :close-on-click-modal="false"
    class="batch-audit-dialog"
    @close="handleClose"
  >
    <div class="batch-audit-summary">
      <span class="batch-audit-summary__text">
        已选择 <em>{{ currentRows.length }}</em> 条审核中的数据，确认后将统一提交审核结果
      </span>
      <el-button link type="primary" :disabled="loading" @click="handleClear">清空</el-button>
    </div>

    <el-table :data="currentRows" :row-key="rowKey" border size="small" max-height="260" class="batch-audit-table">
      <el-table-column
        v-for="column in columns"
        :key="getColumnKey(column)"
        :prop="column.prop"
        :label="column.label"
        :width="column.width"
        :min-width="column.minWidth"
        :align="column.align || 'left'"
        :show-overflow-tooltip="column.showOverflowTooltip !== false"
      >
        <template #default="{ row }">{{ formatCell(row, column) }}</template>
      </el-table-column>
      <el-table-column v-if="removable" label="操作" width="70" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :disabled="loading" @click="handleRemove(row)">移除</el-button>
        </template>
      </el-table-column>
      <template #empty>
        <span class="batch-audit-table__empty">暂无待审核数据</span>
      </template>
    </el-table>

    <el-form ref="formRef" :model="form" :rules="rules" label-width="88px" class="batch-audit-form">
      <el-form-item :label="resultLabel" prop="result" class="batch-audit-result-item">
        <el-radio-group v-model="form.result" class="batch-audit-radio-group">
          <el-radio :value="agreeValue">{{ agreeLabel }}</el-radio>
          <el-radio :value="rejectValue">{{ rejectLabel }}</el-radio>
        </el-radio-group>
      </el-form-item>

      <!-- 公示信息：仅开启 showPublicity 且审核通过时展示；「是否公示」为否时不展示公示天数 -->
      <el-form-item v-if="showPublicity && form.result === agreeValue" label="是否公示" prop="isPublicity" class="batch-audit-publicity-item">
        <div class="batch-audit-publicity">
          <el-switch v-model="form.isPublicity" active-text="是" inactive-text="否" />
          <template v-if="form.isPublicity">
            <span class="batch-audit-publicity__label">公示天数：</span>
            <el-input-number v-model="form.publicityDays" :min="1" :max="365" class="batch-audit-publicity__days" />
          </template>
        </div>
      </el-form-item>

      <el-form-item :label="opinionLabel" prop="opinion" class="batch-audit-opinion-item">
        <el-input
          v-model="form.opinion"
          type="textarea"
          resize="none"
          :maxlength="maxLength"
          :placeholder="placeholder"
          :autosize="false"
          class="batch-audit-textarea"
        />
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain :disabled="loading" @click="handleCancel">取消</el-button>
        <el-button type="primary" :loading="loading" :disabled="!currentRows.length" @click="handleConfirm">确认</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script lang="ts" setup name="BatchAuditDialog">
import { computed, nextTick, reactive, ref, watch } from 'vue';
import type { FormInstance, FormRules } from 'element-plus';
import { ElMessage } from 'element-plus';
import type { BatchAuditColumn, BatchAuditRow, BatchAuditSubmitFn, BatchAuditSubmitPayload } from './types';

interface BatchAuditForm {
  result: string;
  opinion: string;
  isPublicity: boolean;
  publicityDays: number;
}

const props = withDefaults(
  defineProps<{
    modelValue?: boolean;
    title?: string;
    width?: string | number;
    /** 待审核记录（来自列表勾选） */
    rows?: BatchAuditRow[];
    /** 行唯一键 */
    rowKey?: string;
    /** 预览列配置 */
    columns?: BatchAuditColumn[];
    /** 是否支持单条移除 */
    removable?: boolean;
    /** 外部提交中状态 */
    loading?: boolean;
    resultLabel?: string;
    opinionLabel?: string;
    placeholder?: string;
    agreeValue?: string;
    rejectValue?: string;
    agreeLabel?: string;
    rejectLabel?: string;
    defaultResult?: string;
    maxLength?: number;
    /** 审核通过时是否展示「是否公示 / 公示天数」表单 */
    showPublicity?: boolean;
    /** 公示天数默认值 */
    defaultPublicityDays?: number;
    /** 可选：传入后由弹窗自行提交（页面侧无需再接管 confirm） */
    submitFn?: BatchAuditSubmitFn;
  }>(),
  {
    modelValue: false,
    title: '批量审核',
    width: '720px',
    rows: () => [],
    rowKey: 'id',
    columns: () => [],
    removable: true,
    loading: false,
    resultLabel: '审批结果',
    opinionLabel: '审批意见',
    placeholder: '请输入审批意见',
    agreeValue: 'agree',
    rejectValue: 'reject',
    agreeLabel: '同意',
    rejectLabel: '驳回',
    defaultResult: 'agree',
    maxLength: 500,
    showPublicity: false,
    defaultPublicityDays: 3
  }
);

const emit = defineEmits<{
  'update:modelValue': [value: boolean];
  /** 校验通过、点击确认（未传 submitFn 时由页面接管提交） */
  confirm: [payload: BatchAuditSubmitPayload];
  /** 传入 submitFn 且提交成功 */
  submitted: [payload: BatchAuditSubmitPayload];
  cancel: [];
  close: [];
}>();

const formRef = ref<FormInstance>();
const submitting = ref(false);
/** 弹窗内可移除的记录副本，避免直接修改页面选中行 */
const currentRows = ref<BatchAuditRow[]>([]);
const form = reactive<BatchAuditForm>({
  result: props.defaultResult,
  opinion: '',
  isPublicity: false,
  publicityDays: props.defaultPublicityDays
});

const dialogVisible = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value)
});

/** 外部 loading 与弹窗自提交 loading 合并 */
const loading = computed(() => props.loading || submitting.value);

const rules: FormRules<BatchAuditForm> = {
  result: [{ required: true, message: '请选择审批结果', trigger: 'change' }],
  opinion: [{ required: true, message: '请输入审批意见', trigger: 'blur' }]
};

const getColumnKey = (column: BatchAuditColumn) => column.prop || column.label;

/** 单元格文案：formatter 优先，空值统一展示「无」 */
const formatCell = (row: BatchAuditRow, column: BatchAuditColumn) => {
  const value = column.formatter ? column.formatter(row) : column.prop ? row?.[column.prop] : '';
  if (value === undefined || value === null || value === '') return '无';
  return String(value);
};

const reset = () => {
  form.result = props.defaultResult;
  form.opinion = '';
  form.isPublicity = false;
  form.publicityDays = props.defaultPublicityDays;
  nextTick(() => formRef.value?.clearValidate());
};

const open = () => {
  currentRows.value = [...(props.rows || [])];
  reset();
  dialogVisible.value = true;
};

const close = () => {
  dialogVisible.value = false;
};

const handleRemove = (row: BatchAuditRow) => {
  currentRows.value = currentRows.value.filter((item) => item !== row);
};

const handleClear = () => {
  currentRows.value = [];
};

const handleConfirm = async () => {
  const valid = await formRef.value?.validate().catch(() => false);
  if (!valid) return;
  if (!currentRows.value.length) {
    ElMessage.warning('请至少保留一条待审核数据');
    return;
  }

  const payload: BatchAuditSubmitPayload = {
    rows: [...currentRows.value],
    result: form.result,
    opinion: form.opinion
  };
  if (props.showPublicity && form.result === props.agreeValue) {
    payload.isPublicity = form.isPublicity;
    payload.publicityDays = form.publicityDays;
  }
  emit('confirm', payload);

  // 未注入提交函数时交由页面接管（接口就绪后可传入 submitFn 或页面自行处理 confirm）
  if (!props.submitFn) return;

  submitting.value = true;
  try {
    await props.submitFn(payload);
    emit('submitted', payload);
    close();
  } catch (error) {
    console.error('批量审核提交失败：', error);
  } finally {
    submitting.value = false;
  }
};

const handleCancel = () => {
  emit('cancel');
  close();
};

const handleClose = () => {
  reset();
  emit('close');
};

// 打开弹窗时同步最新勾选数据并重置表单
watch(
  () => props.modelValue,
  (visible) => {
    if (!visible) return;
    currentRows.value = [...(props.rows || [])];
    reset();
  }
);

watch(
  () => props.rows,
  (rows) => {
    if (!props.modelValue) return;
    currentRows.value = [...(rows || [])];
  }
);

defineExpose({
  open,
  close,
  reset
});
</script>

<style lang="scss" scoped>
:deep(.batch-audit-dialog) {
  max-width: 90vw;
  border-radius: 0;

  .el-dialog__header {
    position: relative;
    height: 38px;
    padding: 0;
    margin-right: 0;
    line-height: 38px;
    border-bottom: 0;
  }

  .el-dialog__title {
    display: block;
    color: #101010;
    font-size: 18px;
    font-weight: 600;
    line-height: 38px;
    text-align: center;
  }

  .el-dialog__headerbtn {
    top: 8px;
    right: -3px;
    width: 24px;
    height: 24px;

    .el-dialog__close {
      color: #101010;
      font-size: 28px;
      font-weight: 400;
    }
  }

  .el-dialog__body {
    padding: 6px 34px 0;
  }

  .el-dialog__footer {
    padding: 16px 34px 24px;
  }
}

.batch-audit-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 34px;
  padding: 0 12px;
  background: #f0f6ff;
  border-radius: 4px;
}

.batch-audit-summary__text {
  color: #333;
  font-size: 13px;
  line-height: 34px;

  em {
    padding: 0 2px;
    color: #177fff;
    font-style: normal;
    font-weight: 600;
  }
}

.batch-audit-table {
  width: 100%;
  margin-top: 12px;
  font-size: 13px;

  :deep(.el-table__header-wrapper th) {
    height: 40px;
    color: #111827;
    font-weight: 600;
    background: #fbfcfe;
    white-space: nowrap;
  }

  :deep(.el-table__row) {
    height: 40px;
  }
}

.batch-audit-table__empty {
  color: #888;
  font-size: 13px;
}

.batch-audit-form {
  margin-top: 16px;

  :deep(.el-form-item__label) {
    color: #101010;
    font-size: 14px;
    font-weight: 500;
  }
}

.batch-audit-result-item {
  margin-bottom: 18px;
}

.batch-audit-publicity-item {
  margin-bottom: 18px;
}

.batch-audit-publicity {
  display: flex;
  align-items: center;

  :deep(.el-switch__label) {
    color: #333;
    font-size: 14px;
  }

  .batch-audit-publicity__label {
    margin-left: 48px;
    color: #333;
    font-size: 14px;
  }

  .batch-audit-publicity__days {
    width: 128px;
  }
}

.batch-audit-opinion-item {
  margin-bottom: 0;
}

.batch-audit-radio-group {
  display: flex;
  gap: 24px;

  :deep(.el-radio) {
    height: 24px;
    margin-right: 0;
    color: #333;
  }

  :deep(.el-radio__label) {
    padding-left: 8px;
    font-size: 14px;
  }
}

.batch-audit-textarea {
  width: 100%;

  :deep(.el-textarea__inner) {
    height: 98px;
    min-height: 98px !important;
    padding: 8px 12px;
    color: #333;
    font-size: 14px;
    line-height: 22px;
    border-radius: 5px;
    box-shadow: 0 0 0 1px #bbbbbb inset;
  }

  :deep(.el-textarea__inner::placeholder) {
    color: #c0c4cc;
  }
}

.dialog-footer {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 16px;

  :deep(.el-button) {
    min-width: 88px;
    height: 36px;
    margin-left: 0;
  }
}
</style>
