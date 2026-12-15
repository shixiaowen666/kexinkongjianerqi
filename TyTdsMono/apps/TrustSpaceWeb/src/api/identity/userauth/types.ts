/**
 * 标题：      types.ts
 * 功能：      用户认证管理 - 类型定义
 * 说明：      定义用户认证管理相关的接口类型
 * 当前版本：  1.1
 * 创建信息：  Created by 李杰 2026-07-03
 * 修改记录：
 * 修改人：    沈鑫
 *   -  2026-10-27：新增批量审批入参 AuthAuditBatchHandleBo / AuthAuditBatchHandleItem（applyId 用字符串传递避免大整数精度丢失）
 */

/**
 * 批量审批办理项（AuthAuditBatchHandleBo.Item）
 */
export interface AuthAuditBatchHandleItem {
  /** 申请主键（大整数，用字符串传递避免精度丢失） */
  applyId: string | number;
  /** 主体类别：0个人 / 1企业 */
  subjectCategory: string;
}

/**
 * 用户认证批量审批入参
 * POST /basic-support/authAudit/batch-audit
 */
export interface AuthAuditBatchHandleBo {
  /** 待办理记录 */
  items: AuthAuditBatchHandleItem[];
  /** 是否同意：true 通过 / false 驳回 */
  approved: boolean;
  /** 审批意见，驳回时必填 */
  message?: string;
}

/**
 * 查询参数
 */
export interface UserAuthQuery {
  /** 审核单号 */
  approveNo?: string;
  /** 法人或其他组织名称/证件号(模糊) */
  keyword?: string;
  /** 审核状态: waiting待审批 / finish审批通过 / back审批驳回 */
  authStatus?: string;
  /** 主体类别: 0个人 / 1企业 */
  subjectCategory?: string;
  /** 所属行业(仅企业有效) */
  industryType?: string;
  /** 申请类型: 0注册 / 1更新 / 2注销 */
  approveType?: string;
  /** 注册时间起始 yyyy-MM-dd HH:mm:ss */
  beginSubmitTime?: string;
  /** 注册时间结束 yyyy-MM-dd HH:mm:ss */
  endSubmitTime?: string;
  /** 分页大小 */
  pageSize?: number;
  /** 当前页数 */
  pageNum?: number;
  /** 排序列 */
  orderByColumn?: string;
  /** 排序方向: desc / asc */
  isAsc?: string;
}

/**
 * 列表数据项
 */
export interface UserAuthVo {
  /** 当前登录人是否可审批 */
  canAudit: boolean;
  /** 当前登录人是否可重新提交 */
  canSubmit: boolean;
  /** 当前用户待办任务ID */
  currentTaskId?: number;
  /** 申请主键 */
  applyId: number;
  /** 审核单号 */
  approveNo?: string;
  /** 主体类别: 0个人 / 1企业 */
  subjectCategory: string;
  /** 展示名称(个人姓名/企业名称) */
  displayName: string;
  /** 证件号 */
  certNo: string;
  /** 业务身份 */
  businessIdentity?: string;
  /** 申请/提交时间 */
  submitTime: string;
  /** 申请类型中文 */
  approveType: string;
  /** 审核状态字典值（wf_business_status） */
  authStatus: string;
  /** 所属行业领域 */
  industryType?: string;
  /** 手机号 */
  phonenumber: string;
  /** 电子邮箱 */
  email: string;
  /** 申请人用户ID */
  userId: number;
  /** 工作流实例ID */
  flowInstanceId: number;
  /** 是否已核验: 0否 / 1是 */
  verification: string;
  /** 是否已开通身份: 0否 / 1是 */
  identityOpen?: string;
}

/**
 * 个人认证申请详情
 */
