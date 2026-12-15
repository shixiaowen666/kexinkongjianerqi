/**
 * 标题：      verificationSubmit.ts
 * 功能：      主体认证提交入参组装与提交后跳转
 * 说明：
 *   1. 将个人/企业向导表单转为后端 POST 入参
 *   2. 企业侧按 selectedIdentities 决定 *Skip 与是否携带对应文件
 *   3. 文档类字段提交时优先传 ossId（兼容历史仅有 url 的回填）
 *   4. 提交成功后 replace 到审批状态页
 * 使用页面：  individualEntityVerification、EnterpriseEntityVerification
 * 开发信息：   Created by 郭旭东 2026-07-01
 * 修改记录：   2026-08-07 改为按勾选身份组装，移除暂不认证 options
 */
import type { CompanyAuthApplyPayload, CompanyAuthSupplyInfoPayload, PersonAuthApplyPayload } from '@/api/accountVerification/types';
import type { Router } from 'vue-router';
import { VERIFICATION_APPROVAL_STATUS_PATH } from '@/store/modules/subjectIdentity';
import type { EnterpriseVerificationForm } from '@/api/accountVerification/enterpriseFormTypes';
import type { IndividualVerificationForm } from '@/api/accountVerification/individualFormTypes';
import { resolveUploadedDocSubmitValue } from '@/utils/accountVerification/fileUpload';

/** 后端 skip 标记：1 = 未认证该身份 */
const SKIP_YES = '1';
/** 后端 skip 标记：0 = 已勾选并提交该身份材料 */
const SKIP_NO = '0';

/**
 * 将个人认证表单转为 POST /personAuthApply 入参
 * 必填字段始终写入；可选字段有值才附加
 * @param form 个人认证完整表单
 */
export const buildPersonAuthApplyPayload = (form: IndividualVerificationForm): PersonAuthApplyPayload => {
  const { basicInfo, foundationInfo, userVerification } = form;

  const payload: PersonAuthApplyPayload = {
    certType: foundationInfo.certType,
    certFrontUrl: foundationInfo.certFrontUrl,
    certBackUrl: foundationInfo.certBackUrl,
    realName: foundationInfo.realName,
    certNo: foundationInfo.certNo,
    phonenumber: foundationInfo.phonenumber,
    authMethod: foundationInfo.authMethod,
    tradeCommitmentUrl: resolveUploadedDocSubmitValue(userVerification.tradeCommitmentUrl),
    securityCommitmentUrl: resolveUploadedDocSubmitValue(userVerification.securityCommitmentUrl)
  };

  const consumerOtherUrl = resolveUploadedDocSubmitValue(userVerification.otherFile);
  if (consumerOtherUrl) {
    payload.consumerOtherUrl = consumerOtherUrl;
  }

  if (basicInfo.referrerUserId?.length) {
    payload.referrerUserId = basicInfo.referrerUserId.join(',');
  }
  if (foundationInfo.certValidStart) {
    payload.certValidStart = foundationInfo.certValidStart;
  }
  if (foundationInfo.certValidLongTerm === '1') {
    payload.certValidLongTerm = '1';
  } else {
    payload.certValidLongTerm = '0';
    if (foundationInfo.certValidEnd) {
      payload.certValidEnd = foundationInfo.certValidEnd;
    }
  }
  if (foundationInfo.contactAddress) {
    payload.contactAddress = foundationInfo.contactAddress;
  }
  if (foundationInfo.email) {
    payload.email = foundationInfo.email;
  }

  return payload;
};

/**
 * 将企业认证表单转为 POST /companyAuthApply 入参
 *
 * 身份规则（按 selectedIdentities）：
 * - 勾选 user → consumerSkip=0，传 consumer* 文件
 * - 勾选 provider → providerSkip=0，传 provider* 文件
 * - 勾选 service_provider → serviceSkip=0，传 service* 文件与 dtServiceType
 * - 未勾选对应身份 → *Skip=1，不传对应文件
 *
 * @param form 企业认证完整表单
 */
