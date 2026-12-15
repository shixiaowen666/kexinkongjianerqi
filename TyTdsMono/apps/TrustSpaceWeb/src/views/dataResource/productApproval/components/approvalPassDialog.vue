<!--
  标题：      ApprovalPassDialog.vue
  功能：      数据产品首次登记审核通过弹窗
  说明：      是否公示默认否(0)，选择是(1)时展示公示天数并必填（数字输入）；含审核意见（非必填）
  当前版本：   1.2
  开发信息：   Created by 郭旭东 2026-06-24
  修改记录：
    修改人：        郭旭东
    修改时间：      2026-09-10
    修改内容：      页面字体统一为 14px
    修改人：        郭旭东
    修改时间：      2026-09-14
    修改内容：      公示弹框增加审核意见填写
    修改人：        郭旭东
    修改时间：      2026-09-14
    修改内容：      审核意见标签与文本框顶部对齐
-->
<template>
  <!-- 审核通过弹窗 -->
  <el-dialog
    v-model="dialogVisible"
    title="审核通过"
    width="470px"
    append-to-body
    destroy-on-close
    :close-on-click-modal="false"
    class="product-approval-pass-dialog"
    @closed="handleClosed"
  >
    <!-- 公示表单 -->
    <el-form ref="formRef" :model="form" :rules="rules" label-width="100px" class="pass-form no-form-label-tooltip" :validate-on-rule-change="false">
      <el-form-item label="是否公示" prop="allowPublicity">
        <el-switch v-model="form.allowPublicity" :active-value="1" :inactive-value="0" @change="handlePublicityChange" />
      </el-form-item>
      <el-form-item v-if="form.allowPublicity === 1" label="公示天数" prop="publicityDays" required>
        <el-input-number
          v-model="form.publicityDays"
          :max="365"
          :precision="0"
          :value-on-clear="null"
          controls-position="right"
          placeholder="请输入公示天数"
          class="publicity-days-input"
          @change="validatePublicityDays"
          @blur="validatePublicityDays"
        />
      </el-form-item>
      <el-form-item label="审核意见" prop="message" class="approve-opinion-item">
        <el-input v-model="form.message" type="textarea" :rows="4" maxlength="200" show-word-limit placeholder="请输入审核意见" />
      </el-form-item>
    </el-form>

    <template #footer>
      <!-- 底部按钮 -->
      <div class="dialog-footer-center">
        <el-button type="primary" plain :disabled="loading" @click="handleCancel">取消</el-button>
        <el-button type="primary" :loading="loading" @click="handleConfirm">确定</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus';

export interface ApprovalPassForm {
  /** 是否公示：1 是，0 否 */
  allowPublicity: 0 | 1;
  /** 公示天数；allowPublicity=1 时必传 */
  publicityDays?: number | null;
  /** 审批意见（非必填） */
  message?: string;
}

// ========== Props / Emits ==========
const props = withDefaults(
  defineProps<{
    modelValue?: boolean;
    loading?: boolean;
  }>(),
  {
    modelValue: false,
    loading: false
  }
);

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void;
  (e: 'confirm', value: ApprovalPassForm): void;
  (e: 'cancel'): void;
  (e: 'close'): void;
}>();

// ========== 表单与校验 ==========
const formRef = ref<FormInstance>();
const form = reactive<ApprovalPassForm>({
  allowPublicity: 0,
  publicityDays: null,
  message: ''
});

const dialogVisible = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value)
});

const rules: FormRules<ApprovalPassForm> = {
  publicityDays: [
    {
      validator: (_rule, value, callback) => {
        if (form.allowPublicity !== 1) {
          callback();
          return;
        }
        if (value == null || value === '') {
          callback(new Error('请输入公示天数'));
          return;
        }
        const days = Number(value);
        if (!Number.isFinite(days) || days <= 0) {
          callback(new Error('公示天数必须大于0'));
          return;
        }
        callback();
      },
      trigger: ['change', 'blur']
    }
  ]
};

/** el-input-number 需主动触发字段校验，否则表单规则不易命中 */
const validatePublicityDays = () => {
  nextTick(() => formRef.value?.validateField('publicityDays'));
};

// ========== 打开 / 关闭 / 提交 ==========
const reset = () => {
  form.allowPublicity = 0;
  form.publicityDays = null;
  form.message = '';
  nextTick(() => formRef.value?.clearValidate());
};

const handlePublicityChange = (value: string | number | boolean) => {
  if (Number(value) !== 1) {
    form.publicityDays = null;
  }
  nextTick(() => formRef.value?.clearValidate('publicityDays'));
};

const open = () => {
  reset();
  dialogVisible.value = true;
};

const close = () => {
  dialogVisible.value = false;
};

const handleConfirm = async () => {
  const valid = await formRef.value?.validate().catch(() => false);
  if (!valid) return;
  const payload: ApprovalPassForm = {
    allowPublicity: form.allowPublicity
  };
  if (form.allowPublicity === 1 && form.publicityDays != null) {
    payload.publicityDays = form.publicityDays;
  }
  const message = form.message?.trim();
  if (message) {
    payload.message = message;
  }
  emit('confirm', payload);
};

const handleCancel = () => {
  emit('cancel');
  close();
};

const handleClosed = () => {
  reset();
  emit('close');
};

// ========== 对外暴露 ==========
defineExpose({
  open,
  close,
  reset
});
</script>

<style lang="scss" scoped>
.pass-form {
  :deep(.el-form-item) {
    align-items: center;
    margin-bottom: 24px;
  }

  :deep(.el-form-item__label) {
    color: #3d3d3d;
    font-size: 14px;
    font-weight: 600;
    line-height: 32px;
  }

  /** 审核意见：标签与多行输入顶部对齐 */
  :deep(.approve-opinion-item) {
    align-items: flex-start;
  }

  :deep(.approve-opinion-item .el-form-item__label) {
    height: auto;
    line-height: 32px;
    padding-top: 0;
  }
}

.publicity-days-input {
  width: 100%;
}
</style>
