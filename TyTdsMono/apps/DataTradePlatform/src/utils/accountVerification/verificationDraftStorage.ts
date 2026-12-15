/**
 * 标题：      verificationDraftStorage.ts
 * 功能：      认证表单草稿的 sessionStorage 存取与回填
 * 说明：
 *   1. 审批页拉取 GET .../user/authProgress（mine）后，将 personApply / companyApply 写入 session
 *   2. 用户撤销或重新认证进入向导页时，从 session 读出并映射到表单
 *   3. 个人/企业身份证明文件回填后，按 ossId 调 listByIds 补全展示用 name/url
 *   4. 历史未认证身份（*Skip=1）不回填文件，避免误提交
 * 依赖：      cache.session、reAuthVerification 映射与 OSS 补全
 * 使用页面：  approvalStatus（写入）、individual/Enterprise 认证页（读取回填）
 * 开发信息：   Created by 郭旭东 2026-07-06
 * 修改记录：   2026-08-07 按 selectedIdentities 回填，移除步骤条暂不认证
 */
import type { PersonAuthApplyDetailVO, PersonAuthApplyMineVO } from '@/api/accountVerification/types';
import cache from '@/plugins/cache';
import type { EnterpriseVerificationForm } from '@/api/accountVerification/enterpriseFormTypes';
import { createEnterpriseVerificationForm } from '@/api/accountVerification/enterpriseFormTypes';
import type { IndividualVerificationForm } from '@/api/accountVerification/individualFormTypes';
import {
  enrichEnterpriseIdentityDocFilesFromOss,
  enrichIndividualIdentityDocFilesFromOss,
  mapCompanyApplyToEnterpriseForm,
  mapPersonApplyToIndividualForm,
  resolveReAuthVerificationPath
} from '@/utils/accountVerification/reAuthVerification';

/** sessionStorage 中草稿数据的 key */
const VERIFICATION_DRAFT_SESSION_KEY = 'account_verification_draft';

/**
 * 主体类型（与后端 subjectCategory 对齐）
 * - PERSONAL('0')：个人认证
 * - ENTERPRISE('1')：企业认证
 */
export const SUBJECT_CATEGORY = {
  PERSONAL: '0',
  ENTERPRISE: '1'
} as const;

/** 主体类型联合类型 */
export type VerificationSubjectCategory = (typeof SUBJECT_CATEGORY)[keyof typeof SUBJECT_CATEGORY];

/**
 * 归一化 subjectCategory：兼容 0/1、person/company、personal/enterprise、中文
 */
export const normalizeSubjectCategory = (value: unknown): VerificationSubjectCategory | '' => {
  const raw = String(value ?? '')
    .trim()
    .toLowerCase();
  if (raw === '0' || raw === 'person' || raw === 'personal' || raw === '个人') {
    return SUBJECT_CATEGORY.PERSONAL;
  }
  if (raw === '1' || raw === 'company' || raw === 'enterprise' || raw === '企业') {
    return SUBJECT_CATEGORY.ENTERPRISE;
  }
  return '';
};

/**
 * session 中缓存的认证草稿结构
 * personApply / companyApply 互斥：按 subjectCategory 只保留对应一侧
 */
export interface VerificationDraftSession {
  /** 主体类型：0 个人 / 1 企业 */
  subjectCategory: VerificationSubjectCategory;
  /** 个人申请详情（个人认证时有值） */
  personApply: PersonAuthApplyDetailVO | null;
  /** 企业申请详情原始对象（企业认证时有值，字段较多故用 Record） */
  companyApply: Record<string, unknown> | null;
}

/**
 * 读取 session 中的认证草稿
 * @returns 草稿对象；无缓存或不存在时返回 null
 */
export const getVerificationDraft = (): VerificationDraftSession | null => {
  return cache.session.getJSON(VERIFICATION_DRAFT_SESSION_KEY) as VerificationDraftSession | null;
};

/**
 * 将审批进度接口（mine）返回的申请数据写入 session
 * - hasApply 为 false 时不写入
 * - 按 subjectCategory 分别缓存 personApply 或 companyApply
 * @param data GET .../user/authProgress 响应体
 */
