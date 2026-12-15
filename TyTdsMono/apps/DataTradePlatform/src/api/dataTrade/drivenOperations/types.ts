/**
 * 标题：      drivenOperations/types.ts
 * 功能：      数商运营相关接口类型定义
 * 说明：      包含数商运营接口入参、出参类型
 * 当前版本：   1.0
 * 开发信息：   Created by anran 2026-08-05
 */

/**
 * 数商运营列表查询参数
 */
export interface DrivenOperationListQuery {
  /** 主体名称 */
  orgName?: string;
  /** 统一社会信用代码 */
  socialCreditCode?: string;
  /** 主体类型：0个人 /1法人或其他组织 */
  subjectType?: string;
  /** 审核状态 */
  authStatus?: string;
  /** 业务身份状态 */
  bizStatus?: string;
  /** 是否推荐 */
  isRecommend?: number | string;
  /** 入驻开始时间 */
  startDate?: string;
  /** 入驻结束时间 */
  endDate?: string;
  /** 数商用户ID集合（用于过滤） */
  merchantUserIds?: Array<number | string>;
  /** 分页大小 */
  pageSize?: number;
  /** 当前页数 */
  pageNum?: number;
  /** 排序列 */
  orderByColumn?: string;
  /** 排序的方向desc或者asc */
  isAsc?: string;
}

/**
 * 数商运营列表项
 */
export interface MerchantBizVO {
  /** 数商ID */
  id?: number | string;
  /** 主体名称 */
  name?: string;
  /** 统一社会信用代码 */
  socialCreditCode?: string;
  /** 主体类型：0个人 /1法人或其他组织 */
  subjectType?: string;
  /** 标签 */
  tag?: string;
  /** 联系人 */
  contactName?: string;
  /** 联系电话 */
  contactPhone?: string;
  /** 审核状态 */
  status?: string;
  /** 业务身份状态（逗号分隔的身份状态名称） */
  businessIdentityStatus?: string;
  /** 兼容旧接口：业务身份状态名称 */
  bizStatusName?: string;
  /** 是否推荐：是/否 */
  isRecommend?: string | number;
  /** 是否推荐名称 */
  isRecommendName?: string;
  /** 提交时间 */
  submitTime?: string;
}

/**
 * 个人认证详情
 */
export interface DtPersonAuthApplyVo {
  /** 申请主键 */
  applyId?: number;
  /** 申请人用户ID */
  userId?: number;
  /** 主体类型：0个人 1公司 */
  subjectType?: string;
  /** 推荐人用户ID */
  referrerUserId?: string;
  /** 推荐人昵称 */
  referrerUserName?: string;
  /** 证件类型 */
  certType?: string;
  /** 证件人像面 */
  certFrontUrl?: string;
  /** 证件国徽面 */
  certBackUrl?: string;
  /** 真实姓名 */
  realName?: string;
  /** 证件号码 */
  certNo?: string;
  /** 手机号 */
  phonenumber?: string;
  /** 证件有效期开始日期 */
  certValidStart?: string;
  /** 证件有效期结束日期 */
  certValidEnd?: string;
  /** 证件是否长期有效：0否 1是 */
  certValidLongTerm?: string;
  /** 联系地址 */
  contactAddress?: string;
  /** 电子邮箱 */
  email?: string;
  /** 个人认证方式 */
  authMethod?: string;
  /** 数据交易承诺函 */
  tradeCommitmentUrl?: string;
  /** 数据安全承诺书 */
  securityCommitmentUrl?: string;
  /** 认证状态 */
  authStatus?: string;
  /** 工作流实例ID */
  flowInstanceId?: number;
  /** 提交认证时间 */
  submitTime?: string;
  /** 审核人用户ID */
  approveBy?: number;
  /** 审核时间 */
  approveTime?: string;
  /** 审核意见/驳回原因 */
  approveRemark?: string;
  /** 审批编号 */
  approveNo?: string;
  /** 当前审批节点名称 */
  approveNodeName?: string;
  /** 当前审批节点编码 */
  processNodeCode?: string;
  /** 备注 */
  remark?: string;
  /** 申请类型：0注册 1更新 2注销 */
  approveType?: string;
  /** 身份标识 */
  identityId?: string;
  /** 身份状态：0不可用 1可用 */
  userType?: string;
  /** 注册时生成的CSR PEM */
  certText?: string;
  /** 公钥PEM */
  publicKey?: string;
  /** 私钥PEM */
  privateKey?: string;
  /** CA签发证书PEM */
  issuedCert?: string;
  /** 预留字段1 */
  data1?: string;
  /** 预留字段2 */
  data2?: string;
  /** 预留字段3 */
  data3?: string;
}

