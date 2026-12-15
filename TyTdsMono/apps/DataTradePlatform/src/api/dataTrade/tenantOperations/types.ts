/** 分页查询参数 */
export interface TenantOperationListQuery {
  /** 租户名称（org_name 模糊） */
  orgName?: string;
  /** 主体类型：0-个人，1-法人或其他组织 */
  subjectType?: string;
  /** 租户状态：draft-草稿，waiting-待审核，finish-已完成，back-已退回，cancel-已撤销，invalid-已作废，termination-已终止 */
  authStatus?: string;
  /** 业务身份状态：0-停用，1-启用 */
  bizStatus?: string;
  /** 入驻起始时间 */
  beginSubmitTime?: string;
  /** 入驻结束时间 */
  endSubmitTime?: string;
  /** 分页大小 */
  pageSize?: number;
  /** 当前页数 */
  pageNum?: number;
  /** 排序列 */
  orderByColumn?: string;
  /** 排序方向：desc 或 asc */
  isAsc?: string;
}

/** 租户运营列表项 */
export interface TenantOperationListVo {
  /** 租户 ID */
  tenantId: number;
  /** 租户名称 */
  tenantName: string;
  /** 用户类型 */
  userType: string;
  /** 联系人 */
  contactName: string;
  /** 联系电话 */
  contactPhone: string;
  /** 用户数量 */
  userCount: number;
  /** 认证状态 */
  authStatus: string;
  /** 业务身份状态 */
  bizStatus?: string;
  /** 业务身份状态名称 */
  bizStatusName?: string;
  /** 用户业务身份状态列表，逗号分隔 */
  businessIdentityStatus?: string;
  /** 入驻时间 */
  submitTime: string;
  /** 主体身份 ID */
  identityId: string;
  /** 主体类型：0-个人，1-法人或其他组织 */
  subjectType: string;
  /** 主体类型名称 */
  subjectTypeName: string;
}

/** 分页列表响应 */
export interface TenantOperationListResponse {
  /** 总记录数 */
  total: number;
  /** 当前页数据 */
  rows: TenantOperationListVo[];
  /** 响应码 */
  code: number;
  /** 响应消息 */
  msg: string;
}

/** 租户详情查询参数 */
export interface TenantOperationDetailQuery {
  /** 租户申请主键 */
  tenantId: number | string;
}

/** 个人认证申请详情 */
export interface TenantOperationFileItem {
  /** 文件 OSS ID */
  ossId: string | number;
  /** 文件名称 */
  fileName: string;
  /** 文件预览地址 */
  fileUrl: string;
}

/** 个人认证申请详情 */
export interface DtPersonAuthApplyVo {
  /** 申请主键 */
  applyId: number;
  /** 用户 ID */
  userId: number;
  /** 主体类型 */
  subjectType: string;
  /** 推荐人用户 ID */
  referrerUserId: number;
  /** 推荐人用户名 */
  referrerUserName: string;
  /** 证件类型 */
  certType: string;
  /** 证件正面地址 */
  certFrontUrl: string;
  /** 证件背面地址 */
  certBackUrl: string;
  /** 证件正面文件列表 */
  certFrontUrlList?: TenantOperationFileItem[];
  /** 证件背面文件列表 */
  certBackUrlList?: TenantOperationFileItem[];
  /** 真实姓名 */
  realName: string;
  /** 证件号码 */
  certNo: string;
  /** 手机号 */
  phonenumber: string;
  /** 证件有效期开始时间 */
  certValidStart: string;
  /** 证件有效期结束时间 */
  certValidEnd: string;
  /** 证件是否长期有效 */
  certValidLongTerm: string;
  /** 联系地址 */
  contactAddress: string;
  /** 邮箱 */
  email: string;
  /** 认证方式 */
  authMethod: string;
  /** 交易承诺书文件列表 */
  tradeCommitmentUrlList?: TenantOperationFileItem[];
  /** 安全承诺书文件列表 */
  securityCommitmentUrlList?: TenantOperationFileItem[];
  /** 认证状态 */
  authStatus: string;
  /** 工作流实例 ID */
  flowInstanceId: number;
  /** 提交时间 */
  submitTime: string;
  /** 审核人 */
  approveBy: number;
  /** 审核时间 */
  approveTime: string;
  /** 审核备注 */
  approveRemark: string;
  /** 审核编号 */
  approveNo: string;
  /** 审核节点名称 */
  approveNodeName: string;
  /** 流程节点编码 */
  processNodeCode: string;
  /** 备注 */
  remark: string;
  /** 审核类型 */
  approveType: string;
  /** 主体身份 ID */
  identityId: string;
  /** 用户类型 */
  userType: string;
  /** 可信身份文本 */
  certText: string;
  /** 公钥 */
  publicKey: string;
  /** 私钥 */
  privateKey: string;
  /** 已签发证书 */
  issuedCert: string;
}

