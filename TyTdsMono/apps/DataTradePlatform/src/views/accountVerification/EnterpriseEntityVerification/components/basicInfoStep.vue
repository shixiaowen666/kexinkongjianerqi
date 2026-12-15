<!--
  标题：      basicInfoStep.vue（企业）
  功能：      企业认证第 1 步包装
  说明：      复用 shared/basicInfoStep，固定 businessIdentity=legal_person、展示「法人」。
  开发信息：   Created by 郭旭东 2026-07-01；注释补充 2026-07-27
-->
<template>
  <SharedBasicInfoStep
    ref="stepRef"
    :model-value="modelValue"
    identity-value="legal_person"
    identity-label="法人"
    @update:model-value="(value) => emit('update:modelValue', value as EnterpriseBasicInfoForm)"
  />
</template>

<script setup lang="ts">
import SharedBasicInfoStep from '@/views/accountVerification/shared/components/basicInfoStep.vue';
import type { EnterpriseBasicInfoForm, VerificationStepExpose } from '@/api/accountVerification/enterpriseFormTypes';

defineProps<{
  /** 父 index formData.basicInfo */
  modelValue: EnterpriseBasicInfoForm;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: EnterpriseBasicInfoForm];
}>();

const stepRef = ref<VerificationStepExpose>();

defineExpose<VerificationStepExpose>({
  validate: () => stepRef.value?.validate() ?? Promise.resolve(false)
});
</script>
