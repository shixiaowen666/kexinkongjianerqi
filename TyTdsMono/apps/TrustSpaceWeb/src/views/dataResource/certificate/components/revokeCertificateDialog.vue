<!--
  标题：      revokeCertificateDialog.vue
  功能：      注销证书弹窗
  说明：      对接 POST /basic-support/resource-certificate/cancel
  当前版本：   1.1
  开发信息：   Created by 纪计伟 2026-06-09
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-06-24
  修改内容：      弹窗底部按钮顺序调整
  修改人：        郭旭东
  修改时间：      2026-07-20
  修改内容：      联调注销接口，字段对齐 DataResourceCertificateCancelBo（cancelReason）；迁入 components 并小写命名
-->
<template>
  <!-- 注销证书弹窗 -->
  <el-dialog
    v-model="dialogVisible"
    title="注销证书"
    width="680px"
    append-to-body
    destroy-on-close
    :close-on-click-modal="false"
    @closed="handleClosed"
  >
    <!-- 提示与表单 -->
    <div class="revoke-content">
      <div class="warning-text">注销后证书将立即失效</div>

      <el-form ref="revokeFormRef" :model="revokeForm" :rules="revokeRules" label-position="top">
        <el-form-item label="注销原因" prop="cancelReason" required>
          <el-input v-model="revokeForm.cancelReason" type="textarea" :rows="3" placeholder="请输入注销原因" maxlength="200" show-word-limit />
        </el-form-item>
      </el-form>
    </div>

    <!-- 操作按钮 -->
    <template #footer>
      <div class="dialog-footer">
        <el-button plain :disabled="submitLoading" @click="handleCancel" type="primary">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="handleConfirm">确定</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script lang="ts" setup name="RevokeCertificateDialog">
import type { FormInstance, FormRules } from 'element-plus';
import { ElMessage } from 'element-plus';
import { cancelResourceCertificate } from '@/api/dataResource/certificate';

// ========== Props / Emits ==========
const props = withDefaults(
  defineProps<{
    modelValue?: boolean;
    certificateId?: string;
  }>(),
  {
    modelValue: false,
    certificateId: undefined
  }
);

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void;
  (e: 'success'): void;
  (e: 'close'): void;
}>();

// ========== 弹窗显隐 ==========
const dialogVisible = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value)
});

// ========== 表单与校验 ==========
const revokeFormRef = ref<FormInstance>();
const submitLoading = ref(false);
const revokeForm = reactive({
  cancelReason: ''
});

const revokeRules: FormRules = {
  cancelReason: [
    { required: true, message: '请输入注销原因', trigger: 'blur' },
    { min: 2, max: 200, message: '原因长度在2到200个字符之间', trigger: 'blur' }
  ]
};

// ========== 重置表单 ==========
const reset = () => {
  revokeForm.cancelReason = '';
  nextTick(() => revokeFormRef.value?.clearValidate());
};

// ========== 取消 / 关闭 ==========
const handleCancel = () => {
  dialogVisible.value = false;
};

const handleClosed = () => {
  reset();
  emit('close');
};

// ========== 注销提交 ==========
const handleConfirm = async () => {
  if (!props.certificateId) {
    ElMessage.warning('证书信息不存在');
    return;
  }

  const valid = await revokeFormRef.value?.validate().catch(() => false);
  if (!valid) return;

  submitLoading.value = true;
  try {
    await cancelResourceCertificate({
      certificateId: String(props.certificateId),
      cancelReason: revokeForm.cancelReason
    });
    ElMessage.success('证书已成功注销');
    dialogVisible.value = false;
    emit('success');
  } catch (err) {
    console.error('注销证书失败：', err);
  } finally {
    submitLoading.value = false;
  }
};
</script>

<style lang="scss" scoped>
.revoke-content {
  padding: 0 8px;

  .warning-text {
    color: #f56c6c;
    font-size: 14px;
    margin-bottom: 20px;
    padding: 8px 12px;
    background-color: #fef0f0;
    border-radius: 4px;
    border-left: 3px solid #f56c6c;
  }
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0;
}
</style>
