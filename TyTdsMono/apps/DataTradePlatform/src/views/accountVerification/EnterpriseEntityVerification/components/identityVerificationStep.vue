<!--
  标题：      identityVerificationStep.vue（企业）
  功能：      企业认证第 3 步 — 身份认证（合并原使用方/提供方/服务商）
  说明：      上方身份卡片勾选；勾选后展示对应材料区。尺寸按蓝湖 1920 稿（960@2x×2）落地。
  开发信息：   Created by 郭旭东 2026-08-07
  修改记录：   2026-10-21 移除 hideMaterials（补充模式第 3 步与正常模式一致展示并校验材料）
-->
<template>
  <div class="identity-verification-step">
    <div class="identity-select">
      <div
        v-for="option in identityOptions"
        :key="option.value"
        class="identity-select__card"
        :class="{ 'is-checked': isSelected(option.value) }"
        @click="handleToggleIdentity(option.value)"
      >
        <span class="identity-select__label">{{ option.label }}</span>
        <el-checkbox
          class="identity-select__checkbox"
          :model-value="isSelected(option.value)"
          @click.stop
          @update:model-value="() => handleToggleIdentity(option.value)"
        />
      </div>
    </div>

    <div v-if="isSelected('user')" class="identity-block">
      <CommitmentVerificationStep
        ref="userStepRef"
        layout-mode="grid"
        :model-value="modelValue.userVerification"
        :identity-option="{ label: '我是使用方', value: 'user' }"
        commitment-suffix="使用方"
        guide-template="consumer"
        :show-registered-identity="false"
        material-title="使用方认证材料"
        @update:model-value="(value) => updateUserVerification(value)"
      />
    </div>

    <div v-if="isSelected('provider')" class="identity-block">
      <CommitmentVerificationStep
        ref="providerStepRef"
        layout-mode="grid"
        :model-value="modelValue.providerVerification"
        :identity-option="{ label: '我是提供方', value: 'provider' }"
        commitment-suffix="提供方"
        guide-template="provider"
        :show-registered-identity="false"
        material-title="提供方认证材料"
        @update:model-value="(value) => updateProviderVerification(value)"
      />
    </div>

    <div v-if="isSelected('service_provider')" class="identity-block">
      <ServiceProviderVerificationStep
        ref="serviceStepRef"
        layout-mode="grid"
        :model-value="modelValue.serviceProviderVerification"
        :show-registered-identity="false"
        material-title="服务商认证材料"
        @update:model-value="(value) => updateServiceVerification(value)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus';
import CommitmentVerificationStep from '@/views/accountVerification/shared/components/commitmentVerificationStep.vue';
import ServiceProviderVerificationStep from './serviceProviderVerificationStep.vue';
import { createEnterpriseVerificationForm } from '@/api/accountVerification/enterpriseFormTypes';
import type {
  EnterpriseIdentityType,
  EnterpriseProviderVerificationForm,
  EnterpriseServiceProviderVerificationForm,
  EnterpriseUserVerificationForm,
  EnterpriseVerificationForm,
  VerificationStepExpose
} from '@/api/accountVerification/enterpriseFormTypes';

const props = defineProps<{
  modelValue: EnterpriseVerificationForm;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: EnterpriseVerificationForm];
}>();

const identityOptions: Array<{ label: string; value: EnterpriseIdentityType }> = [
  { label: '我是使用方', value: 'user' },
  { label: '我是提供方', value: 'provider' },
  { label: '我是数据服务商', value: 'service_provider' }
];

const userStepRef = ref<VerificationStepExpose>();
const providerStepRef = ref<VerificationStepExpose>();
const serviceStepRef = ref<VerificationStepExpose>();

const isSelected = (identity: EnterpriseIdentityType) => props.modelValue.selectedIdentities.includes(identity);

const emitPatch = (patch: Partial<EnterpriseVerificationForm>) => {
  emit('update:modelValue', { ...props.modelValue, ...patch });
};

const updateUserVerification = (value: EnterpriseUserVerificationForm) => {
  emitPatch({ userVerification: value });
};

const updateProviderVerification = (value: EnterpriseProviderVerificationForm) => {
  emitPatch({ providerVerification: value });
};

const updateServiceVerification = (value: EnterpriseServiceProviderVerificationForm) => {
  emitPatch({ serviceProviderVerification: value });
};

/** 勾选/取消身份；取消时清空对应材料，避免误提交 */
const handleToggleIdentity = (identity: EnterpriseIdentityType) => {
  const selected = [...props.modelValue.selectedIdentities];
  const index = selected.indexOf(identity);
  const empty = createEnterpriseVerificationForm();

  if (index >= 0) {
    selected.splice(index, 1);
    if (identity === 'user') {
      emitPatch({ selectedIdentities: selected, userVerification: { ...empty.userVerification } });
      return;
    }
    if (identity === 'provider') {
      emitPatch({ selectedIdentities: selected, providerVerification: { ...empty.providerVerification } });
      return;
    }
    emitPatch({
      selectedIdentities: selected,
      serviceProviderVerification: { ...empty.serviceProviderVerification }
    });
    return;
  }

  selected.push(identity);
  emitPatch({ selectedIdentities: selected });
};

/** 至少勾选一种身份，并对已勾选区块做必填校验 */
const validate = async () => {
  if (!props.modelValue.selectedIdentities.length) {
    ElMessage.warning('请至少选择一种身份');
    return false;
  }

  await nextTick();

  if (isSelected('user')) {
    if (!(await userStepRef.value?.validate())) return false;
  }
  if (isSelected('provider')) {
    if (!(await providerStepRef.value?.validate())) return false;
  }
  if (isSelected('service_provider')) {
    if (!(await serviceStepRef.value?.validate())) return false;
  }
  return true;
};

defineExpose<VerificationStepExpose>({
  validate
});
</script>

<style lang="scss" scoped>
/* 蓝湖「企业认证3」1920 稿 */
.identity-verification-step {
  display: flex;
  flex-direction: column;
  gap: 30px;
  width: 100%;
}

.identity-select {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  width: 100%;
}

.identity-select__card {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  width: 225px;
  height: 84px;
  padding: 0 32px;
  background: #fff;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  cursor: pointer;
  transition: border-color 0.2s, background-color 0.2s;

  &:hover {
    border-color: #177fff;
  }

  /* 蓝湖选中态：浅蓝底 + 蓝边 */
  &.is-checked {
    border-color: #177fff;
    background: #ebf3ff;
  }
}

.identity-select__label {
  color: #404040;
  font-size: 16px;
  font-weight: 400;
  line-height: 24px;
  user-select: none;
}

.identity-select__checkbox {
  position: absolute;
  top: 12px;
  right: 12px;
  height: auto;
  margin-right: 0;

  :deep(.el-checkbox__inner) {
    width: 16px;
    height: 16px;
  }

  :deep(.el-checkbox__label) {
    display: none;
  }
}

.identity-block {
  width: 100%;
}
</style>