/**
 * 企业认证详情
 */
export interface DtCompanyAuthApplyVo {
  /** 申请主键 */
  applyId?: number;
  /** 申请人用户ID */
  userId?: number;
  /** 推荐人用户ID */
  referrerUserId?: string;
  /** 推荐人昵称 */
  referrerUserName?: string;
  /** 主体类型：0个人 1公司 */
  subjectType?: string;
  /** 营业执照 */
  businessLicenseUrl?: string;
  /** 法人或其他组织名称 */
  orgName?: string;
  /** 统一社会信用代码 */
  creditCode?: string;
  /** 法人或其他组织类型 */
  orgType?: string;
  /** 营业期限开始日期 */
  businessTermStart?: string;
  /** 营业期限结束日期 */
  businessTermEnd?: string;
  /** 营业期限是否长期有效 */
  businessTermLongTerm?: string;
  /** 经营范围 */
  businessScope?: string;
  /** 住所/注册地址 */
  registeredAddress?: string;
  /** 注册资本 */
  registeredCapital?: string;
  /** 成立日期 */
  establishDate?: string;
  /** 行业类型 */
  industryType?: string;
  /** 行业类型小类 */
  industryTypeSmall?: string;
  /** 企业介绍 */
  companyText?: string;
  /** 法定代表人证件人像面 */
  legalRepCertFrontUrl?: string;
  /** 法定代表人证件国徽面 */
  legalRepCertBackUrl?: string;
  /** 法定代表人或负责人姓名 */
  legalRepName?: string;
  /** 法定代表人或负责人证件号 */
  legalRepCertNo?: string;
  /** 法定代表人或负责人手机号 */
  legalRepPhone?: string;
  /** 法定代表人或负责人邮箱 */
  legalRepEmail?: string;
  /** 实名认证方式 */
  legalRepAuthMethod?: string;
  /** 实名等级 */
  legalRepAuthLevel?: string;
  /** 使用方是否暂不认证：0否 1是 */
  consumerSkip?: string;
  /** 数据交易承诺函-使用方 */
  consumerTradeUrl?: string;
  /** 数据安全承诺书-使用方 */
  consumerSecurityUrl?: string;
  /** 使用方认证流程实例ID */
  consumerFlowInstanceId?: number;
  /** 使用方是否已认证：0否 1是 */
  consumerCertified?: string;
  /** 提供方是否暂不认证：0否 1是 */
  providerSkip?: string;
  /** 数据交易承诺函-提供方 */
  providerTradeUrl?: string;
  /** 数据安全承诺书-提供方 */
  providerSecurityUrl?: string;
  /** 提供方认证流程实例ID */
  providerFlowInstanceId?: number;
  /** 提供方是否已认证：0否 1是 */
  providerCertified?: string;
  /** 服务商是否暂不认证：0否 1是 */
  serviceSkip?: string;
  /** 服务商类型 */
  dtServiceType?: string;
  /** 数据服务能力证明文件 */
  serviceCapabilityUrl?: string;
  /** 信用证明文件 */
  serviceCreditUrl?: string;
  /** 其他文件 */
  serviceOtherUrl?: string;
  /** 服务商认证流程实例ID */
  serviceFlowInstanceId?: number;
  /** 服务商是否已认证：0否 1是 */
  serviceCertified?: string;
  /** 主体认证总状态 */
  authStatus?: string;
  /** 主体认证总流程实例ID */
  flowInstanceId?: number;
  /** 审批编号 */
  approveNo?: string;
  /** 提交认证时间 */
  submitTime?: string;
  /** 当前审批节点编码 */
  processNodeCode?: string;
  /** 备注 */
  remark?: string;
  /** 申请类型：0注册 1更新 2注销 */
  approveType?: string;
  /** 身份标识 */
  identityId?: string;
  /** 身份状态：0不可用 1可用 */
  userType?: string;
  /** 注册时生成的CSR PEM */
  certText?: string;
  /** 公钥PEM */
  publicKey?: string;
  /** 私钥PEM */
  privateKey?: string;
  /** CA签发证书PEM */
  issuedCert?: string;
  /** 预留字段1 */
  data1?: string;
  /** 预留字段2 */
  data2?: string;
  /** 预留字段3 */
  data3?: string;
  /** 企业logo */
  logo?: string;
}