export interface PersonAuthApplyVo {
  /** 申请主键 */
  applyId: number;
  /** 申请人用户ID */
  userId: number;
  /** 主体类型: 0个人 / 1企业 */
  subjectType: string;
  /** 推荐人用户ID */
  referrerUserId?: number;
  /** 证件类型 */
  certType: string;
  /** 证件人像面URL */
  certFrontUrl: string;
  /** 证件国徽面URL */
  certBackUrl: string;
  /** 真实姓名 */
  realName: string;
  /** 证件号码 */
  certNo: string;
  /** 手机号 */
  phonenumber: string;
  /** 证件有效期开始 */
  certValidStart: string;
  /** 证件有效期结束 */
  certValidEnd: string;
  /** 证件有效期是否长期：0 否 / 1 是 */
  certValidLongTerm?: string;
  /** 联系地址 */
  contactAddress: string;
  /** 电子邮箱 */
  email: string;
  /** 个人认证方式 */
  authMethod: string;
  /** 数据交易承诺函URL */
  tradeCommitmentUrl: string;
  /** 数据安全承诺书URL */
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
  /** 申请类型: 0注册 / 1更新 / 2注销 */
  approveType: string;
  /** 推荐人姓名 */
  referrerUserName?: string;
  /** 主体身份标识 */
  identityId?: string;
  /** 证件人像面文件名 */
  certFrontUrlFileName?: string;
  /** 证件国徽面文件名 */
  certBackUrlFileName?: string;
  /** 可信身份凭证 ossId */
  trustedCredentialOssId?: string;
  /** 可信身份凭证文件名 */
  trustedCredentialFileName?: string;
}

/**
 * 企业认证申请详情
 */
export interface CompanyAuthApplyVo {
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
  /** 法定代表人证件国徽面 */
  legalRepCertBackUrl: string;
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
  /** 使用方是否暂不认证: 0否 / 1是 */
  consumerSkip?: string;
  /** 数据交易承诺函-使用方 */
  consumerTradeUrl?: string;
  /** 数据安全承诺书-使用方 */
  consumerSecurityUrl?: string;
  /** 使用方单独认证流程实例ID */
  consumerFlowInstanceId?: number;
  /** 使用方是否已认证: 0否 / 1是 */
  consumerCertified?: string;
  /** 提供方是否暂不认证: 0否 / 1是 */
  providerSkip?: string;
  /** 数据交易承诺函-提供方 */
  providerTradeUrl?: string;
  /** 数据安全承诺书-提供方 */
  providerSecurityUrl?: string;
  /** 提供方单独认证流程实例ID */
  providerFlowInstanceId?: number;
  /** 提供方是否已认证: 0否 / 1是 */
  providerCertified?: string;
  /** 服务商是否暂不认证: 0否 / 1是 */
  serviceSkip?: string;
  /** 数据服务能力证明文件 */
  serviceCapabilityUrl?: string;
  /** 信用证明文件 */
  serviceCreditUrl?: string;
  /** 其他文件 */
  serviceOtherUrl?: string;
  /** 服务商单独认证流程实例ID */
  serviceFlowInstanceId?: number;
  /** 服务商是否已认证: 0否 / 1是 */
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
  /** 申请类型: 0注册 / 1更新 / 2注销 */
  approveType: string;
  /** 推荐人姓名 */
  referrerUserName?: string;
  /** 主体身份标识 */
  identityId?: string;
  /** 营业执照文件名 */
  businessLicenseUrlFileName?: string;
  /** 法定代表人证件人像面文件名 */
  legalRepCertFrontUrlFileName?: string;
  /** 法定代表人证件国徽面文件名 */
  legalRepCertBackUrlFileName?: string;
  /** 可信身份凭证 ossId */
  trustedCredentialOssId?: string;
  /** 可信身份凭证文件名 */
  trustedCredentialFileName?: string;
}

/**
 * 工作流审批节点
 */
export interface WorkflowProgressNode {
  /** 节点名称 */
  nodeName: string;
  /** 节点编码 */
  nodeCode: string;
  /** 展示状态: done / processing / pending */
  status: string;
  /** 展示状态中文 */
  statusText: string;
  /** 完成/处理时间 */
  finishTime?: string;
  /** 审批人用户ID */
  approver?: string;
  /** 审批人展示文案 */
  approverText?: string;
  /** 审批意见 */
  message?: string;
  /** 是否业务自定义节点 */
  customNode?: boolean;
}