export const saveVerificationDraftFromMine = (data: PersonAuthApplyMineVO): void => {
  if (!data.hasApply) {
    return;
  }

  const subjectCategory = normalizeSubjectCategory(data.subjectCategory);
  if (!subjectCategory) {
    return;
  }

  const draft: VerificationDraftSession = {
    subjectCategory,
    personApply: subjectCategory === SUBJECT_CATEGORY.PERSONAL ? data.personApply : null,
    companyApply: subjectCategory === SUBJECT_CATEGORY.ENTERPRISE && data.companyApply ? (data.companyApply as Record<string, unknown>) : null
  };

  cache.session.setJSON(VERIFICATION_DRAFT_SESSION_KEY, draft);
};

/**
 * 清除 session 中的认证草稿
 * 一般在提交成功或无需继续回填时调用
 */
export const clearVerificationDraft = (): void => {
  cache.session.remove(VERIFICATION_DRAFT_SESSION_KEY);
};

/**
 * 将 session 中的个人认证草稿异步回填到表单
 * 流程：字段映射 → 按 ossId 调 listByIds 补全承诺函 name/url
 * @param form 个人认证响应式表单
 * @returns 是否成功应用草稿
 */
export const applyIndividualVerificationDraft = async (form: IndividualVerificationForm): Promise<boolean> => {
  const draft = getVerificationDraft();
  const subjectCategory = normalizeSubjectCategory(draft?.subjectCategory);
  if (!draft || subjectCategory !== SUBJECT_CATEGORY.PERSONAL || !draft.personApply) {
    return false;
  }

  const mapped = mapPersonApplyToIndividualForm(draft.personApply);
  Object.assign(form.basicInfo, mapped.basicInfo);
  Object.assign(form.foundationInfo, mapped.foundationInfo);
  form.userVerification = { ...mapped.userVerification };
  await enrichIndividualIdentityDocFilesFromOss(form);
  return true;
};

/**
 * 将 session 中的企业认证草稿异步回填到表单
 *
 * 流程：
 * 1. mapCompanyApplyToEnterpriseForm：字段映射 + selectedIdentities
 * 2. 未勾选身份清空材料，避免把历史未认证文件再次提交
 * 3. enrichEnterpriseIdentityDocFilesFromOss：按 ossId 调 listByIds 补全展示用 name/url
 *
 * @param form 企业认证响应式表单
 * @returns 是否成功应用草稿
 */
export const applyEnterpriseVerificationDraft = async (form: EnterpriseVerificationForm): Promise<boolean> => {
  const draft = getVerificationDraft();
  const subjectCategory = normalizeSubjectCategory(draft?.subjectCategory);
  if (!draft || subjectCategory !== SUBJECT_CATEGORY.ENTERPRISE || !draft.companyApply) {
    return false;
  }

  const mapped = mapCompanyApplyToEnterpriseForm(draft.companyApply);
  Object.assign(form.basicInfo, mapped.basicInfo);
  Object.assign(form.foundationInfo, mapped.foundationInfo);
  form.selectedIdentities = [...mapped.selectedIdentities];
  form.userVerification = { ...mapped.userVerification };
  form.providerVerification = { ...mapped.providerVerification };
  form.serviceProviderVerification = { ...mapped.serviceProviderVerification };

  const empty = createEnterpriseVerificationForm();
  // 未勾选的身份：清空材料，避免误提交
  if (!form.selectedIdentities.includes('user')) {
    form.userVerification = { ...empty.userVerification };
  }
  if (!form.selectedIdentities.includes('provider')) {
    form.providerVerification = { ...empty.providerVerification };
  }
  if (!form.selectedIdentities.includes('service_provider')) {
    form.serviceProviderVerification = { ...empty.serviceProviderVerification };
  }

  await enrichEnterpriseIdentityDocFilesFromOss(form);
  return true;
};

/**
 * 根据 mine 接口的 subjectCategory 解析认证类型文案键
 * @returns 'personal' | 'enterprise'
 */
export const resolveVerificationAuthType = (data: PersonAuthApplyMineVO): 'personal' | 'enterprise' => {
  return normalizeSubjectCategory(data.subjectCategory) === SUBJECT_CATEGORY.ENTERPRISE ? 'enterprise' : 'personal';
};

/** 重新导出：解析撤销/重新认证应跳转的个人或企业向导路径 */
export { resolveReAuthVerificationPath };
