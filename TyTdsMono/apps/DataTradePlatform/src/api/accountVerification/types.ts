/**
 * 标题：      types.ts
 * 功能：      主体身份认证模块接口 VO / 入参类型
 * 说明：      对接 /user/status、personAuthApply、companyAuthApply 等接口；
 *            页面表单类型见同目录 sharedFormTypes / individualFormTypes / enterpriseFormTypes
 * 开发信息：   Created by 郭旭东 2026-07-02
 * 修改记录：
 *   - 2026-09-23：新增 DataTradeWebsiteTemplate 查询/VO（认证指南 configFileType 2/3/4） (修改人：郭旭东)
 *   - 2026-09-24：configFileType 补充说明（协议与模版分属不同接口） (修改人：郭旭东)
 *   - 2026-09-29：区分 templates（认证指南）与 agreements（用户服务协议）类型说明 (修改人：郭旭东)
 */

/** 认证类型：个人 / 企业 */
export type SubjectAuthType = 'personal' | 'enterprise';

/** 审批状态 */
export type VerificationApprovalStatus = 'pending' | 'approved' | 'rejected';

/**
 * 用户认证状态 enrollType（GET /user/status → data.enrollType）
 *
 * | 值 | 含义     | 前端行为概要                          |
 * |----|----------|---------------------------------------|
 * | 0  | 审批通过 | 正常账号，加载 getRouters，进业务系统   |
 * | 1  | 审核中   | 认证账号，进审批状态页（pending）       |
 * | 2  | 未认证   | 认证账号，进 placeholder 选择认证类型 |
 * | 3  | 驳回     | 认证账号，进审批状态页（rejected）      |
 *
 * 后端可能返回 number 或 string，需经 normalizeEnrollType 统一。
 */
export type EnrollTypeValue = '0' | '1' | '2' | '3' | 0 | 1 | 2 | 3;

export type EnrollType = '0' | '1' | '2' | '3';

export const ENROLL_TYPE = {
  APPROVED: '0',
  PENDING: '1',
  UNVERIFIED: '2',
  REJECTED: '3'
} as const satisfies Record<string, EnrollType>;

/**
 * GET /user/status 响应
 * 使用页面：login.vue、permission.ts（路由守卫）
 */
export interface UserVerificationStatusVO {
  userId: number;
  userType: string;
  nickName: string;
  userName: string;
  email: string;
  avatar: number;
  enrollType: EnrollTypeValue;
}

export const normalizeEnrollType = (value: EnrollTypeValue | undefined | null): EnrollType => {
  const normalized = String(value ?? ENROLL_TYPE.UNVERIFIED) as EnrollType;
  if (normalized === ENROLL_TYPE.APPROVED || normalized === ENROLL_TYPE.PENDING || normalized === ENROLL_TYPE.REJECTED) {
    return normalized;
  }
  // 未知值按「未认证」处理，引导用户走认证流程
  return ENROLL_TYPE.UNVERIFIED;
};

/** enrollType 是否为认证账号（非 0 即为认证账号，不应加载业务菜单） */
export const isVerificationEnrollType = (enrollType: EnrollTypeValue | undefined | null): boolean => {
  return normalizeEnrollType(enrollType) !== ENROLL_TYPE.APPROVED;
};

/**
 * 客户经理（推荐人）列表项
 * GET /user/customerManagers
 * 使用页面：shared/components/basicInfoStep.vue（个人/企业第一步）
 */
export interface CustomerManagerVO {
  userId: string;
  userType?: string;
  nickName?: string;
  userName?: string;
  phone?: string;
  email?: string;
  avatar?: number;
  enrollType?: string;
  personOrCompany?: string;
  personData?: unknown;
  companyData?: unknown;
}

/**
 * 文件上传响应（对齐 POST /resource/oss/upload）
 * 使用页面：imageUploadField.vue、commitmentFileUpload.vue
 */
export interface VerificationFileUploadVO {
  /** 文件访问地址（仅预览用） */
  url: string;
  /** 存储文件名 */
  fileName: string;
  /** 原始文件名 */
  originalName?: string;
  /** OSS 文件 ID（表单保存与提交使用） */
  ossId: string | number;
}

/**
 * 营业执照唯一性校验入参
 * 使用页面：EnterpriseEntityVerification/components/foundationInfoStep.vue
 */
export interface BusinessLicenseVerifyParams {
  /** 营业执照文件地址或 OSS ID */
  licenseFile: string;
}

/**
 * 营业执照唯一性校验结果
 * 使用页面：utils/businessLicenseVerify.ts
 */
export interface BusinessLicenseVerifyResult {
  /** 是否唯一（未注册过） */
  unique: boolean;
  /** 主体已存在时的管理员邮箱 */
  adminEmail?: string;
}

/**
 * 身份证姓名与号码二要素核验入参
 * POST {baseUrl}/user/verify
 * 使用页面：individualEntityVerification/index.vue（第 2 步「下一步」）
 */
export interface PersonIdentityVerifyParams {
  /** 姓名 */
  name: string;
  /** 身份证号码 */
  idCard: string;
}