export interface DtBusinessIdentityVo {
  /** 业务身份主键 */
  businessIdentityId?: number | string;
  /** 用户ID */
  userId?: number | string;
  /** 角色ID */
  roleId?: number | string;
  /** 角色权限字符 */
  roleKey?: string;
  /** 业务身份类型 */
  identityType?: string;
  /** 业务身份名称 */
  identityName?: string;
  /** 状态：0启用 1停用 */
  status?: string;
}

/** 数商详情 */
export interface MerchantBizDetailVO {
  /** 租户ID */
  tenantId?: number;
  /** 主体类型：0个人 1企业 */
  subjectCategory?: string;
  /** 租户名称 */
  displayName?: string;
  /** 脱敏证件号 */
  certNo?: string;
  /** 主体身份标识 */
  identityId?: string;
  /** 入驻时间 */
  submitTime?: string;
  /** 账户状态 */
  status?: string;
  /** 个人认证详情 */
  personApply?: DtPersonAuthApplyVo;
  /** 企业认证详情 */
  companyApply?: DtCompanyAuthApplyVo;
  /** 数商标签列表 */
  tagList?: string[];
  /** 数商LOGO */
  logo?: string;
  /** 业务状态：0停用 1启用 */
  bizStatus?: string;
  /** 业务状态文本 */
  bizStatusText?: string;
  /** 是否推荐：0否 1是 */
  isRecommend?: string;
  /** 是否推荐名称 */
  isRecommendName?: string;
  /** 推荐人列表 */
  referrerList?: string[];
  /** 用户业务身份及启停状态 */
  businessIdentityList?: DtBusinessIdentityVo[];
  /** 认证等级 */
  authLevel?: string;
  /** 注册日期 */
  registeredDate?: string;
  /** 经营期限开始 */
  operateStartDate?: string;
  /** 经营期限结束 */
  operateEndDate?: string;
}

/**
 * 编辑数商请求参数
 */
export interface MerchantBizEditBO {
  /** 数商ID */
  merchantId: number | string;
  /** 标签 */
  tags?: string[];
  /** 推荐人用户ID集合 */
  referrerUserIds?: Array<number | string>;
  /** 业务身份列表更新参数 */
  businessIdentityList?: Array<Pick<DtBusinessIdentityVo, 'roleId' | 'identityType' | 'status'>>;
  /** 业务状态：0停用 1启用，兼容旧接口 */
  bizStatus?: string;
  /** 是否推荐：0否 1是 */
  isRecommend?: string;
}

/** 数商运营推荐人选项 */
export interface MerchantOperationCustomerManagerVO {
  /** 用户 ID */
  userId: number | string;
  /** 用户昵称 */
  nickName?: string;
  /** 用户名 */
  userName?: string;
}

/** 推荐人选项响应 */
export interface MerchantOperationCustomerManagerResponse {
  /** 消息状态码 */
  code: number;
  /** 消息内容 */
  msg: string;
  /** 推荐人列表 */
  data?: MerchantOperationCustomerManagerVO[];
}

/**
 * 数商运营列表响应
 */
export interface DrivenOperationListResponse {
  /** 总记录数 */
  total: number;
  /** 列表数据 */
  rows: MerchantBizVO[];
  /** 消息状态码 */
  code: number;
  /** 消息内容 */
  msg: string;
}

/**
 * 数商详情查询参数
 */
export interface MerchantBizDetailQuery {
  /** 数商ID(apply_id) */
  merchantId: number | string;
}

/** 数商详情响应 */
export interface MerchantBizDetailResponse {
  /** 消息状态码 */
  code: number;
  /** 消息内容 */
  msg: string;
  /** 数据对象 */
  data?: MerchantBizDetailVO;
}

/** 通用空数据响应 */
export interface RVoid {
  /** 消息状态码 */
  code: number;
  /** 消息内容 */
  msg: string;
  /** 数据对象 */
  data: null;
}
