/**
 * 标题：      identityVerificationCheck.ts
 * 功能：      企业认证「身份认证」完整性校验
 * 说明：
 *   1. 判断某一身份必填证明文件是否已上传完整
 *   2. 提交前要求至少勾选并完成一种身份
 * 使用页面：  EnterpriseEntityVerification/index.vue、verificationSubmit.ts
 * 开发信息：   Created by 郭旭东 2026-07-01
 * 修改记录：   2026-08-07 改为按 selectedIdentities 判断，移除暂不认证 options
 */
import { ElMessageBox } from 'element-plus';
import { isUploadedDocFile } from '@/api/accountVerification/sharedFormTypes';
import type {
  EnterpriseProviderVerificationForm,
  EnterpriseServiceProviderVerificationForm,
  EnterpriseUserVerificationForm,
  EnterpriseVerificationForm
} from '@/api/accountVerification/enterpriseFormTypes';

/**
 * 使用方认证是否已填写完整
 * 需同时具备：数据交易承诺函、数据安全承诺书
 */
const hasUserVerificationContent = (form: EnterpriseUserVerificationForm) => {
  return isUploadedDocFile(form.tradeCommitmentUrl) && isUploadedDocFile(form.securityCommitmentUrl);
};

/**
 * 提供方认证是否已填写完整
 * 需同时具备：数据交易承诺函、数据安全承诺书
 */
const hasProviderVerificationContent = (form: EnterpriseProviderVerificationForm) => {
  return isUploadedDocFile(form.tradeCommitmentUrl) && isUploadedDocFile(form.securityCommitmentUrl);
};

/**
 * 服务商认证是否已填写完整（必填项）
 * 需同时具备：服务商类型、数据服务能力证明、信用证明（其他文件为可选）
 */
const hasServiceProviderVerificationContent = (form: EnterpriseServiceProviderVerificationForm) => {
  const hasServiceType = Array.isArray(form.dtServiceType) && form.dtServiceType.length > 0;
  return hasServiceType && isUploadedDocFile(form.capabilityProofFile) && isUploadedDocFile(form.creditProofFile);
};

/**
 * 已勾选身份中是否至少有一项材料填写完整
 * @param formData 企业认证完整表单
 */
const hasAnyIdentityVerificationContent = (formData: EnterpriseVerificationForm) => {
  const selected = formData.selectedIdentities;
  const hasConsumer = selected.includes('user') && hasUserVerificationContent(formData.userVerification);
  const hasProvider = selected.includes('provider') && hasProviderVerificationContent(formData.providerVerification);
  const hasService = selected.includes('service_provider') && hasServiceProviderVerificationContent(formData.serviceProviderVerification);
  return hasConsumer || hasProvider || hasService;
};

/** 未勾选或未完成任一身份时的提示文案 */
const NO_IDENTITY_VERIFICATION_MESSAGE = '请至少选择一种身份并完成对应认证材料后再提交。';

/**
 * 提交前校验：至少勾选并完成一种身份认证
 * 未通过时弹出 ElMessageBox 提示，并返回 false 阻断提交
 *
 * @param formData 企业认证完整表单
 * @returns true 可继续提交；false 已提示用户
 */
export const ensureAtLeastOneIdentityVerification = async (formData: EnterpriseVerificationForm) => {
  if (hasAnyIdentityVerificationContent(formData)) {
    return true;
  }

  await ElMessageBox.alert(NO_IDENTITY_VERIFICATION_MESSAGE, '提示', {
    type: 'warning',
    confirmButtonText: '确认'
  });
  return false;
};