/**
 * 身份证姓名与号码二要素核验结果
 * 使用页面：utils/accountVerification/identityVerify.ts
 */
export interface PersonIdentityVerifyVO {
  /** 姓名与身份证号是否一致 */
  consistent: boolean;
  /** 核验结果码：1 一致 / 2 不一致 / 3 无记录 */
  resultCode: string;
  message: string;
  requestId: string;
}

/**
 * 企业名称、企业证件号、法人姓名和法人身份证号四要素核验入参
 * POST {baseUrl}/user/verifyCompany
 * 使用页面：EnterpriseEntityVerification/index.vue（第 2 步「下一步」）
 */
export interface CompanyIdentityVerifyParams {
  /** 企业名称 */
  orgName: string;
  /** 统一社会信用代码 */
  creditCode: string;
  /** 法人姓名 */
  legalRepName: string;
  /** 法人身份证号码 */
  legalRepCertNo: string;
  /** 企业授权核验标识（阿里侧要求显式传 true） */
  userAuthorization?: boolean;
}

/**
 * 企业四要素核验结果
 * 使用页面：utils/accountVerification/identityVerify.ts
 */
export interface CompanyIdentityVerifyVO {
  /** 四要素是否一致 */
  verified: boolean;
  /** 核验结果码：1 一致；其余为不一致 */
  bizCode: string;
  message: string;
  /** 不一致字段列表 */
  inconsistentFields?: string[];
  enterpriseStatusCode?: string;
  enterpriseStatus?: string;
  openTime?: string;
  merchantBizId?: string;
  requestId?: string;
}

/**
 * 个人认证提交入参（POST /personAuthApply）
 * 使用页面：individualEntityVerification/index.vue
 */
export interface PersonAuthApplyPayload {
  /** 推荐人用户 ID，多个以英文逗号分隔 */
  referrerUserId?: string;
  /** 证件类型（字典 dt_cert_type，如 id_card） */
  certType: string;
  /** 证件人像面文件访问地址 */
  certFrontUrl: string;
  /** 证件国徽面文件访问地址 */
  certBackUrl: string;
  /** 真实姓名 */
  realName: string;
  /** 证件号码 */
  certNo: string;
  /** 手机号 */
  phonenumber: string;
  /** 证件有效期开始日期 */
  certValidStart?: string;
  /** 证件有效期结束日期 */
  certValidEnd?: string;
  /** 是否长期有效：0 否 / 1 是（为 1 时 certValidEnd 可为空） */
  certValidLongTerm?: string;
  /** 联系地址 */
  contactAddress?: string;
  /** 电子邮箱 */
  email?: string;
  /**
   * 个人认证方式
   * 0-国家权威部门实名服务 1-国家政务服务平台 2-第三方服务入口 3-身份证或社保卡核验
   */
  authMethod: string;
  /** 数据交易承诺函文件访问地址 */
  tradeCommitmentUrl: string;
  /** 数据安全承诺书文件访问地址 */
  securityCommitmentUrl: string;
  /** 使用方其它文件（可选） */
  consumerOtherUrl?: string;
}

/**
 * 企业认证提交入参（POST /companyAuthApply）
 * 使用页面：EnterpriseEntityVerification/index.vue
 */
export interface CompanyAuthApplyPayload {
  /** 推荐人用户 ID，多个以英文逗号分隔 */
  referrerUserId?: string;
  businessLicenseUrl: string;
  /** 企业 Logo OSS ID */
  logo?: string;
  orgName: string;
  creditCode: string;
  orgType: string;
  businessTermStart?: string;
  businessTermEnd?: string;
  /** 营业期限是否长期有效：0 否 / 1 是；为 1 时可不传结束日 */
  businessTermLongTerm?: string;
  businessScope?: string;
  registeredAddress?: string;
  registeredCapital?: string;
  establishDate?: string;
  /** 行业分类 code */
  industryType?: string;
  legalRepCertFrontUrl: string;
  legalRepCertBackUrl: string;
  legalRepName: string;
  legalRepCertNo: string;
  legalRepPhone?: string;
  legalRepEmail?: string;
  legalRepAuthMethod: string;
  legalRepAuthLevel: string;
  /** 是否跳过使用方认证：0 否 / 1 是 */
  consumerSkip: string;
  consumerTradeUrl?: string;
  consumerSecurityUrl?: string;
  /** 使用方其它文件（可选） */
  consumerOtherUrl?: string;
  /** 是否跳过提供方认证：0 否 / 1 是 */
  providerSkip: string;
  providerTradeUrl?: string;
  providerSecurityUrl?: string;
  /** 提供方其它文件（可选） */
  providerOtherUrl?: string;
  /** 是否跳过服务商认证：0 否 / 1 是 */
  serviceSkip: string;
  /** 服务商类型（字典 dt_service_type；多选时逗号拼接；未勾选服务商身份时不传） */
  dtServiceType?: string;
  serviceCapabilityUrl?: string;
  serviceCreditUrl?: string;
  serviceOtherUrl?: string;
  /** 企业简介 */
  companyText?: string;
}

