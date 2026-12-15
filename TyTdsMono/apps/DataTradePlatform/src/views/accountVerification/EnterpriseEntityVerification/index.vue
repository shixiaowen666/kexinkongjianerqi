<!--
  标题：      EnterpriseEntityVerification/index.vue
  功能：      企业认证向导主控页
  说明：      串联 3 步表单：1 基本信息 → 2 法人/组织基础信息 → 3 身份认证（勾选使用方/提供方/服务商）。
                关键依赖：VerificationWizardBase、三步子组件、verificationDraftStorage、
                identityVerificationCheck、verificationSubmit.buildCompanyAuthApplyPayload / buildCompanyAuthSupplyInfoPayload。
  开发信息：   Created by 郭旭东 2026-07-01；2026-08-07 合并身份认证步并移除暂不认证
  当前版本：   1.3
  创建人：     郭旭东
  创建信息：   Created on 2026-07-01
  修改记录：
  修改人：     沈鑫
    - 2026-09-04：第 2 步「下一步」增加统一社会信用代码是否可添加远程校验
    - 2026-09-10：信用代码远程校验改由基础信息步失焦触发（与个人证件号一致）
    - 2026-10-20：基础信息步「下一步」新增企业四要素核验（ensureCompanyIdentityVerified），核验不通过不进入下一步
    - 2026-10-21：新增企业信息补充模式（needSupply，query supplyMode=1）增量分支：
                隐藏取消按钮、第 2 步回显 companyApply；除提交接口换 POST /companyAuthApply/supplyAuthInfo
                （入参=注册入参+applyId）外，第 3 步材料展示、提交后处理与跳转均与正常模式一致
    - 2026-10-27：补充模式第 3 步根据 platformIdentities 回显已选身份（映射见 mapPlatformIdentitiesToSelectedIdentities）
    - 2026-11-23：补充模式第 2 步基础信息填充页下方展示企业迁移历史附件（GET /companyMigration/authFiles/{identityId}，仅预览不上传）
    - 2026-12-03：补充模式（needSupply）进入页面时弹「温馨提示」：新旧平台数据迁移，需完善缺失信息完成迁移
-->
<template>
  <VerificationWizardBase
    :steps="ENTERPRISE_VERIFICATION_STEP_ITEMS"
    :current-step="currentStep"
    :section-title="currentSectionTitle"
    :submitting="submitting"
    :next-loading="verifying"
    submit-button-text="提交"
    exit-confirm-message="确定取消企业认证吗？"
    :show-cancel="!isSupplyMode"
    @prev="handlePrev"
    @next="handleNext"
    @submit="handleSubmit"
  >
    <BasicInfoStep v-if="currentStep === 1" ref="stepRef" v-model="formData.basicInfo" />
    <!-- 补充模式：基础信息填充页下方展示企业迁移历史附件（仅预览，正常模式为空数组不渲染） -->
    <FoundationInfoStep
      v-else-if="currentStep === 2"
      ref="stepRef"
      v-model="formData.foundationInfo"
      :skip-credit-code-exist-check="isSupplyMode"
      :supply-auth-files="supplyAuthFiles"
    />
    <IdentityVerificationStep v-else ref="stepRef" :model-value="formData" @update:model-value="handleIdentityStepUpdate" />
  </VerificationWizardBase>
</template>

<script setup lang="ts" name="EnterpriseEntityVerification">
import { to as tos } from 'await-to-js';
import { ElMessage, ElMessageBox } from 'element-plus';
import { useI18n } from 'vue-i18n';
import { submitEnterpriseSupplyAuthInfo, submitEnterpriseVerification } from '@/api/accountVerification';
import { getCompanyMigrationAuthFiles, getCurrentUserIdentity } from '@/api/userCenter/myIdentity';
import type { CompanyMigrationAuthFileVO } from '@/api/userCenter/myIdentity/types';
import { ENROLL_TYPE } from '@/api/accountVerification/types';
import {
  buildCompanyAuthApplyPayload,
  buildCompanyAuthSupplyInfoPayload,
  navigateToVerificationApprovalStatus
} from '@/utils/accountVerification/verificationSubmit';
import { applyEnterpriseVerificationDraft, clearVerificationDraft } from '@/utils/accountVerification/verificationDraftStorage';
import { mapCompanyApplyToFoundationInfo, mapPlatformIdentitiesToSelectedIdentities } from '@/utils/accountVerification/companySupplyEcho';
import { isCompanySupplyMode } from '@/utils/companySupply';
import { useSubjectIdentityStore } from '@/store/modules/subjectIdentity';
import VerificationWizardBase from '@/views/accountVerification/components/verificationWizardBase.vue';
import BasicInfoStep from './components/basicInfoStep.vue';
import FoundationInfoStep from './components/foundationInfoStep.vue';
import IdentityVerificationStep from './components/identityVerificationStep.vue';
import {
  createEnterpriseVerificationForm,
  ENTERPRISE_VERIFICATION_STEP_ITEMS,
  type EnterpriseVerificationForm,
  type VerificationStepExpose
} from '@/api/accountVerification/enterpriseFormTypes';
import { ensureAtLeastOneIdentityVerification } from '@/utils/accountVerification/identityVerificationCheck';
import { ensureCompanyIdentityVerified } from '@/utils/accountVerification/identityVerify';

