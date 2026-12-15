<!--
  标题：      basicInfoStep.vue（个人）
  功能：      个人认证第 1 步包装
  说明：      复用 shared/basicInfoStep，固定 businessIdentity=personal。
                 关键依赖：shared/components/basicInfoStep.vue；expose validate 转发给父 index。
  开发信息：   Created by 郭旭东 2026-07-01；注释补充 2026-07-27
-->
<template>
  <SharedBasicInfoStep
    ref="stepRef"
    :model-value="modelValue"
    identity-value="personal"
    identity-label="个人"
    @update:model-value="(value) => emit('update:modelValue', value as IndividualBasicInfoForm)"
  />
</template>

<script setup lang="ts">
import SharedBasicInfoStep from '@/views/accountVerification/shared/components/basicInfoStep.vue';
import type { IndividualBasicInfoForm, VerificationStepExpose } from '@/api/accountVerification/individualFormTypes';

defineProps<{
  /** 父 index formData.basicInfo */
  modelValue: IndividualBasicInfoForm;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: IndividualBasicInfoForm];
}>();

const stepRef = ref<VerificationStepExpose>();

defineExpose<VerificationStepExpose>({
  /** 父组件 stepRef.validate() 统一入口 */
  validate: () => stepRef.value?.validate() ?? Promise.resolve(false)
});
</script>