export const buildCompanyAuthApplyPayload = (form: EnterpriseVerificationForm): CompanyAuthApplyPayload => {
  const { basicInfo, foundationInfo, selectedIdentities, userVerification, providerVerification, serviceProviderVerification } = form;
  const hasConsumer = selectedIdentities.includes('user');
  const hasProvider = selectedIdentities.includes('provider');
  const hasService = selectedIdentities.includes('service_provider');

  const payload: CompanyAuthApplyPayload = {
    businessLicenseUrl: foundationInfo.businessLicenseFile,
    orgName: foundationInfo.orgName,
    creditCode: foundationInfo.creditCode,
    orgType: foundationInfo.orgType,
    legalRepCertFrontUrl: foundationInfo.idFrontFile,
    legalRepCertBackUrl: foundationInfo.idBackFile,
    legalRepName: foundationInfo.legalPersonName,
    legalRepCertNo: foundationInfo.legalPersonIdNo,
    legalRepAuthMethod: foundationInfo.verifyMethod,
    legalRepAuthLevel: foundationInfo.legalRepAuthLevel,
    consumerSkip: hasConsumer ? SKIP_NO : SKIP_YES,
    providerSkip: hasProvider ? SKIP_NO : SKIP_YES,
    serviceSkip: hasService ? SKIP_NO : SKIP_YES
  };

  if (basicInfo.referrerUserId?.length) {
    payload.referrerUserId = basicInfo.referrerUserId.join(',');
  }
  if (foundationInfo.logo) {
    payload.logo = foundationInfo.logo;
  }
  if (foundationInfo.businessTermStart) {
    payload.businessTermStart = foundationInfo.businessTermStart;
  }
  if (foundationInfo.businessTermLongTerm === '1') {
    payload.businessTermLongTerm = '1';
  } else {
    payload.businessTermLongTerm = '0';
    if (foundationInfo.businessTermEnd) {
      payload.businessTermEnd = foundationInfo.businessTermEnd;
    }
  }
  if (foundationInfo.businessScope) {
    payload.businessScope = foundationInfo.businessScope;
  }
  if (foundationInfo.address) {
    payload.registeredAddress = foundationInfo.address;
  }
  if (foundationInfo.registeredCapital) {
    payload.registeredCapital = foundationInfo.registeredCapital;
  }
  if (foundationInfo.establishmentDate) {
    payload.establishDate = foundationInfo.establishmentDate;
  }
  if (foundationInfo.industryType) {
    payload.industryType = foundationInfo.industryType;
  }
  if (foundationInfo.legalPersonPhone) {
    payload.legalRepPhone = foundationInfo.legalPersonPhone;
  }
  if (foundationInfo.legalPersonEmail) {
    payload.legalRepEmail = foundationInfo.legalPersonEmail;
  }
  if (foundationInfo.companyText) {
    payload.companyText = foundationInfo.companyText;
  }

  if (hasConsumer) {
    payload.consumerTradeUrl = resolveUploadedDocSubmitValue(userVerification.tradeCommitmentUrl);
    payload.consumerSecurityUrl = resolveUploadedDocSubmitValue(userVerification.securityCommitmentUrl);
    const consumerOtherUrl = resolveUploadedDocSubmitValue(userVerification.otherFile);
    if (consumerOtherUrl) {
      payload.consumerOtherUrl = consumerOtherUrl;
    }
  }

  if (hasProvider) {
    payload.providerTradeUrl = resolveUploadedDocSubmitValue(providerVerification.tradeCommitmentUrl);
    payload.providerSecurityUrl = resolveUploadedDocSubmitValue(providerVerification.securityCommitmentUrl);
    const providerOtherUrl = resolveUploadedDocSubmitValue(providerVerification.otherFile);
    if (providerOtherUrl) {
      payload.providerOtherUrl = providerOtherUrl;
    }
  }

  if (hasService) {
    /** 多选数组逗号拼接，如 "1,2,3" */
    payload.dtServiceType = (serviceProviderVerification.dtServiceType || []).filter(Boolean).join(',');
    payload.serviceCapabilityUrl = resolveUploadedDocSubmitValue(serviceProviderVerification.capabilityProofFile);
    payload.serviceCreditUrl = resolveUploadedDocSubmitValue(serviceProviderVerification.creditProofFile);
    const otherUrl = resolveUploadedDocSubmitValue(serviceProviderVerification.otherFile);
    if (otherUrl) {
      payload.serviceOtherUrl = otherUrl;
    }
  }

  return payload;
};

/**
 * 将企业认证表单转为 POST /companyAuthApply/supplyAuthInfo 入参（企业信息补充模式）
 *
 * 入参对齐企业主体注册接口（主体信息+推荐人+身份材料），额外携带申请主键 applyId；
 * industryType 沿注册接口语义传级联末级 code，industryTypeSmall 同传末级 code 兜底，
 * 兼容后端按 code 推导父子类或按字段直接落库两种实现。
 *
 * @param form 企业认证完整表单
 * @param applyId 申请主表主键（query applyId 优先，companyApply.applyId 兜底）
 */
export const buildCompanyAuthSupplyInfoPayload = (
  form: EnterpriseVerificationForm,
  applyId: string | number
): CompanyAuthSupplyInfoPayload => {
  const leafIndustryCode = form.foundationInfo.industryType ? String(form.foundationInfo.industryType) : '';
  return {
    ...buildCompanyAuthApplyPayload(form),
    applyId,
    industryTypeSmall: leafIndustryCode || undefined
  };
};

/**
 * 提交成功后跳转到审批状态页（replace，避免返回再次提交）
 * @param router Vue Router 实例
 */
export const navigateToVerificationApprovalStatus = (router: Router) => {
  router.replace({
    path: VERIFICATION_APPROVAL_STATUS_PATH,
    query: {
      approvalStatus: 'pending'
    }
  });
};
