<!--
  标题：      userVerificationStep.vue（个人）
  功能：      个人认证第 3 步 — 使用方身份（承诺函）
  说明：      薄包装 commitmentVerificationStep，固定「我是使用方」与 consumer 认证指南模版。
                 关键依赖：shared/commitmentVerificationStep.vue；提交时 userVerification 段写入 buildPersonAuthApplyPayload。
  开发信息：   Created by 郭旭东 2026-07-01；注释补充 2026-07-27
-->
<template>
  <CommitmentVerificationStep
    ref="stepRef"
    :model-value="modelValue"
    :identity-option="{ label: '我是使用方', value: 'user' }"
    commitment-suffix="使用方"
    guide-template="consumer"
    @update:model-value="(value) => emit('update:modelValue', value)"
  />
</template>

<script setup lang="ts">
import CommitmentVerificationStep from '@/views/accountVerification/shared/components/commitmentVerificationStep.vue';
import type { IndividualUserVerificationForm, VerificationStepExpose } from '@/api/accountVerification/individualFormTypes';

defineProps<{
  /** 父 index formData.userVerification */
  modelValue: IndividualUserVerificationForm;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: IndividualUserVerificationForm];
}>();

const stepRef = ref<VerificationStepExpose>();

defineExpose<VerificationStepExpose>({
  validate: () => stepRef.value?.validate() ?? Promise.resolve(false)
});
</script>
