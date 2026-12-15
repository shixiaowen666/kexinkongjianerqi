<!--
  标题：      verificationWizardBase.vue
  功能：      个人/企业认证向导布局底座
  说明：      包裹步骤条、当前步 slot 内容与固定底栏，个人/企业均为 3 步共用。
                 对应步骤：不对应具体业务步，由父 index 通过 slot 切换 BasicInfo / Foundation 等子步。
                 关键依赖：verificationSteps（步骤条）、VERIFICATION_PLACEHOLDER_PATH（取消退出）。
                 业务规则：第 1 步显示「取消」；中间步「上一步+下一步」；最后步「上一步+提交/认证」。
  开发信息：   Created by 郭旭东 2026-07-01；注释补充 2026-07-27；2026-08-07 企业改为 3 步并移除暂不认证
-->
<template>
  <div class="verification-wizard">
    <div class="verification-wizard__shell">
      <div class="verification-wizard__inner">
        <div class="verification-wizard__body">
          <div class="wizard-steps-panel">
            <div class="wizard-page-title">{{ pageTitle }}</div>
            <VerificationSteps :steps="steps" :active="currentStep - 1" />
          </div>

          <div class="wizard-content-panel">
            <div v-if="sectionTitle" class="wizard-section-title">{{ sectionTitle }}</div>
            <div class="wizard-content">
              <slot />
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="verification-wizard__footer">
      <el-button v-if="isFirstStep && showCancel" plain @click="handleExit">取消</el-button>
      <el-button v-if="!isFirstStep" plain @click="emit('prev')">上一步</el-button>
      <el-button v-if="!isLastStep" type="primary" :loading="nextLoading" @click="emit('next')">下一步</el-button>
      <el-button v-if="isLastStep" type="primary" :loading="submitting" @click="emit('submit')">{{ submitButtonText }}</el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ElMessageBox } from 'element-plus';
import VerificationSteps from '@/views/accountVerification/components/verificationSteps.vue';
import type { VerificationStepItem } from '@/api/accountVerification/sharedFormTypes';
import { VERIFICATION_PLACEHOLDER_PATH } from '@/store/modules/subjectIdentity';

const props = withDefaults(
  defineProps<{
    pageTitle?: string;
    steps: readonly VerificationStepItem[];
    currentStep: number;
    submitting?: boolean;
    /** 下一步按钮 loading（如信用代码远程校验） */
    nextLoading?: boolean;
    /** 离开认证流程时的提示文案 */
    exitConfirmMessage?: string;
    submitButtonText?: string;
    /** 步骤内容区标题，展示在步骤条卡片与内容卡片之间 */
    sectionTitle?: string;
    /** 是否显示第 1 步「取消」按钮（企业信息补充模式下隐藏，避免退出去走个人认证） */
    showCancel?: boolean;
  }>(),
  {
    pageTitle: '认证主体身份',
    submitting: false,
    nextLoading: false,
    exitConfirmMessage: '确定离开吗？',
    submitButtonText: '认证',
    sectionTitle: '',
    showCancel: true
  }
);

const emit = defineEmits<{
  /** 返回上一步（由父组件减 currentStep） */
  prev: [];
  /** 校验通过后进入下一步 */
  next: [];
  /** 最后一步提交认证申请 */
  submit: [];
}>();

const router = useRouter();

/** currentStep 从 1 开始，与 props.steps 长度比较判断首尾步 */
const isFirstStep = computed(() => props.currentStep === 1);
const isLastStep = computed(() => props.currentStep === props.steps.length);

/** 取消：确认后回个人/企业选择页（placeholder）；驳回重认证场景依赖 allowVerificationWizard 放行 */
const handleExit = async () => {
  try {
    await ElMessageBox.confirm(props.exitConfirmMessage, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    });
    await router.replace(VERIFICATION_PLACEHOLDER_PATH);
  } catch {
    // 点了“取消”
  }
};
</script>

<style lang="scss" scoped>
@use '@/assets/styles/accountVerification/layout.scss' as verificationLayout;

.verification-wizard {
  --verification-footer-height: 76px;
  min-height: calc(100vh - var(--header-height, 66px));
  padding-bottom: var(--verification-footer-height);
  background: verificationLayout.$verification-page-bg;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
}

.verification-wizard__shell {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: verificationLayout.$verification-page-padding-y verificationLayout.$verification-page-padding-x 16px;
  box-sizing: border-box;

  @media (max-width: verificationLayout.$verification-breakpoint) {
    padding: verificationLayout.$verification-page-padding-y verificationLayout.$verification-page-padding-x-mobile 16px;
  }
}

.verification-wizard__inner {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  @include verificationLayout.verification-content-inner;
}

.verification-wizard__body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.verification-wizard__footer {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 10;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 24px;
  width: 100%;
  height: var(--verification-footer-height);
  padding: 24px 24px 16px;
  background: #fff;
  box-shadow: 0 -4px 8px rgba(0, 0, 0, 0.08);
  box-sizing: border-box;

  :deep(.el-button) {
    width: auto;
    min-width: 76px;
    height: 36px;
    min-height: 36px;
    margin-left: 0;
    padding: 0 16px;
    border-radius: 4px;
    font-size: 16px;
    font-weight: 500;
    line-height: 1;
    box-shadow: none;
  }

  :deep(.el-button + .el-button) {
    margin-left: 0;
  }

  :deep(.el-button--primary:not(.is-plain)) {
    background-color: #177fff;
    border-color: #177fff;
    color: #fff;

    &:hover,
    &:focus {
      background-color: #4096ff;
      border-color: #4096ff;
      color: #fff;
    }
  }

  :deep(.el-button.is-plain) {
    background-color: #fff;
    border-color: #177fff;
    color: #177fff;

    &:hover,
    &:focus {
      background-color: #ecf5ff;
      border-color: #177fff;
      color: #177fff;
    }
  }
}

.wizard-steps-panel {
  flex-shrink: 0;
  padding: 16px 22px 0;
  @include verificationLayout.verification-panel;

  :deep(.verification-steps) {
    padding-top: 16px;
  }
}

.wizard-content-panel {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  margin-top: 16px;
  padding: verificationLayout.$verification-panel-padding;
  @include verificationLayout.verification-panel;
}

.wizard-page-title,
.wizard-section-title {
  position: relative;
  padding-left: 10px;
  color: #262626;
  font-size: 16px;
  font-weight: 600;
  line-height: 24px;

  &::before {
    position: absolute;
    top: 50%;
    left: 0;
    width: 3px;
    height: 14px;
    background: #177fff;
    border-radius: 1px;
    transform: translateY(-50%);
    content: '';
  }
}

.wizard-section-title {
  flex-shrink: 0;
  margin: 0 0 22px;
  color: #333;
  font-size: 16px;
  font-weight: 600;
  line-height: 22px;

  &::before {
    height: 18px;
  }
}

.wizard-content {
  flex: 1;
  box-sizing: border-box;
}
</style>
