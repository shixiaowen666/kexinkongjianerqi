/**
 * 标题:      types.ts
 * 功能:      用户信息管理 - 类型定义
 * 说明:      用户信息管理相关的TypeScript类型定义
 * 当前版本:  1.0
 * 开发信息:  Created by 李杰 2026-07-14
 */

/**
 * 用户信息管理查询参数
 */
export interface UserInfoQuery {
  /** 法人或其他组织名称/证件号(模糊查询) */
  keyword?: string;
  /** 账户状态(0正常, 1停用) */
  status?: string;
  /** 所属主体类型(0个人, 1企业, 不传查全部) */
  subjectCategory?: string;
  /** 所属行业领域(字典 dt_industry_type, 仅企业有效) */
  industryType?: string;
  /** 注册时间快捷筛选(7/30/90/180/365天，兼容旧版) */
  registerTimeRange?: number;
  /** 是否为经办人(0否, 1是) */
  isAgent?: string;
  /** 注册时间起始 yyyy-MM-dd HH:mm:ss */
  beginRegisterTime?: string;
  /** 注册时间结束 yyyy-MM-dd HH:mm:ss */
  endRegisterTime?: string;
  /** 当前页数 */
  pageNum?: number;
  /** 分页大小 */
  pageSize?: number;
  /** 排序列 */
  orderByColumn?: string;
  /** 排序方向(desc或asc) */
  isAsc?: string;
}
/**
 * 用户信息管理列表项
 */
export interface TradeUserManageVo {
  /** 用户ID */
  userId: number;
  /** 法人或其他组织名称(个人real_name/企业org_name) */
  displayName: string;
  /** 证件号(列表脱敏展示) */
  certNo: string;
  /** 主体身份标识 */
  identityId: string;
  /** 业务身份 */
  businessIdentity?: string;
  /** 注册时间 */
  registerTime: string;
  /** 账户状态(0正常, 1停用) */
  status: string;
  /** 最后登录时间 */
  loginDate: string;
  /** 所属主体类型(0个人, 1企业) */
  subjectCategory: string;
  /** 所属行业领域(字典 dt_industry_type, 个人为空) */
  industryType: string;
  /** 手机号 */
  phonenumber: string;
  /** 电子邮箱 */
  email: string;
  /** 是否为经办人(0否, 1是) */
  isAgent?: string | number;
}

/**
 * 个人认证申请详情
 */
export interface DtPersonAuthApplyVo {
  /** 申请主键 */
  applyId: number;
  /** 申请人用户ID */
  userId: number;
  /** 主体类型 */
  subjectType: string;
  /** 推荐人用户ID */
  referrerUserId?: number;
  /** 推荐人姓名 */
  referrerUserName?: string;
  /** 证件类型 */
  certType: string;
  /** 证件人像面文件地址 */
  certFrontUrl: string;
  /** 证件人像面文件名 */
  certFrontUrlFileName?: string;
  /** 证件国徽面文件地址 */
  certBackUrl: string;
  /** 证件国徽面文件名 */
  certBackUrlFileName?: string;
  /** 真实姓名 */
  realName: string;
  /** 证件号码 */
  certNo: string;
  /** 手机号 */
  phonenumber: string;
  /** 证件有效期开始日期 */
  certValidStart: string;
  /** 证件有效期结束日期 */
  certValidEnd: string;
  /** 证件有效期是否长期：0 否 / 1 是 */
  certValidLongTerm?: string;
  /** 联系地址 */
  contactAddress: string;
  /** 电子邮箱 */
  email: string;
  /** 个人认证方式 */
  authMethod: string;
  /** 数据交易承诺函文件地址 */
  tradeCommitmentUrl: string;
  /** 数据安全承诺书文件地址 */
  securityCommitmentUrl: string;
  /** 认证状态 */
  authStatus: string;
  /** 工作流实例ID */
  flowInstanceId: number;
  /** 提交认证时间 */
  submitTime: string;
  /** 基础信息提交时间 */
  basicSubmitTime?: string;
  /** 审核人用户ID */
  approveBy?: number;
  /** 审核时间 */
  approveTime?: string;
  /** 审核意见/驳回原因 */
  approveRemark?: string;
  /** 当前审批节点名称 */
  approveNodeName?: string;
  /** 当前审批节点编码 */
  processNodeCode?: string;
  /** 备注 */
  remark?: string;
  /** 申请类型(0注册, 1更新, 2注销) */
  approveType: string;
  /** 可信身份凭证 ossId */
  trustedCredentialOssId?: string;
  /** 可信身份凭证文件名 */
  trustedCredentialFileName?: string;
}

