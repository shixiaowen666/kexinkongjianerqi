<!--
  标题：         ChangePasswordDialog.vue
  功能：         修改密码弹窗
  当前版本：     1.1
  创建信息：     Created by  姚磊 on 2026-07-25
  修改记录：     7-25 姚磊 接口联调

  修改人：       沈鑫  -  2026-11-20：弹窗取消按钮统一补充 type="primary" plain
 -->
<template>
  <el-dialog
    v-model="visible"
    width="560px"
    class="change-password-dialog"
    append-to-body
    destroy-on-close
    :close-on-click-modal="false"
    @closed="resetForm"
  >
    <template #header>
      <div class="dialog-title">
        <span class="dialog-title__bar" />
        <span>修改密码</span>
      </div>
    </template>

    <div class="verify-tabs">
      <button type="button" class="verify-tab" :class="{ active: activeTab === 'password' }" @click="handleTabClick('password')">密码验证</button>
      <button type="button" class="verify-tab is-disabled" disabled>手机验证</button>
    </div>

    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-width="88px"
      label-position="right"
      require-asterisk-position="left"
      class="pwd-form no-form-label-tooltip"
      @submit.prevent
    >
      <el-form-item label="原密码" prop="oldPassword" required>
        <el-input
          v-model="form.oldPassword"
          type="text"
          :class="{ 'is-pwd-masked': !showOldPwd }"
          class="pwd-input"
          placeholder="请输入原密码"
          autocomplete="current-password"
          @input="onOldPwdInput"
        >
          <template #suffix>
            <el-icon class="pwd-eye" @click="showOldPwd = !showOldPwd">
              <View v-if="showOldPwd" />
              <Hide v-else />
            </el-icon>
          </template>
        </el-input>
      </el-form-item>

      <el-form-item label="新密码" prop="newPassword" required class="new-pwd-item">
        <div class="pwd-field-wrap">
          <el-popover
            :visible="showPwdRules && !allPwdRulesPass"
            placement="bottom-start"
            :width="200"
            trigger="manual"
            popper-class="pwd-rules-popover"
            :show-arrow="false"
          >
            <template #default>
              <div class="pwd-rules-panel">
                <div v-for="item in pwdRuleChecks" :key="item.key" class="pwd-rule-item" :class="item.pass ? 'is-pass' : 'is-fail'">
                  <el-icon class="pwd-rule-icon">
                    <CircleCheckFilled v-if="item.pass" />
                    <CircleCloseFilled v-else />
                  </el-icon>
                  <span>{{ item.label }}</span>
                </div>
              </div>
            </template>
            <template #reference>
              <el-input
                v-model="form.newPassword"
                type="text"
                :class="{ 'is-pwd-masked': !showNewPwd }"
                class="pwd-input"
                placeholder="请输入新密码"
                autocomplete="new-password"
                @focus="onNewPwdFocus"
                @blur="onNewPwdBlur"
                @input="onNewPwdInput"
              >
                <template #suffix>
                  <el-icon class="pwd-eye" @click="showNewPwd = !showNewPwd">
                    <View v-if="showNewPwd" />
                    <Hide v-else />
                  </el-icon>
                </template>
              </el-input>
            </template>
          </el-popover>
        </div>
      </el-form-item>

      <el-form-item label="确认密码" prop="confirmPassword" required class="confirm-pwd-item">
        <el-input
          v-model="form.confirmPassword"
          type="text"
          :class="{ 'is-pwd-masked': !showConfirmPwd }"
          class="pwd-input"
          placeholder="请再次输入新密码"
          autocomplete="new-password"
          @input="onConfirmPwdInput"
        >
          <template #suffix>
            <el-icon class="pwd-eye" @click="showConfirmPwd = !showConfirmPwd">
              <View v-if="showConfirmPwd" />
              <Hide v-else />
            </el-icon>
          </template>
        </el-input>
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain class="btn-cancel" :disabled="submitting" @click="handleClose">取消</el-button>
        <el-button type="primary" class="btn-confirm" :loading="submitting" @click="handleConfirm">确认</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import type { FormInstance, FormRules } from 'element-plus';
import { ElMessage } from 'element-plus';
import { CircleCheckFilled, CircleCloseFilled, Hide, View } from '@element-plus/icons-vue';
import { updateCurrentUserPwd } from '@/api/userCenter/myIdentity';

