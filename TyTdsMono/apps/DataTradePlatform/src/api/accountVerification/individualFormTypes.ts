/**
 * 标题：      individualFormTypes.ts
 * 功能：      个人认证表单类型与步骤配置
 * 说明：      字段命名与 POST /personAuthApply 入参保持一致；空表单工厂供向导初始化
 * 使用页面：   individualEntityVerification 及其步骤组件
 * 开发信息：   Created by 郭旭东 2026-07-01
 * 迁移说明：   2026-07-22 自 views/.../individualEntityVerification/types.ts 迁入 api 目录
 */

import type { VerificationStepItem, UploadedDocFileValue } from './sharedFormTypes';

/** 第一步：基本信息 */
export interface IndividualBasicInfoForm {
  businessIdentity: 'personal';
  /** 推荐人用户 ID 列表（选项 userId 为 string；提交时逗号拼接） */
  referrerUserId: string[];
}

/** 第二步：个人身份基本信息 */
export interface IndividualFoundationInfoForm {
  certType: string;
  /** 证件人像面 OSS ID（兼容历史 url） */
  certFrontUrl: string;
  /** 证件国徽面 OSS ID（兼容历史 url） */
  certBackUrl: string;
  realName: string;
  certNo: string;
  phonenumber: string;
  certValidStart: string;
  certValidEnd: string;
  /** 证件是否长期有效：0 否 / 1 是（超过 46 岁时可选） */
  certValidLongTerm?: string;
  contactAddress: string;
  email: string;
  authMethod: string;
}

/** 第三步：使用方认证 */
export interface IndividualUserVerificationForm {
  registeredBusinessIdentity: string;
  tradeCommitmentUrl: UploadedDocFileValue;
  securityCommitmentUrl: UploadedDocFileValue;
  /** 使用方其它文件（可选，提交 consumerOtherUrl） */
  otherFile: UploadedDocFileValue;
}

/** 个人认证完整表单 */
export interface IndividualVerificationForm {
  basicInfo: IndividualBasicInfoForm;
  foundationInfo: IndividualFoundationInfoForm;
  userVerification: IndividualUserVerificationForm;
}

/** 生成一份空的个人认证表单 */
export const createIndividualVerificationForm = (): IndividualVerificationForm => ({
  basicInfo: {
    businessIdentity: 'personal',
    referrerUserId: []
  },
  foundationInfo: {
    certType: '',
    certFrontUrl: '',
    certBackUrl: '',
    realName: '',
    certNo: '',
    phonenumber: '',
    certValidStart: '',
    certValidEnd: '',
    certValidLongTerm: '0',
    contactAddress: '',
    email: '',
    authMethod: ''
  },
  userVerification: {
    registeredBusinessIdentity: 'user',
    tradeCommitmentUrl: '',
    securityCommitmentUrl: '',
    otherFile: ''
  }
});

export type { VerificationStepItem, VerificationStepExpose } from './sharedFormTypes';

/** 个人认证三个步骤的名称 */
export const INDIVIDUAL_VERIFICATION_STEP_ITEMS: readonly VerificationStepItem[] = [
  { title: '基本信息' },
  { title: '基础信息' },
  { title: '身份认证' }
];
