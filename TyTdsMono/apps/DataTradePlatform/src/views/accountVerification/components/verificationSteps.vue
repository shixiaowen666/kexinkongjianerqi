<!--
  标题：      verificationSteps.vue
  功能：      认证向导步骤条（填写阶段）
  说明：      展示 INDIVIDUAL_VERIFICATION_STEP_ITEMS / ENTERPRISE_VERIFICATION_STEP_ITEMS 的标题与进度。
                 对应流程：个人/企业均为 3 步；active 为 0 基索引，与 VerificationWizardBase.currentStep-1 对齐。
                 关键依赖：父组件 verificationWizardBase 传入 steps、active。
  开发信息：   Created by 郭旭东 2026-07-01；注释补充 2026-07-27；2026-08-07 移除 skippedSteps 兼容
-->
<template>
  <div class="verification-steps">
    <div
      v-for="(step, index) in steps"
      :key="index"
      class="verification-steps__item"
      :class="{
        'is-active': index === active,
        'is-finished': index < active
      }"
    >
      <div v-if="index > 0" class="verification-steps__line" />
      <div class="verification-steps__node">
        <span class="verification-steps__index">{{ index + 1 }}</span>
      </div>
      <div class="verification-steps__title">{{ step.title }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { VerificationStepItem } from '@/api/accountVerification/sharedFormTypes';

export type { VerificationStepItem };

defineProps<{
  steps: readonly VerificationStepItem[];
  /** 当前是第几步，从 0 开始算 */
  active: number;
}>();
</script>

<style lang="scss" scoped>
$step-node-radius: 16px;
$step-line-node-gap: 74px;

.verification-steps {
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 32px 48px 24px;
}

.verification-steps__item {
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 120px;

  &.is-active {
    .verification-steps__node {
      background: #177fff;
      border-color: #177fff;
    }

    .verification-steps__index {
      color: #fff;
    }

    .verification-steps__title {
      color: #177fff;
      font-weight: 600;
    }
  }

  &.is-finished {
    .verification-steps__node {
      background: #177fff;
      border-color: #177fff;
    }

    .verification-steps__index {
      color: #fff;
    }

    .verification-steps__line {
      background: #177fff;
    }
  }
}

.verification-steps__line {
  position: absolute;
  top: 15px;
  right: calc(50% + #{$step-node-radius} + #{$step-line-node-gap});
  left: calc(-50% + #{$step-node-radius} + #{$step-line-node-gap});
  height: 2px;
  background: #dcdfe6;
  z-index: 0;
}

.verification-steps__node {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: 2px solid #dcdfe6;
  border-radius: 50%;
  background: #fff;
}

.verification-steps__index {
  color: #909399;
  font-size: 14px;
  font-weight: 600;
  line-height: 1;
}

.verification-steps__title {
  margin-top: 10px;
  color: #909399;
  font-size: 14px;
  line-height: 22px;
  text-align: center;
}
</style>