/** 企业认证申请详情 */
export interface DtCompanyAuthApplyVo {
  /** 申请主键 */
  applyId: number;
  /** 用户 ID */
  userId: number;
  /** 推荐人用户 ID */
  referrerUserId: number;
  /** 推荐人用户名 */
  referrerUserName: string;
  /** 主体类型 */
  subjectType: string;
  /** 营业执照文件列表 */
  businessLicenseUrlList?: TenantOperationFileItem[];
  /** 组织名称 */
  orgName: string;
  /** 统一社会信用代码 */
  creditCode: string;
  /** 组织类型 */
  orgType: string;
  /** 营业期限开始时间 */
  businessTermStart: string;
  /** 营业期限结束时间 */
  businessTermEnd: string;
  /** 是否长期有效 */
  businessTermLongTerm: string;
  /** 经营范围 */
  businessScope: string;
  /** 注册地址 */
  registeredAddress: string;
  /** 注册资本 */
  registeredCapital: string;
  /** 成立日期 */
  establishDate: string;
  /** 行业类型 */
  industryType: string;
  /** 行业小类 */
  industryTypeSmall: string;
  /** 企业文本 */
  companyText: string;
  /** 法定代表人证件正面文件列表 */
  legalRepCertFrontUrlList?: TenantOperationFileItem[];
  /** 法定代表人证件背面文件列表 */
  legalRepCertBackUrlList?: TenantOperationFileItem[];
  /** 法定代表人姓名 */
  legalRepName: string;
  /** 法定代表人证件号码 */
  legalRepCertNo: string;
  /** 法定代表人手机号 */
  legalRepPhone: string;
  /** 法定代表人邮箱 */
  legalRepEmail: string;
  /** 法定代表人认证方式 */
  legalRepAuthMethod: string;
  /** 法定代表人认证等级 */
  legalRepAuthLevel: string;
  /** 消费方是否跳过认证 */
  consumerSkip: string;
  /** 消费方交易承诺书文件列表 */
  consumerTradeUrlList?: TenantOperationFileItem[];
  /** 消费方安全承诺书文件列表 */
  consumerSecurityUrlList?: TenantOperationFileItem[];
  /** 消费方工作流实例 ID */
  consumerFlowInstanceId: number;
  /** 消费方是否认证 */
  consumerCertified: string;
  /** 提供方是否跳过认证 */
  providerSkip: string;
  /** 提供方交易承诺书文件列表 */
  providerTradeUrlList?: TenantOperationFileItem[];
  /** 提供方安全承诺书文件列表 */
  providerSecurityUrlList?: TenantOperationFileItem[];
  /** 提供方工作流实例 ID */
  providerFlowInstanceId: number;
  /** 提供方是否认证 */
  providerCertified: string;
  /** 服务方是否跳过认证 */
  serviceSkip: string;
  /** 数据服务类型 */
  dtServiceType: string;
  /** 服务能力证明文件列表 */
  serviceCapabilityUrlList?: TenantOperationFileItem[];
  /** 服务信用证明文件列表 */
  serviceCreditUrlList?: TenantOperationFileItem[];
  /** 服务其他材料文件列表 */
  serviceOtherUrlList?: TenantOperationFileItem[];
  /** 服务方工作流实例 ID */
  serviceFlowInstanceId: number;
  /** 服务方是否认证 */
  serviceCertified: string;
  /** 认证状态 */
  authStatus: string;
  /** 工作流实例 ID */
  flowInstanceId: number;
  /** 审核编号 */
  approveNo: string;
  /** 提交时间 */
  submitTime: string;
  /** 流程节点编码 */
  processNodeCode: string;
  /** 备注 */
  remark: string;
  /** 审核类型 */
  approveType: string;
  /** 主体身份 ID */
  identityId: string;
  /** 用户类型 */
  userType: string;
  /** 可信身份文本 */
  certText: string;
  /** 公钥 */
  publicKey: string;
  /** 私钥 */
  privateKey: string;
  /** 已签发证书 */
  issuedCert: string;
}