/**
 * 企业认证申请详情
 */
export interface DtCompanyAuthApplyVo {
  /** 申请主键 */
  applyId: number;
  /** 申请人用户ID */
  userId: number;
  /** 推荐人用户ID */
  referrerUserId?: number;
  /** 主体类型 */
  subjectType: string;
  /** 营业执照文件地址 */
  businessLicenseUrl: string;
  /** 营业执照文件名 */
  businessLicenseUrlFileName?: string;
  /** 法人或其他组织名称 */
  orgName: string;
  /** 统一社会信用代码 */
  creditCode: string;
  /** 法人或其他组织类型 */
  orgType: string;
  /** 营业期限开始日期 */
  businessTermStart: string;
  /** 营业期限结束日期 */
  businessTermEnd?: string;
  /** 营业期限是否长期 */
  businessTermLongTerm?: string;
  /** 经营范围 */
  businessScope: string;
  /** 住所/注册地址 */
  registeredAddress: string;
  /** 注册资本 */
  registeredCapital: string;
  /** 成立日期 */
  establishDate: string;
  /** 行业类型 */
  industryType: string;
  /** 法定代表人证件人像面 */
  legalRepCertFrontUrl: string;
  /** 法定代表人证件人像面文件名 */
  legalRepCertFrontUrlFileName?: string;
  /** 法定代表人证件国徽面 */
  legalRepCertBackUrl: string;
  /** 法定代表人证件国徽面文件名 */
  legalRepCertBackUrlFileName?: string;
  /** 法定代表人或负责人姓名 */
  legalRepName: string;
  /** 法定代表人或负责人证件号 */
  legalRepCertNo: string;
  /** 法定代表人或负责人手机号 */
  legalRepPhone: string;
  /** 法定代表人或负责人邮箱 */
  legalRepEmail: string;
  /** 实名认证方式 */
  legalRepAuthMethod: string;
  /** 实名等级 */
  legalRepAuthLevel: string;
  /** 使用方是否暂不认证(0否, 1是) */
  consumerSkip?: string;
  /** 数据交易承诺函-使用方 */
  consumerTradeUrl?: string;
  /** 数据安全承诺书-使用方 */
  consumerSecurityUrl?: string;
  /** 使用方单独认证流程实例ID */
  consumerFlowInstanceId?: number;
  /** 使用方是否已认证(0否, 1是) */
  consumerCertified?: string;
  /** 提供方是否暂不认证(0否, 1是) */
  providerSkip?: string;
  /** 数据交易承诺函-提供方 */
  providerTradeUrl?: string;
  /** 数据安全承诺书-提供方 */
  providerSecurityUrl?: string;
  /** 提供方单独认证流程实例ID */
  providerFlowInstanceId?: number;
  /** 提供方是否已认证(0否, 1是) */
  providerCertified?: string;
  /** 服务商是否暂不认证(0否, 1是) */
  serviceSkip?: string;
  /** 数据服务能力证明文件 */
  serviceCapabilityUrl?: string;
  /** 信用证明文件 */
  serviceCreditUrl?: string;
  /** 其他文件 */
  serviceOtherUrl?: string;
  /** 服务商单独认证流程实例ID */
  serviceFlowInstanceId?: number;
  /** 服务商是否已认证(0否, 1是) */
  serviceCertified?: string;
  /** 主体认证总状态 */
  authStatus: string;
  /** 主体认证总流程实例ID */
  flowInstanceId: number;
  /** 主体认证总流程提交时间 */
  submitTime: string;
  /** 基础信息提交时间 */
  basicSubmitTime?: string;
  /** 当前审批节点编码 */
  processNodeCode?: string;
  /** 备注 */
  remark?: string;
  /** 申请类型(0注册, 1更新, 2注销) */
  approveType: string;
  /** 可信身份凭证 ossId */
  trustedCredentialOssId?: string;
  /** 可信身份凭证文件名 */
  trustedCredentialFileName?: string;
  /** 推荐人姓名 */
  referrerUserName?: string;
}