/**
 * 工作流审批进度
 */
export interface WorkflowProgressResult {
  /** 流程实例ID */
  instanceId: number;
  /** 流程/业务整体状态 */
  flowStatus: string;
  /** 流程/业务整体状态中文 */
  flowText: string;
  /** 审批进度节点 */
  nodes: WorkflowProgressNode[];
}

/**
 * 用户认证详情
 */
export interface UserAuthDetailVo {
  /** 申请主键 */
  applyId: number;
  /** 主体类别: 0个人 / 1企业 */
  subjectCategory: string;
  /** 展示名称 */
  displayName: string;
  /** 审核状态字典值（wf_business_status） */
  authStatus: string;
  /** 申请类型中文 */
  approveType: string;
  /** 当前待办任务ID */
  currentTaskId?: number;
  /** 是否可审批 */
  canAudit: boolean;
  /** 个人认证申请详情 */
  personApply?: PersonAuthApplyVo;
  /** 企业认证申请详情（接口实际返回字段） */
  companyApply?: CompanyAuthApplyVo;
  /** 企业认证申请详情（兼容部分接口返回字段） */
  companyApplyVo?: CompanyAuthApplyVo;
  /** 审核记录(工作流节点时间线) */
  auditRecords?: WorkflowProgressResult;
  /** 已持有的业务身份认证列表 */
  heldIdentities?: BusinessIdentityItem[];
  /** 待开通的业务身份认证列表 */
  pendingIdentities?: BusinessIdentityItem[];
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
 * 审批操作表单
 */
export interface UserAuthHandleForm {
  /** 申请主键(支持字符串以处理大整数) */
  applyId: number | string;
  /** 主体类别: 0个人 / 1企业 */
  subjectCategory: string;
  /** 工作流待办任务ID(可选,支持字符串以处理大整数) */
  taskId?: number | string;
  /** 办理意见(通过可选,驳回必填) */
  message?: string;
}

/**
 * 个人二要素核验请求(阿里云) - 接口 ID 523911002
 */
export interface UserVerifyRequest {
  /** 姓名 */
  name: string;
  /** 身份证号 */
  idCard: string;
}

/**
 * 企业四要素核验请求(阿里云) - 接口 ID 523911457
 */
export interface CompanyVerifyRequest {
  /** 企业名称 */
  orgName: string;
  /** 统一社会信用代码 */
  creditCode: string;
  /** 法定代表人姓名 */
  legalRepName: string;
  /** 法定代表人证件号 */
  legalRepCertNo: string;
  /** 用户授权(必传 true) */
  userAuthorization: boolean;
}

/**
 * 个人二要素核验 data
 */
export interface UserVerifyData {
  /** 是否一致 */
  consistent: boolean;
  /** 业务结果码 */
  resultCode?: string;
  /** 结果消息 */
  message?: string;
  /** 请求 ID */
  requestId?: string;
}

/**
 * 企业四要素核验 data
 */
export interface CompanyVerifyData {
  /** 是否一致 */
  verified: boolean;
  /** 业务结果码 */
  bizCode?: string;
  /** 结果消息 */
  message?: string;
  /** 不一致字段列表 */
  inconsistentFields?: string[];
  /** 企业状态码 */
  enterpriseStatusCode?: string;
  /** 企业状态(如:在营) */
  enterpriseStatus?: string;
  /** 营业期限 */
  openTime?: string;
  /** 商户业务 ID */
  merchantBizId?: string;
  /** 请求 ID */
  requestId?: string;
}

/**
 * 个人二要素核验响应(统一信封 code/msg/data)
 */
export interface UserVerifyResponse {
  code: number;
  msg?: string;
  data?: UserVerifyData;
}

/**
 * 企业四要素核验响应(统一信封 code/msg/data)
 */
export interface CompanyVerifyResponse {
  code: number;
  msg?: string;
  data?: CompanyVerifyData;
}