const router = useRouter();
const route = useRoute();
const subjectIdentityStore = useSubjectIdentityStore();
const { t } = useI18n();

/**
 * 企业信息补充模式（登录后 needSupply 强制补充，route query supplyMode=1 标记）
 * 补充模式增量分支：隐藏取消按钮、第 2 步回显 companyApply 并在表单下方展示企业迁移历史附件（仅预览）；
 * 第 3 步材料展示、提交后处理与跳转均与正常模式一致，仅提交接口换 supplyAuthInfo
 */
const isSupplyMode = computed(() => isCompanySupplyMode(route));
/** 补充模式待更新的申请主表 apply_id（query 优先，companyApply.applyId 兜底） */
const supplyApplyId = ref<string | number | undefined>();
/** 补充模式企业迁移历史附件（GET /companyMigration/authFiles/{identityId}）：第 2 步下方仅展示预览 */
const supplyAuthFiles = ref<CompanyMigrationAuthFileVO[]>([]);

const currentStep = ref(1);
const submitting = ref(false);
/** 基础信息步身份核验中：下一步按钮 loading */
const verifying = ref(false);

/** 需做身份核验的步骤：第 2 步「法人或者组织基础信息」 */
const IDENTITY_VERIFY_STEP = 2;

const ENTERPRISE_SECTION_TITLES = ['基本信息', '法人或者组织基础信息', '身份选择'] as const;
const currentSectionTitle = computed(() => ENTERPRISE_SECTION_TITLES[currentStep.value - 1] || '');

const formData = reactive<EnterpriseVerificationForm>(createEnterpriseVerificationForm());
const stepRef = ref<VerificationStepExpose>();

onMounted(async () => {
  await applyEnterpriseVerificationDraft(formData);
  console.log('isSupplyMode', isSupplyMode.value);
  if (isSupplyMode.value) {
    await applyCompanySupplyEcho();
    // 补充模式（needSupply 为 true）：进入认证页即弹窗提示新旧平台数据迁移，需完善缺失信息完成迁移
    ElMessageBox.alert(t('login.companySupply.content'), t('login.companySupply.title'), {
      customClass: 'el-message-box--supply',
      confirmButtonText: t('login.companySupply.confirm'),
      showClose: false,
      closeOnClickModal: false,
      closeOnPressEscape: false
    }).catch(() => undefined);
  }
});

/**
 * 补充模式：回显已存在的企业基础信息与第 3 步已选身份
 * GET /user/identity → companyApply 映射覆盖 foundationInfo（补充场景无认证草稿，优先级更高）
 *                    → platformIdentities 映射勾选身份（consumer→user、service→service_provider 等）
 *                    → companyApply.identityId 拉取企业迁移历史附件（第 2 步下方展示，仅预览）
 * 接口异常不阻断手动填写（由请求拦截器统一提示）
 */
const applyCompanySupplyEcho = async () => {
  try {
    const res = await getCurrentUserIdentity();
    const identity = ((res as any)?.data ?? res) as Record<string, any>;
    const companyApply = (identity?.companyApply || {}) as Record<string, unknown>;
    const echo = await mapCompanyApplyToFoundationInfo(companyApply);
    Object.assign(formData.foundationInfo, echo.foundationInfo);
    // 历史附件依赖 identityId，缺失时跳过（不阻断表单填写）
    const identityId = (companyApply.identityId || identity?.identityId) as string | number | undefined;
    if (identityId) {
      await fetchSupplyAuthFiles(identityId);
    }
    // 无映射结果时保留原勾选，避免把草稿/用户已选的身份清空
    const selectedIdentities = mapPlatformIdentitiesToSelectedIdentities(identity?.platformIdentities);
    if (selectedIdentities.length) {
      formData.selectedIdentities = selectedIdentities;
    }
    const queryApplyId = route.query.applyId;
    supplyApplyId.value = queryApplyId ? String(queryApplyId) : echo.applyId;
  } catch {
    // 回显失败仅提示，仍可手动填写；applyId 缺失时提交前会兜底校验
  }
};