/**
 * 经办企业信息
 */
export interface AgentCompanyInfoVo {
  /** 经办人主键 */
  agentId?: number | string;
  /** 经办企业名称 */
  companyName?: string;
  /** 经办企业身份标识 */
  companyIdentityId?: string;
  /** 经办时间 */
  agentTime?: string;
}

/**
 * 用户信息更新记录
 */
export interface UserInfoUpdateRecordVo {
  /** 更新内容 */
  updateDetails?: string[];
  /** 更新时间 */
  updateTime?: string;
}

/**
 * 用户信息详情
 */
export interface TradeUserManageDetailVo {
  /** 用户ID */
  userId: number;
  /** 所属主体类型(0个人, 1企业) */
  subjectCategory: string;
  /** 展示名称 */
  displayName: string;
  /** 证件号(脱敏) */
  certNo: string;
  /** 主体身份标识 */
  identityId: string;
  /** 注册时间 */
  registerTime: string;
  /** 账户状态(0正常, 1停用) */
  status: string;
  /** 最后登录时间 */
  loginDate: string;
  /** 手机号 */
  phonenumber: string;
  /** 电子邮箱 */
  email: string;
  /** 个人认证详情(subjectCategory=0) */
  personApply?: DtPersonAuthApplyVo;
  /** 企业认证详情(subjectCategory=1) */
  companyApply?: DtCompanyAuthApplyVo;
  /** 业务身份认证列表（已持有） */
  businessIdentities?: BusinessIdentityItem[];
  /** 经办企业列表 */
  agentCompanyList?: AgentCompanyInfoVo[];
  /** 更新记录列表 */
  updateRecordList?: UserInfoUpdateRecordVo[];
}

/**
 * 业务身份认证项
 */
export interface BusinessIdentityItem {
  /** 业务身份类型(consumer-数据使用方, provider-数据提供方, service-数据服务商) */
  identityType: string;
  /** 业务身份名称 */
  identityName: string;
  /** 服务商类型(字典 dt_service_type；仅数据服务商) */
  dtServiceType?: string;
  /** 是否已认证(0否, 1是) */
  certified: string;
  /** 数据交易承诺函ossId */
  tradeUrl?: string;
  /** 数据交易承诺函文件名 */
  tradeUrlFileName?: string;
  /** 数据安全承诺书ossId */
  securityUrl?: string;
  /** 数据安全承诺书文件名 */
  securityUrlFileName?: string;
  /** 数据服务能力证明文件ossId(仅服务商) */
  capabilityUrl?: string;
  /** 数据服务能力证明文件名(仅服务商) */
  capabilityUrlFileName?: string;
  /** 信用证明文件ossId(仅服务商) */
  creditUrl?: string;
  /** 信用证明文件名(仅服务商) */
  creditUrlFileName?: string;
  /** 其他文件ossId(仅服务商) */
  otherUrl?: string;
  /** 其他文件名(仅服务商) */
  otherUrlFileName?: string;
}

/**
 * 编辑用户信息表单
 */
export interface TradeUserEditBo {
  /** 用户ID */
  userId: number | string; // 支持大整数
  /** 主体类型(0个人, 1企业) */
  subjectCategory: string;
  /** 手机号 */
  phonenumber?: string;
  /** 电子邮箱 */
  email?: string;
  /** 法定代表人邮箱(仅企业可传) */
  legalRepEmail?: string;
  /** 推荐人用户ID(仅企业可传) */
  referrerUserId?: number | string;
  /** 联系地址(仅个人可传) */
  contactAddress?: string;
}

/**
 * 重置密码表单
 */
export interface TradeUserResetPwdBo {
  /** 用户ID */
  userId: number | string; // 支持大整数
  /** 新密码(明文,不传则使用系统默认初始密码) */
  password?: string;
}

/**
 * 客户经理下拉选项
 */
export interface CustomerManagerVo {
  /** 用户ID */
  userId: number;
  /** 用户昵称 */
  nickName: string;
  /** 用户账号 */
  userName: string;
  /** 手机号 */
  phone: string;
}
