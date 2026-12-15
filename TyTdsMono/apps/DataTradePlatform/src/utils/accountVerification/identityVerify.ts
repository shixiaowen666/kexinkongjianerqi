/**
 * 标题：      identityVerify.ts
 * 功能：      基础信息步「下一步」的身份核验（阿里身份及企业认证）
 * 说明：
 *   - 个人认证：姓名 + 身份证号二要素核验 → POST /user/verify
 *     仅证件类型为公民身份证（trade_certtype=0）时核验；护照、军官证跳过
 *   - 企业认证：企业名称 + 统一社会信用代码 + 法人姓名 + 法人身份证号四要素核验 → POST /user/verifyCompany
 *   - 核验不通过统一提示「身份核验失败，请检查身份信息后重新提交」并阻断进入下一步
 * 使用页面：   individualEntityVerification/index.vue、EnterpriseEntityVerification/index.vue
 * 开发信息：   Created 2026-10-20（接入阿里身份及企业认证核验）
 */
import { ElMessage } from 'element-plus';
import { verifyCompanyIdentity, verifyPersonIdentity } from '@/api/accountVerification';
import { TRADE_CERT_TYPE } from '@/utils/accountVerification/formRules';

/** 核验不通过的统一提示 */
const IDENTITY_VERIFY_FAIL_MESSAGE = '身份核验失败，请检查身份信息后重新提交';

/** 个人二要素核验入参 */
export type PersonIdentityVerifyCheckParams = {
  /** 姓名 */
  name: string;
  /** 证件号码；仅证件类型为公民身份证时参与核验 */
  idCard: string;
  /** 证件类型（字典 trade_certtype）；非身份证返回 true 跳过核验 */
  certType?: string;
};

/** 企业四要素核验入参 */
export type CompanyIdentityVerifyCheckParams = {
  orgName: string;
  creditCode: string;
  legalRepName: string;
  legalRepCertNo: string;
};

/**
 * 个人身份证二要素核验
 * @returns true 通过或无需核验；false 核验不通过（已提示）
 */
export const ensurePersonIdentityVerified = async (params: PersonIdentityVerifyCheckParams): Promise<boolean> => {
  const certType = String(params.certType ?? '').trim();
  // 二要素核验仅支持身份证，其它证件类型不阻断流程
  if (certType && certType !== TRADE_CERT_TYPE.ID_CARD) {
    return true;
  }

  try {
    const data = await verifyPersonIdentity({
      name: String(params.name ?? '').trim(),
      idCard: String(params.idCard ?? '').trim()
    });
    if (data?.consistent === true) {
      return true;
    }
    ElMessage.error(IDENTITY_VERIFY_FAIL_MESSAGE);
    return false;
  } catch {
    // 接口异常由 request 拦截器统一提示，此处仅阻断
    return false;
  }
};

/**
 * 企业四要素核验
 * @returns true 核验通过；false 核验不通过（已提示）
 */
export const ensureCompanyIdentityVerified = async (params: CompanyIdentityVerifyCheckParams): Promise<boolean> => {
  try {
    const data = await verifyCompanyIdentity({
      orgName: String(params.orgName ?? '').trim(),
      creditCode: String(params.creditCode ?? '').trim(),
      legalRepName: String(params.legalRepName ?? '').trim(),
      legalRepCertNo: String(params.legalRepCertNo ?? '').trim()
    });
    if (data?.verified === true) {
      return true;
    }
    ElMessage.error(IDENTITY_VERIFY_FAIL_MESSAGE);
    return false;
  } catch {
    return false;
  }
};