/**
 * 企业信息补充提交入参（POST /companyAuthApply/supplyAuthInfo）
 * 对齐企业主体注册接口入参（主体信息+推荐人+身份材料），额外携带申请主键 applyId
 * 使用页面：EnterpriseEntityVerification/index.vue（补充模式分支）
 */
export interface CompanyAuthSupplyInfoPayload extends CompanyAuthApplyPayload {
  /** 申请主表主键（query applyId 优先，companyApply.applyId 兜底） */
  applyId: string | number;
  /** 行业小类 code（级联末级，与 industryType 同传末级 code） */
  industryTypeSmall?: string;
}

/**
 * 认证提交响应
 * 使用页面：个人/企业认证提交成功后跳转审批页
 */
export interface VerificationSubmitVO {
  /** 认证申请单 ID */
  applicationId: string | number;
  /** 提交时间 */
  submitTime: string;
}

/**
 * 审批流程节点状态（GET /personAuthApply/mine → progress.nodes）
 */
export type AuthFlowNodeStatus = 'done' | 'processing' | 'pending' | 'waiting' | 'back' | string;

/**
 * 审批流程节点
 * 使用页面：approvalStatus、ConnectorRegisterProgress、ProgressSteps
 */
export interface AuthApprovalProgressNodeVO {
  nodeName: string;
  nodeCode: string | null;
  status: AuthFlowNodeStatus;
  statusText: string;
  finishTime: string | null;
  approver: string | null;
  approverText: string | null;
  message: string | null;
  customNode: boolean;
}

/**
 * 审批流程进度
 */
export interface AuthApprovalProgressVO {
  instanceId: string;
  flowStatus: string;
  flowText: string;
  nodes: AuthApprovalProgressNodeVO[];
}

/**
 * 个人认证申请详情
 */
export interface PersonAuthApplyDetailVO {
  applyId: string;
  applyNo: string | null;
  userId: string;
  subjectType: string | null;
  /** 推荐人用户 ID，多个以英文逗号分隔 */
  referrerUserId?: string;
  certType: string;
  certFrontUrl: string;
  certBackUrl: string;
  realName: string;
  certNo: string;
  phonenumber: string;
  certValidStart?: string;
  certValidEnd?: string;
  /** 是否长期有效（0否 1是；兼容数字 1） */
  certValidLongTerm?: string | number;
  contactAddress?: string;
  email?: string;
  authMethod: string;
  businessIdentity?: string;
  tradeCommitmentUrl: string;
  securityCommitmentUrl: string;
  /** 使用方其它文件 */
  consumerOtherUrl?: string;
  authStatus: string;
  flowInstanceId?: string;
  submitTime: string;
  approveBy?: string | null;
  approveTime?: string | null;
  approveRemark?: string | null;
  approveNodeName?: string | null;
  processNodeCode?: string | null;
  remark?: string | null;
  approveType?: string;
}

/**
 * 当前登录人个人认证审批进度（GET /personAuthApply/mine）
 * 使用页面：approvalStatus/index.vue
 */
export interface PersonAuthApplyMineVO {
  businessId: string | number;
  subjectCategory: string;
  hasApply: boolean;
  statusTitle: string;
  statusSubtitle: string;
  personApply: PersonAuthApplyDetailVO | null;
  companyApply: unknown | null;
  progress: AuthApprovalProgressVO | null;
}

/**
 * 撤销个人认证申请入参
 * POST /personAuthApply/withdraw
 */
export interface PersonAuthWithdrawPayload {
  businessId: string | number;
  /** 撤回原因，选填 */
  message?: string;
}

/**
 * 模版下载类型
 */
export type VerificationTemplateType = 'guide' | 'explanation';

/**
 * 官网业务模版 configFileType（GET /dataTradeWebsite/templates）
 * 1 交付方式说明 / 2 使用方认证指南 / 3 提供方认证指南 / 4 服务商认证指南；个人认证与使用方共用 2
 */
export type DataTradeWebsiteGuideConfigFileType = 2 | 3 | 4;

/**
 * 官网协议文件 configFileType（GET /dataTradeWebsite/agreements）
 * 1 用户服务协议 / 2 数据产品交易协议
 */
export type DataTradeWebsiteAgreementConfigFileType = 1 | 2;

/**
 * 官网模版 / 协议列表查询入参
 * templates → 认证指南等；agreements → 用户服务协议等
 */
export interface DataTradeWebsiteTemplateQuery {
  /** 启用状态：1 已启用 */
  status?: number;
  /** 配置文件类型（含义随接口不同，见上方类型说明） */
  configFileType?: DataTradeWebsiteGuideConfigFileType | DataTradeWebsiteAgreementConfigFileType | number;
}

/**
 * 官网模版 / 协议配置项 VO（templates、agreements 返回结构对齐）
 */
export interface DataTradeWebsiteTemplateVO {
  fileConfigId?: string;
  configType?: number;
  configFileType?: number | string;
  ossId?: string;
  fileName?: string;
  ossIdFileName?: string;
  ossIdFileUrl?: string;
  status?: number;
  file?: {
    ossId?: string;
    name?: string;
  };
}