const visible = ref(false);
const submitting = ref(false);
const formRef = ref<FormInstance>();
const showPwdRules = ref(false);
/** 仅展示密码验证；手机验证暂不实现 */
const activeTab = ref<'password' | 'phone'>('password');
const showOldPwd = ref(false);
const showNewPwd = ref(false);
const showConfirmPwd = ref(false);

const form = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
});

const pwdRuleChecks = computed(() => {
  const pwd = form.newPassword || '';
  return [
    { key: 'length', label: '包含8-32个字符', pass: pwd.length >= 8 && pwd.length <= 32 },
    { key: 'digit', label: '包含数字', pass: /\d/.test(pwd) },
    { key: 'upper', label: '包含大写字母', pass: /[A-Z]/.test(pwd) },
    { key: 'lower', label: '包含小写字母', pass: /[a-z]/.test(pwd) },
    { key: 'special', label: '包含字符', pass: /[^A-Za-z0-9]/.test(pwd) }
  ];
});

const allPwdRulesPass = computed(() => pwdRuleChecks.value.every((item) => item.pass));

const validateNewPassword = (_rule: unknown, value: string, callback: (error?: Error) => void) => {
  if (!value) {
    callback(new Error('请输入新密码'));
    return;
  }
  if (form.oldPassword && value === form.oldPassword) {
    callback(new Error('新密码不能与原密码相同'));
    return;
  }
  if (!allPwdRulesPass.value) {
    callback(new Error('密码不符合要求'));
    return;
  }
  callback();
};

const validateConfirmPassword = (_rule: unknown, value: string, callback: (error?: Error) => void) => {
  if (!value) {
    callback(new Error('请确认密码'));
    return;
  }
  if (value !== form.newPassword) {
    callback(new Error('两次输入的密码不一致'));
    return;
  }
  callback();
};

const rules: FormRules = {
  oldPassword: [{ required: true, message: '请输入原密码', trigger: 'blur' }],
  newPassword: [{ required: true, validator: validateNewPassword, trigger: ['blur', 'change'] }],
  confirmPassword: [{ required: true, validator: validateConfirmPassword, trigger: ['blur', 'change'] }]
};

const resetForm = () => {
  form.oldPassword = '';
  form.newPassword = '';
  form.confirmPassword = '';
  showPwdRules.value = false;
  showOldPwd.value = false;
  showNewPwd.value = false;
  showConfirmPwd.value = false;
  activeTab.value = 'password';
  formRef.value?.clearValidate();
};

const open = () => {
  resetForm();
  visible.value = true;
};

const handleClose = () => {
  visible.value = false;
};

const handleTabClick = (tab: 'password' | 'phone') => {
  if (tab === 'phone') return;
  activeTab.value = tab;
};

const onNewPwdFocus = () => {
  showPwdRules.value = true;
};

const onOldPwdInput = () => {
  if (form.newPassword) {
    formRef.value?.validateField('newPassword');
  }
};

const onNewPwdInput = () => {
  if (form.newPassword) {
    formRef.value?.validateField('newPassword');
  }
  if (form.confirmPassword) {
    formRef.value?.validateField('confirmPassword');
  }
};

const onConfirmPwdInput = () => {
  formRef.value?.validateField('confirmPassword');
};

const onNewPwdBlur = () => {
  window.setTimeout(() => {
    showPwdRules.value = false;
  }, 150);
};

const handleConfirm = async () => {
  if (!formRef.value) return;
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) {
    showPwdRules.value = !allPwdRulesPass.value;
    return;
  }

  submitting.value = true;
  try {
    await updateCurrentUserPwd({
      oldPassword: form.oldPassword,
      newPassword: form.newPassword,
      confirmPassword: form.confirmPassword
    });
    ElMessage.success('修改成功');
    visible.value = false;
  } catch {
    /* ignore */
  } finally {
    submitting.value = false;
  }
};

defineExpose({ open });
</script>

<style scoped lang="scss">
.dialog-title {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #303133;
  font-size: 16px;
  font-weight: 600;
  line-height: 24px;
}

.dialog-title__bar {
  width: 3px;
  height: 16px;
  background: #177fff;
  border-radius: 1px;
  flex-shrink: 0;
}

.verify-tabs {
  display: flex;
  width: 320px;
  height: 40px;
  margin: 4px auto 28px;
  padding: 3px;
  background: #e8f3ff;
  border-radius: 6px;
  box-sizing: border-box;
}