/**
 * 拉取企业迁移历史认证附件
 * GET /companyMigration/authFiles/{identityId}，仅用于第 2 步基础信息填充页下方展示与预览
 * 失败静默处理：附件仅作参考展示，异常不影响表单填写与提交
 */
const fetchSupplyAuthFiles = async (identityId: string | number) => {
  try {
    const res = await getCompanyMigrationAuthFiles(identityId);
    const list = (res as any)?.data;
    supplyAuthFiles.value = Array.isArray(list) ? (list as CompanyMigrationAuthFileVO[]) : [];
  } catch {
    supplyAuthFiles.value = [];
  }
};

/** 补充模式 applyId：route query 优先，其次回显的 companyApply.applyId */
const resolveSupplyApplyId = (): string | number | undefined => {
  const queryApplyId = route.query.applyId;
  if (queryApplyId) {
    return String(queryApplyId);
  }
  return supplyApplyId.value;
};

/**
 * 身份认证步回写
 * formData 为 reactive，不能用 v-model 整表替换；仅写回身份相关字段
 */
const handleIdentityStepUpdate = (value: EnterpriseVerificationForm) => {
  formData.selectedIdentities = [...value.selectedIdentities];
  Object.assign(formData.userVerification, value.userVerification);
  Object.assign(formData.providerVerification, value.providerVerification);
  Object.assign(formData.serviceProviderVerification, value.serviceProviderVerification);
};

/** 校验当前步骤表单 */
const validateCurrentStep = async () => {
  const valid = await stepRef.value?.validate();
  return Boolean(valid);
};

/** 返回上一步 */
const handlePrev = () => {
  if (currentStep.value > 1) {
    currentStep.value -= 1;
  }
};

/** 基础信息步：企业名称、信用代码、法人姓名、法人身份证号四要素核验 */
const verifyCurrentStepIdentity = async () => {
  const { orgName, creditCode, legalPersonName, legalPersonIdNo } = formData.foundationInfo;
  verifying.value = true;
  try {
    return await ensureCompanyIdentityVerified({
      orgName,
      creditCode,
      legalRepName: legalPersonName,
      legalRepCertNo: legalPersonIdNo
    });
  } finally {
    verifying.value = false;
  }
};

/**
 * 校验（第 2 步附加身份核验）通过后进入下一步
 */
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

  if (currentStep.value < ENTERPRISE_VERIFICATION_STEP_ITEMS.length) {
    currentStep.value += 1;
  }
};

/**
 * 提交企业认证
 * 正常模式：POST /companyAuthApply；补充模式：POST /companyAuthApply/supplyAuthInfo（入参=注册入参+applyId）
 * 提交成功后的处理与跳转两种模式一致（置 PENDING → 禁向导 → 清草稿 → 跳审批状态页）
 */
const handleSubmit = async () => {
  const valid = await validateCurrentStep();
  if (!valid) {
    return;
  }

  const hasIdentityVerification = await ensureAtLeastOneIdentityVerification(formData);
  if (!hasIdentityVerification) {
    return;
  }

  submitting.value = true;
  try {
    const form = toRaw(formData) as EnterpriseVerificationForm;
    if (isSupplyMode.value) {
      const applyId = resolveSupplyApplyId();
      if (applyId === undefined || applyId === null || applyId === '') {
        ElMessage.warning('缺少申请主键');
        return;
      }
      const [err] = await tos(submitEnterpriseSupplyAuthInfo(buildCompanyAuthSupplyInfoPayload(form, applyId)));
      if (err) {
        return;
      }
    } else {
      const [err] = await tos(submitEnterpriseVerification(buildCompanyAuthApplyPayload(form)));
      if (err) {
        return;
      }
    }
    subjectIdentityStore.enrollType = ENROLL_TYPE.PENDING;
    subjectIdentityStore.statusLoaded = true;
    subjectIdentityStore.disableVerificationWizardAccess();
    // 补充模式：信息已提交，解除路由拦截（否则提交后会被守卫拦回补充页）
    subjectIdentityStore.clearCompanySupplyRequirement();
    clearVerificationDraft();
    navigateToVerificationApprovalStatus(router);
  } finally {
    submitting.value = false;
  }
};
</script>
