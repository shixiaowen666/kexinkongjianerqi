/**
 * 标题：      enterpriseFormTypes.ts
 * 功能：      企业认证表单类型与步骤配置
 * 说明：      三步表单由父页面统一管理；提交时映射为 POST /companyAuthApply
 * 使用页面：   EnterpriseEntityVerification 及其步骤组件
 * 开发信息：   Created by 郭旭东 2026-07-01
 * 修改记录：
 * 修改人：        郭旭东
 * 修改时间：      2026-08-07
 * 修改内容：      第 3/4/5 步合并为「身份认证」，增加 selectedIdentities
 * 修改人：        郭旭东
 * 修改时间：      2026-08-18
 * 修改内容：      营业期限改为 businessTermStart / businessTermEnd 两个字段
 * 修改人：        郭旭东
 * 修改时间：      2026-09-03
 * 修改内容：      营业期限增加 businessTermLongTerm（长期有效）
 * 修改人：        姚磊
 * 修改时间：      2026-10-11
 * 修改内容：      使用方、提供方认证材料增加其他文件
 */

import type { VerificationStepItem, UploadedDocFileValue } from './sharedFormTypes';

/** 企业身份类型（勾选后展示对应认证材料） */
export type EnterpriseIdentityType = 'user' | 'provider' | 'service_provider';

/** 第一步：基本信息 */
export interface EnterpriseBasicInfoForm {
  businessIdentity: 'legal_person';
  /** 推荐人用户 ID 列表（选项 userId 为 string；提交时逗号拼接） */
  referrerUserId: string[];
}

/** 第二步：法人或者组织基础信息 */
export interface EnterpriseFoundationInfoForm {
  /** 营业执照 OSS ID（兼容历史 url） */
  businessLicenseFile: string;
  /** 企业 Logo OSS ID（提交字段 logo） */
  logo: string;
  orgName: string;
  creditCode: string;
  orgType: string;
  /** 营业期限开始日期（YYYY-MM-DD） */
  businessTermStart: string;
  /** 营业期限结束日期（YYYY-MM-DD）；长期有效时可为空 */
  businessTermEnd: string;
  /** 营业期限是否长期有效：0 否 / 1 是 */
  businessTermLongTerm: string;
  businessScope: string;
  address: string;
  registeredCapital: string;
  establishmentDate: string;
  /** 行业分类 code（级联末级） */
  industryType?: string;
  /** 法人证件人像面 OSS ID */
  idFrontFile: string;
  /** 法人证件国徽面 OSS ID */
  idBackFile: string;
  legalPersonName: string;
  legalPersonIdNo: string;
  legalPersonPhone: string;
  legalPersonEmail: string;
  verifyMethod: string;
  /** 法定代表人或负责人实名等级（与接口字段 legalRepAuthLevel 一致） */
  legalRepAuthLevel: string;
  /** 企业简介 */
  companyText: string;
}

/** 使用方认证材料 */
export interface EnterpriseUserVerificationForm {
  registeredBusinessIdentity: string;
  tradeCommitmentUrl: UploadedDocFileValue;
  securityCommitmentUrl: UploadedDocFileValue;
  /** 使用方其它文件（可选，提交 consumerOtherUrl） */
  otherFile: UploadedDocFileValue;
}

/** 提供方认证材料 */
export interface EnterpriseProviderVerificationForm {
  registeredBusinessIdentity: string;
  tradeCommitmentUrl: UploadedDocFileValue;
  securityCommitmentUrl: UploadedDocFileValue;
  /** 提供方其它文件（可选，提交 providerOtherUrl） */
  otherFile: UploadedDocFileValue;
}

/** 服务商认证材料 */
export interface EnterpriseServiceProviderVerificationForm {
  registeredBusinessIdentity: string;
  /** 服务商类型多选（字典 dt_service_type）；提交时逗号拼接为字符串 */
  dtServiceType: string[];
  capabilityProofFile: UploadedDocFileValue;
  creditProofFile: UploadedDocFileValue;
  otherFile: UploadedDocFileValue;
}

/** 企业认证完整表单 */
export interface EnterpriseVerificationForm {
  basicInfo: EnterpriseBasicInfoForm;
  foundationInfo: EnterpriseFoundationInfoForm;
  /** 已勾选的身份（决定展示与提交哪些材料） */
  selectedIdentities: EnterpriseIdentityType[];
  userVerification: EnterpriseUserVerificationForm;
  providerVerification: EnterpriseProviderVerificationForm;
  serviceProviderVerification: EnterpriseServiceProviderVerificationForm;
}

/** 生成一份空的企业认证表单 */
export const createEnterpriseVerificationForm = (): EnterpriseVerificationForm => ({
  basicInfo: {
    businessIdentity: 'legal_person',
    referrerUserId: []
  },
  foundationInfo: {
    businessLicenseFile: '',
    logo: '',
    orgName: '',
    creditCode: '',
    orgType: '',
    businessTermStart: '',
    businessTermEnd: '',
    businessTermLongTerm: '0',
    businessScope: '',
    address: '',
    registeredCapital: '',
    establishmentDate: '',
    industryType: undefined,
    idFrontFile: '',
    idBackFile: '',
    legalPersonName: '',
    legalPersonIdNo: '',
    legalPersonPhone: '',
    legalPersonEmail: '',
    verifyMethod: '',
    legalRepAuthLevel: '',
    companyText: ''
  },
  selectedIdentities: [],
  userVerification: {
    registeredBusinessIdentity: 'user',
    tradeCommitmentUrl: '',
    securityCommitmentUrl: '',
    otherFile: ''
  },
  providerVerification: {
    registeredBusinessIdentity: 'provider',
    tradeCommitmentUrl: '',
    securityCommitmentUrl: '',
    otherFile: ''
  },
  serviceProviderVerification: {
    registeredBusinessIdentity: 'service_provider',
    dtServiceType: [],
    capabilityProofFile: '',
    creditProofFile: '',
    otherFile: ''
  }
});

export type { VerificationStepItem, VerificationStepExpose } from './sharedFormTypes';

/** 企业认证三个步骤的名称 */
export const ENTERPRISE_VERIFICATION_STEP_ITEMS: readonly VerificationStepItem[] = [
  { title: '基本信息' },
  { title: '基础信息' },
  { title: '身份认证' }
];