.verify-tab {
  flex: 1;
  height: 100%;
  padding: 0;
  border: none;
  border-radius: 4px;
  background: transparent;
  color: #606266;
  font-size: 14px;
  line-height: 1;
  cursor: pointer;
  transition:
    background-color 0.2s,
    color 0.2s;

  &.active {
    background: #fff;
    color: #177fff;
    font-weight: 500;
  }

  &.is-disabled {
    cursor: not-allowed;
    color: #909399;
  }
}

.pwd-form {
  padding: 0 32px 0 16px;

  :deep(.el-form-item) {
    margin-bottom: 20px;
  }

  :deep(.el-form-item__label) {
    color: #303133;
    font-size: 14px;
    font-weight: 400;
    padding-right: 12px;
  }

  :deep(.el-input__wrapper) {
    min-height: 36px;
    background-color: #f7f8fa;
    box-shadow: 0 0 0 1px #e4e7ed inset;
    border-radius: 4px;
  }

  :deep(.el-input__wrapper:hover) {
    box-shadow: 0 0 0 1px #c0c4cc inset;
  }

  :deep(.el-input__wrapper.is-focus) {
    background-color: #fff;
    box-shadow: 0 0 0 1px #177fff inset;
  }

  :deep(.el-form-item.is-error .el-input__wrapper) {
    box-shadow: 0 0 0 1px #f56c6c inset;
  }

  :deep(.new-pwd-item.is-error .el-form-item__error) {
    display: block;
    padding-top: 4px;
    color: #f56c6c;
    font-size: 12px;
  }
}

/* type=text + 掩码，可选中复制；看起来仍是密码点 */
.pwd-input.is-pwd-masked {
  :deep(input) {
    -webkit-text-security: disc;
    text-security: disc;
  }
}

.pwd-eye {
  cursor: pointer;
  color: #a8abb2;
  font-size: 16px;

  &:hover {
    color: #909399;
  }
}

.new-pwd-item,
.confirm-pwd-item {
  :deep(.el-form-item__content) {
    line-height: normal;
  }
}

.new-pwd-item {
  /* 提升当前表单项的层叠上下文，使下方密码规则面板能浮在“确认密码”输入框之上 */
  position: relative;
  z-index: 20;
}

.confirm-pwd-item {
  :deep(.el-form-item__error) {
    display: block;
    padding-top: 4px;
    color: #f56c6c;
    font-size: 12px;
  }
}

.pwd-field-wrap {
  position: relative;
  width: 100%;
}

.pwd-rules-panel {
  min-width: 180px;
}

.pwd-rule-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  line-height: 22px;
  white-space: nowrap;

  & + & {
    margin-top: 2px;
  }

  &.is-pass {
    color: #67c23a;

    .pwd-rule-icon {
      color: #67c23a;
    }
  }

  &.is-fail {
    color: #f56c6c;

    .pwd-rule-icon {
      color: #f56c6c;
    }
  }
}

.pwd-rule-icon {
  font-size: 14px;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

.btn-cancel {
  color: #177fff;
  border-color: #177fff;
  background: #fff;

  &:hover,
  &:focus {
    color: #409eff;
    border-color: #409eff;
    background: #ecf5ff;
  }
}

.btn-confirm {
  background: #177fff;
  border-color: #177fff;

  &:hover,
  &:focus {
    background: #409eff;
    border-color: #409eff;
  }
}
</style>

<style lang="scss">
.change-password-dialog.el-dialog {
  border-radius: 8px;
  overflow: hidden;
}

.change-password-dialog .el-dialog__header {
  padding: 20px 24px 12px;
  margin-right: 0;
}

.change-password-dialog .el-dialog__headerbtn {
  top: 20px;
  right: 20px;
  width: 24px;
  height: 24px;
}

.change-password-dialog .el-dialog__body {
  padding: 8px 24px 4px;
}

.change-password-dialog .el-dialog__footer {
  padding: 12px 24px 24px;
}

/* el-popover 挂载到 body，用全局样式覆盖默认 padding 并保留面板样式 */
.pwd-rules-popover {
  padding: 0 !important;
  min-width: 180px;

  .pwd-rules-panel {
    padding: 10px 12px;
    background: #fff;
    border-radius: 6px;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
  }
}
</style>
