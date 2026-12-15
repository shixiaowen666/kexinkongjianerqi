<!--
  标题：      individualEntityVerification/index.vue
  功能：      个人认证向导主控页
  说明：      串联 3 步表单、步骤切换与最终提交 POST /personAuthApply。
                 对应步骤：1 基本信息 → 2 个人身份基本信息 → 3 使用方承诺函；提交后进 approvalStatus。
                 关键依赖：VerificationWizardBase、三步子组件、verificationDraftStorage（草稿回填）、
                 verificationSubmit.buildPersonAuthApplyPayload / navigateToVerificationApprovalStatus。
                 业务规则：onMounted 应用草稿；成功提交清草稿、关向导放行并设 enrollType=PENDING。
                 驳回重认证「取消→选择页→再进向导」期间保持 allowVerificationWizard，不在卸载时关闭。
  开发信息：   Created by 郭旭东 2026-07-01；注释补充 2026-07-27
  修改记录：
    - 2026-10-20：第 2 步「下一步」新增身份证二要素核验（ensurePersonIdentityVerified），核验不通过不进入下一步
-->
<template>
  <VerificationWizardBase
    :steps="INDIVIDUAL_VERIFICATION_STEP_ITEMS"
    :current-step="currentStep"
    :section-title="currentSectionTitle"
    :submitting="submitting"
    :next-loading="verifying"
    exit-confirm-message="确定取消个人认证吗？"
    @prev="handlePrev"
    @next="handleNext"
    @submit="handleSubmit"
  >
    <BasicInfoStep v-if="currentStep === 1" ref="stepRef" v-model="formData.basicInfo" />
    <FoundationInfoStep v-else-if="currentStep === 2" ref="stepRef" v-model="formData.foundationInfo" />
    <UserVerificationStep v-else ref="stepRef" v-model="formData.userVerification" />
  </VerificationWizardBase>
</template>

<script setup lang="ts" name="IndividualEntityVerification">
import { to as tos } from 'await-to-js';
import { submitIndividualVerification } from '@/api/accountVerification';
import { ENROLL_TYPE } from '@/api/accountVerification/types';
import { useSubjectIdentityStore } from '@/store/modules/subjectIdentity';
import { applyIndividualVerificationDraft, clearVerificationDraft } from '@/utils/accountVerification/verificationDraftStorage';
import { buildPersonAuthApplyPayload, navigateToVerificationApprovalStatus } from '@/utils/accountVerification/verificationSubmit';
import { ensurePersonIdentityVerified } from '@/utils/accountVerification/identityVerify';
import VerificationWizardBase from '@/views/accountVerification/components/verificationWizardBase.vue';
import BasicInfoStep from './components/basicInfoStep.vue';
import FoundationInfoStep from './components/foundationInfoStep.vue';
import UserVerificationStep from './components/userVerificationStep.vue';
import {
  createIndividualVerificationForm,
  INDIVIDUAL_VERIFICATION_STEP_ITEMS,
  type IndividualVerificationForm,
  type VerificationStepExpose
} from '@/api/accountVerification/individualFormTypes';

const router = useRouter();
const subjectIdentityStore = useSubjectIdentityStore();

const currentStep = ref(1);
const submitting = ref(false);
/** 第 2 步身份核验中：下一步按钮 loading */
const verifying = ref(false);

/** 需做身份核验的步骤：第 2 步「个人身份基本信息」 */
const IDENTITY_VERIFY_STEP = 2;

const INDIVIDUAL_SECTION_TITLES = ['基本信息', '个人身份基本信息', '身份选择'] as const;
const currentSectionTitle = computed(() => INDIVIDUAL_SECTION_TITLES[currentStep.value - 1] || '');

/** 三步表单聚合；子步通过 v-model 各写 basicInfo / foundationInfo / userVerification */
const formData = reactive<IndividualVerificationForm>(createIndividualVerificationForm());
/** 当前渲染步的 expose.validate，随 v-if 切换而指向不同子组件 */
const stepRef = ref<VerificationStepExpose>();

onMounted(async () => {
  // 驳回重新认证或撤回后，从 session 草稿恢复表单，并按 ossId 补全承诺函预览信息
  await applyIndividualVerificationDraft(formData);
});

/** 校验当前这一步能不能继续 */
const validateCurrentStep = async () => {
  const valid = await stepRef.value?.validate();
  return Boolean(valid);
};

const handlePrev = () => {
  if (currentStep.value > 1) {
    currentStep.value -= 1;
  }
};

/** 基础信息步：身份证姓名与号码二要素核验 */
const verifyCurrentStepIdentity = async () => {
  const { realName, certNo, certType } = formData.foundationInfo;
  verifying.value = true;
  try {
    return await ensurePersonIdentityVerified({
      name: realName,
      idCard: certNo,
      certType
    });
  } finally {
    verifying.value = false;
  }
};

/** 校验（第 2 步附加身份核验）通过后进入下一步 */
const handleNext = async () => {
  const valid = await validateCurrentStep();
  if (!valid) {
    return;
  }

  if (currentStep.value === IDENTITY_VERIFY_STEP) {
    const verified = await verifyCurrentStepIdentity();
    if (!verified) {
      return;
    }
  }

  if (currentStep.value < INDIVIDUAL_VERIFICATION_STEP_ITEMS.length) {
    currentStep.value += 1;
  }
};

/** 最后一步：校验 → 组装 payload → 提交 → 跳转审批页 */
const handleSubmit = async () => {
  const valid = await validateCurrentStep();
  if (!valid) {
    return;
  }

  submitting.value = true;
  try {
    const payload = buildPersonAuthApplyPayload(toRaw(formData) as IndividualVerificationForm);
    const [err, res] = await tos(submitIndividualVerification(payload));
    if (err) {
      return;
    }
    subjectIdentityStore.enrollType = ENROLL_TYPE.PENDING;
    subjectIdentityStore.statusLoaded = true;
    subjectIdentityStore.disableVerificationWizardAccess();
    clearVerificationDraft();
    navigateToVerificationApprovalStatus(router);
  } finally {
    submitting.value = false;
  }
};
</script>