/** 租户详情 */
export interface TenantOperationDetailVo {
  /** 租户 ID */
  tenantId: number;
  /** 主体类别 */
  subjectCategory: string;
  /** 展示名称 */
  displayName: string;
  /** 证件号码 */
  certNo: string;
  /** 主体身份 ID */
  identityId: string;
  /** 可信身份文本 */
  certText: string;
  /** 提交时间 */
  submitTime: string;
  /** 状态 */
  status: string;
  /** 个人认证申请 */
  personApply?: DtPersonAuthApplyVo;
  /** 企业认证申请 */
  companyApply?: DtCompanyAuthApplyVo;
  /** 用户业务身份及启停状态，部分后端版本会在详情中返回 */
  businessIdentityList?: TenantBusinessIdentityVo[];
}

/** 租户业务身份状态 */
export interface TenantBusinessIdentityVo {
  /** 角色 ID */
  roleId?: number | string;
  /** 业务身份类型：consumer / provider / service */
  identityType?: string;
  /** 业务身份名称 */
  identityName?: string;
  /** 状态：0 启用，1 停用 */
  status?: string;
}

/** 租户编辑请求参数 */
export interface TenantEditBO {
  /** 租户 ID */
  tenantId: number | string;
  /** 推荐人用户 ID 集合；空数组清空推荐人，不传保持不变 */
  referrerUserIds?: Array<number | string>;
  /** 业务身份状态修改参数 */
  businessIdentityList?: Array<{
    roleId?: number | string;
    identityType: string;
    status: string;
  }>;
}

/** 租户运营推荐人选项 */
export interface TenantOperationCustomerManagerVO {
  /** 用户 ID */
  userId: number | string;
  /** 用户昵称 */
  nickName?: string;
  /** 用户名 */
  userName?: string;
}

/** 租户运营推荐人响应 */
export interface TenantOperationCustomerManagerResponse {
  code: number;
  msg: string;
  data?: TenantOperationCustomerManagerVO[];
}

/** 租户详情响应 */
export interface TenantOperationDetailResponse {
  /** 响应码 */
  code: number;
  /** 响应消息 */
  msg: string;
  /** 租户详情 */
  data: TenantOperationDetailVo;
}

/** 用户列表查询参数 */
export interface TenantUserListQuery {
  /** 主体身份 ID */
  identityId: string;
  /** 用户名称模糊搜索 */
  userName?: string;
  /** 角色 */
  roleType?: string;
  /** 账号状态 */
  status?: string;
  /** 分页大小 */
  pageSize?: number;
  /** 当前页数 */
  pageNum?: number;
  /** 排序列 */
  orderByColumn?: string;
  /** 排序方向：desc 或 asc */
  isAsc?: string;
}

/** 租户用户列表项 */
export interface TenantUserListVo {
  /** 用户 ID */
  userId: number;
  /** 用户展示名称 */
  displayName: string;
  /** 证件号码 */
  certNo: string;
  /** 主体身份 ID */
  identityId: string;
  /** 注册时间 */
  registerTime: string;
  /** 账号状态 */
  status: string;
  /** 最后登录时间 */
  loginDate: string;
  /** 主体类别 */
  subjectCategory: string;
  /** 行业类型 */
  industryType: string;
  /** 数据交易服务类型 */
  dtServiceType: string;
  /** 手机号 */
  phonenumber: string;
  /** 邮箱 */
  email: string;
  /** 创建时间 */
  createTime: string;
}

/** 用户列表响应 */
export interface TenantUserListResponse {
  /** 总记录数 */
  total: number;
  /** 当前页数据 */
  rows: TenantUserListVo[];
  /** 响应码 */
  code: number;
  /** 响应消息 */
  msg: string;
}

/** 修改用户状态请求参数 */
export interface TenantUserStatusQuery {
  /** 用户 ID */
  userId: number;
}

/** 编辑用户请求参数 */
export interface TenantUserEditDto {
  /** 用户 ID */
  userId: number;
  /** 用户昵称 */
  nickName: string;
  /** 手机号 */
  phonenumber: string;
  /** 邮箱 */
  email: string;
  /** 角色键集合 */
  roleKeys: string[];
  /** 账号状态：0-启用，1-停用 */
  status: string;
}

/** 布尔响应 */
export interface RBoolean {
  /** 响应码 */
  code: number;
  /** 响应消息 */
  msg: string;
  /** 操作结果 */
  data: boolean;
}

/** 空响应 */
export interface RVoid {
  /** 响应码 */
  code: number;
  /** 响应消息 */
  msg: string;
  /** 响应数据 */
  data: null;
}
