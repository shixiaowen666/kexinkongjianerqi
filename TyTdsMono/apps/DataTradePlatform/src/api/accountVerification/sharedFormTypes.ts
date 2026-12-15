/**
 * 标题：      sharedFormTypes.ts
 * 功能：      主体认证共用表单 / 步骤类型
 * 说明：      个人与企业向导共用的步骤条、上传字段、承诺函结构等
 * 使用页面：   verificationWizardBase、commitmentFileUpload、shared 步骤组件等
 * 开发信息：   Created by 郭旭东 2026-07-01
 * 迁移说明：   2026-07-22 自 views/accountVerification/types.ts 迁入 api 目录
 */

/** 认证步骤条每一项 */
export interface VerificationStepItem {
  title: string;
}

/** 每个步骤组件都要提供 validate 方法，供父页面点下一步时校验 */
export interface VerificationStepExpose {
  validate: () => Promise<boolean>;
}

/** 第一步：业务身份 + 推荐人（个人/企业共用结构） */
export interface VerificationBasicInfoForm {
  businessIdentity: string;
  /** 推荐人用户 ID 列表（选项 userId 为 string；提交时逗号拼接） */
  referrerUserId: string[];
}

/** 文档上传字段值（表单以 ossId 为准，url 仅用于预览） */
export interface UploadedDocFile {
  name: string;
  /** 预览地址，可按 ossId 懒加载 */
  url: string;
  /** OSS 文件 ID，提交给后端；历史回填可能仅有 url */
  ossId?: string | number;
}

export type UploadedDocFileValue = UploadedDocFile | '';

/** 判断是否已上传有效文档（含 ossId 或可预览 url） */
export const isUploadedDocFile = (value: UploadedDocFileValue): value is UploadedDocFile => {
  if (!value) {
    return false;
  }
  const hasOssId = value.ossId != null && value.ossId !== '';
  // 回填阶段可能先只有 ossId，name/url 待 listByIds 补全
  if (hasOssId) {
    return true;
  }
  return Boolean(value.name && value.url);
};

/** 承诺函认证步骤表单（使用方/提供方共用结构） */
export interface CommitmentVerificationForm {
  registeredBusinessIdentity: string;
  tradeCommitmentUrl: UploadedDocFileValue;
  securityCommitmentUrl: UploadedDocFileValue;
  /** 其他文件（企业使用方 / 提供方可选） */
  otherFile?: UploadedDocFileValue;
}
