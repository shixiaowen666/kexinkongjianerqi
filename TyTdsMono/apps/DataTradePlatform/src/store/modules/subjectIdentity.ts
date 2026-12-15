/**
 * 标题：      subjectIdentity.ts
 * 功能：      主体身份认证跳转状态
 * 说明：      记录认证类型、服务端认证状态、认证完成后的回跳目标
 * 开发信息：   Created by 郭旭东 2026-07-01；2026-08-07 移除未使用的 confirmAuth / applyServerStatus / firstVerification
 */
import type { UserVerificationStatusVO } from '@/api/accountVerification/types';
import { ENROLL_TYPE, normalizeEnrollType, type EnrollType } from '@/api/accountVerification/types';
import type { RouteLocationNormalized, RouteLocationRaw } from 'vue-router';
import { defineStore } from 'pinia';
import { ref } from 'vue';
import { clearVerificationDraft } from '@/utils/accountVerification/verificationDraftStorage';

export type SubjectAuthType = 'personal' | 'enterprise';

/** 账号核验入口页 */
export const ACCOUNT_VERIFICATION_PATH = '/accountVerification';

/** 个人认证页 */
export const INDIVIDUAL_VERIFICATION_PATH = '/accountVerification/individualEntityVerification';

/** 企业认证页 */
export const ENTERPRISE_VERIFICATION_PATH = '/accountVerification/enterpriseEntityVerification';

/** 个人/企业认证取消或返回时的公共页 */
export const VERIFICATION_PLACEHOLDER_PATH = '/accountVerification/placeholder';

/** 主体认证提交后的审批状态页 */
export const VERIFICATION_APPROVAL_STATUS_PATH = '/accountVerification/approvalStatus';

export const useSubjectIdentityStore = defineStore('subjectIdentity', () => {
  /** 是否已完成认证（本地流程或服务端状态） */
  const verified = ref(false);
  /** 服务端认证状态是否已同步 */
  const statusLoaded = ref(false);
  /**
   * 用户认证状态 enrollType（来自 GET /user/status）
   * 0 审批通过 | 1 审核中 | 2 未认证 | 3 驳回
   * 驱动 login / permission 中的账号分流与是否调用 getRouters
   */
  const enrollType = ref<EnrollType>(ENROLL_TYPE.APPROVED);
  /** 用户选的认证类型：个人 / 企业 */
  const authType = ref<SubjectAuthType | ''>('');
  /** 认证完成后要跳转的目标页面 */
  const pendingRoute = ref<RouteLocationRaw | null>(null);
  /** 驳回状态下允许进入认证向导页（路由守卫放行） */
  const allowVerificationWizard = ref(false);
  /** 是否需要强制补充企业基础信息（GET /companyAuthApply/needSupply） */
  const needCompanySupply = ref(false);
  /** 待补充申请主表 apply_id（needSupply 为 true 时有值） */
  const companySupplyApplyId = ref<string | number>();
  /** needSupply 是否已同步过（未同步前不拦截，避免接口慢时误拦正常页面） */
  const companySupplyChecked = ref(false);

  /** 记住用户原本想去的页面 */
  const setPendingRoute = (to: Pick<RouteLocationNormalized, 'path' | 'query' | 'hash' | 'params' | 'name'>) => {
    pendingRoute.value = {
      path: to.path,
      query: to.query,
      hash: to.hash,
      params: to.params,
      name: to.name as string
    };
  };

  /** 选择认证类型，还不算认证完成 */
  const selectAuthType = (type: SubjectAuthType) => {
    authType.value = type;
  };

  /**
   * 写入 GET /user/status 响应
   * 将 enrollType 转为 store 内统一字符串枚举，供 needsAccountVerification / resolveAccountVerificationRoute 使用
   */
  const applyUserStatus = (status: UserVerificationStatusVO) => {
    const normalizedEnrollType = normalizeEnrollType(status.enrollType);
    statusLoaded.value = true;
    enrollType.value = normalizedEnrollType;
    verified.value = normalizedEnrollType === ENROLL_TYPE.APPROVED;

    if (status.userType === 'personal' || status.userType === 'enterprise') {
      authType.value = status.userType;
    }
  };

  /** 取出并清空待跳转页面 */
  const consumePendingRoute = () => {
    const route = pendingRoute.value;
    pendingRoute.value = null;
    return route;
  };

  /**
   * 写入 GET /companyAuthApply/needSupply 结果
   * 接口异常时 checkCompanyInfoNeedSupply 已兜底为「无需补充」，此处只负责落地
   */
  const applyCompanySupplyRequirement = (result: { needSupply?: boolean; applyId?: string | number }) => {
    const required = result?.needSupply === true;
    needCompanySupply.value = required;
    companySupplyApplyId.value = required ? result?.applyId : undefined;
    companySupplyChecked.value = true;
  };

  /**
   * 企业信息补充提交成功后放行：本次会话不再强制停留在补充页
   * 仅本地放行，重新登录/刷新仍以服务端 needSupply 为准
   */
  const clearCompanySupplyRequirement = () => {
    needCompanySupply.value = false;
    companySupplyApplyId.value = undefined;
  };

  /** 退出登录时清空状态 */
  const reset = () => {
    verified.value = false;
    statusLoaded.value = false;
    enrollType.value = ENROLL_TYPE.APPROVED;
    authType.value = '';
    pendingRoute.value = null;
    allowVerificationWizard.value = false;
    needCompanySupply.value = false;
    companySupplyApplyId.value = undefined;
    companySupplyChecked.value = false;
    clearVerificationDraft();
  };

  const enableVerificationWizardAccess = () => {
    allowVerificationWizard.value = true;
  };

  const disableVerificationWizardAccess = () => {
    allowVerificationWizard.value = false;
  };

  return {
    verified,
    statusLoaded,
    enrollType,
    authType,
    pendingRoute,
    allowVerificationWizard,
    needCompanySupply,
    companySupplyApplyId,
    companySupplyChecked,
    setPendingRoute,
    selectAuthType,
    applyUserStatus,
    consumePendingRoute,
    enableVerificationWizardAccess,
    disableVerificationWizardAccess,
    applyCompanySupplyRequirement,
    clearCompanySupplyRequirement,
    reset
  };
});
