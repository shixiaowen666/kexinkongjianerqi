/*
  标题：         types.ts
  功能：         身份审核API类型定义
  说明：         定义身份审核相关的接口类型
  当前版本：     1.0
  创建信息：     Created by 李杰 on 2026-06-18
  修改记录：
  修改人：        李杰
    -  2026-07-08：初始化类型定义
    -  2026-07-08：添加身份审核详情相关类型定义
    -  2026-07-08：修改详情参数类型，subjectCategory改为可选
    -  2026-07-08：修复类型定义，将部分必填字段改为可选
    -  2026-07-08：修复长整型精度丢失问题，applyId类型改为number | string
    -  2026-07-16：新增approveNo(审核单号)字段
  修改人：        郭旭东
    -  2026-09-14：列表身份状态补充 currentNodeName（字典 current_approval_node_type）
    -  2026-09-14：列表审核状态改取 authStatus（原总流程状态字段）
    -  2026-09-14：查询区审核状态筛选入参改为 authStatus
 */

/**
 * 审核状态枚举（字典 wf_business_status）
 */
export enum AuthStatus {
  WAITING = 'waiting', // 待审批
  FINISH = 'finish', // 审批通过
  BACK = 'back', // 审批驳回
  CANCEL = 'cancel' // 已撤销
}

/**
 * 申请类型枚举
 */
export enum ApproveType {
  REGISTER = '0', // 注册
  UPDATE = '1', // 更新
  CANCEL = '2' // 注销
}

/**
 * 主体类别枚举
 */
export enum SubjectCategory {
  PERSON = '0', // 个人
  COMPANY = '1' // 企业
}

/**
 * 注册/申请时间快捷筛选枚举
 */
export enum AuthAuditTimeRange {
  DAYS_7 = 7, // 近7天
  DAYS_30 = 30, // 近30天
  DAYS_90 = 90, // 近90天
  DAYS_180 = 180, // 近180天
  DAYS_365 = 365 // 近1年
}

/**
 * 身份审核列表查询参数
 */
export interface IdentityAuditQueryParams {
  approveNo?: string; // 审核单号
  keyword?: string; // 法人或其他组织名称/证件号（模糊查询）
  /** 审核状态（原总流程状态字段，字典 wf_business_status） */
  authStatus?: string;
  subjectCategory?: string; // 所属主体类型：0 个人 / 1 企业
  industryType?: string; // 所属行业领域（字典 dt_industry_type）
  approveType?: string; // 申请类型（0 注册 / 1 更新 / 2 注销）
  registerTimeRange?: number; // 注册/申请时间快捷筛选（7/30/90/180/365）
  beginSubmitTime?: string; // 申请时间起始（由Service内部根据registerTimeRange计算）
  pageSize?: number; // 分页大小
  pageNum?: number; // 当前页数
  orderByColumn?: string; // 排序列
  isAsc?: string; // 排序方向（desc/asc）
}

/**
 * 身份审核列表单条记录
 */
export interface AuthAuditVo {
  canAudit: boolean; // 当前登录人是否可审批
  canSubmit: boolean; // 当前登录人是否可重新提交
  currentTaskId: number | null; // 当前用户待办任务ID
  applyId: number | string; // 申请主键（详情/审批时回传）⚠️ 支持字符串避免长整型精度丢失
  approveNo?: string; // 审核单号 ⭐ 新增
  subjectCategory: string; // 主体类别（person/company）
  displayName: string; // 展示名称（个人-真实姓名/企业-组织名称）
  certNo: string; // 证件号（个人-身份证号/企业-统一社会信用代码）
  submitTime: string; // 申请/提交时间
  approveType: string; // 申请类型（0 注册 / 1 更新 / 2 注销）
  /** 审核状态（本平台，字典 wf_business_status） */
  tradeApprovalStatus?: string;
  /** 身份状态（字典 current_approval_node_type） */
  currentNodeName?: string;
  /** 审核状态（原总流程状态字段，字典 wf_business_status） */
  authStatus: string;
  industryType: string | null; // 所属行业领域（个人为null）
  phonenumber: string; // 手机号
  email: string; // 电子邮箱
  userId: number; // 申请人用户ID
  flowInstanceId: number; // 工作流实例ID（查审批进度用）
}

/**
 * 身份审核列表响应
 */
export interface IdentityAuditListResponse {
  code: number; // 消息状态码
  msg: string; // 消息内容
  total: number; // 总记录数
  rows: AuthAuditVo[]; // 列表数据
}

/**
 * 工作流进度节点
 */
export interface WorkflowProgressNode {
  nodeName?: string; // 节点名称
  nodeCode?: string; // 节点编码
  status?: string; // 展示状态：done / processing / pending
  statusText?: string; // 展示状态中文
  finishTime?: string; // 完成/处理时间
  approver?: string; // 审批人用户ID
  approverText?: string; // 审批人展示文案（已办显示昵称，待办显示「等待角色：xxx审批」等）
  message?: string; // 审批意见
  customNode?: boolean; // 是否业务自定义节点（如提交、完成）
}

/**
 * 工作流进度结果
 */
export interface WorkflowProgressResult {
  instanceId?: number; // 工作流实例ID
  flowStatus?: string; // 流程/业务整体状态
  flowText?: string; // 流程/业务整体状态中文
  nodes?: WorkflowProgressNode[]; // 审批进度节点（门户步骤条展示）
}

/**
 * 个人认证申请详情
 */
export interface DtPersonAuthApplyVo {
  applyId: number; // 申请主键
  applyNo?: string; // 申请单号（业务唯一，如 PA202603290001）
  userId?: number; // 申请人用户ID，关联 sys_user.user_id
  subjectType?: string; // 主体类型（0个人 1公司；个人认证固定0）
  referrerUserId?: number; // 推荐人用户ID，关联 sys_user.user_id 角色为客户经理的人
  referrerUserName?: string; // 推荐人姓名
  certType?: string; // 证件类型（字典 dt_cert_type，如 id_card 身份证）
  certFrontUrl?: string; // 证件人像面文件访问地址
  certBackUrl?: string; // 证件国徽面文件访问地址
  realName?: string; // 真实姓名
  certNo?: string; // 证件号码
  phonenumber?: string; // 手机号（与注册账号一致，冗余快照）
  certValidStart?: string; // 证件有效期开始日期
  certValidEnd?: string; // 证件有效期结束日期
  certValidLongTerm?: string; // 是否长期有效（0否 1是；为1时 cert_valid_end 可为空）
  contactAddress?: string; // 联系地址
  email?: string; // 电子邮箱
  authMethod?: string; // 个人认证方式（枚举 0-国家权威部门 1-国家政务服务平台 2-第三方服务 3-身份证核验）
  businessIdentity?: string; // 注册业务身份（字典 dt_business_identity，如 consumer 使用方）
  tradeCommitmentUrl?: string; // 数据交易承诺函文件访问地址
  securityCommitmentUrl?: string; // 数据安全承诺书文件访问地址
  authStatus?: string; // 认证状态（字典 wf_business_status / BusinessStatusEnum）
  flowInstanceId?: number; // 工作流实例ID（对接 workflow 时使用）
  submitTime?: string; // 提交认证时间
  basicSubmitTime?: string; // 基础信息提交时间
  approveBy?: number; // 审核人用户ID
  approveTime?: string; // 审核时间
  approveRemark?: string; // 审核意见/驳回原因
  approveNodeName?: string; // 当前审批节点名称
  processNodeCode?: string; // 当前审批节点编码
  remark?: string; // 备注
  approveType?: string; // 申请类型（0注册 1更新 2注销）
  identityId?: string; // 可信身份凭证文件ossId / 主体身份标识
}

/**
 * 企业认证申请详情
 */
export interface DtCompanyAuthApplyVo {
  applyId: number; // 申请主键
  userId?: number; // 申请人用户ID，关联 sys_user.user_id
  referrerUserId?: number; // 推荐人用户ID，关联 sys_user.user_id（客户经理）
  referrerUserName?: string; // 推荐人姓名
  subjectType?: string; // 主体类型
  businessLicenseUrl?: string; // 营业执照文件地址
  orgName?: string; // 法人或其他组织名称
  creditCode?: string; // 统一社会信用代码
  orgType?: string; // 法人或其他组织类型（字典 dt_org_type）
  businessTermStart?: string; // 营业期限开始日期
  businessTermEnd?: string; // 营业期限结束日期
  businessTermLongTerm?: string; // 是否长期有效
  businessScope?: string; // 经营范围
  registeredAddress?: string; // 住所/注册地址
  registeredCapital?: string; // 注册资本
  establishDate?: string; // 成立日期
  industryType?: string; // 行业类型（字典 dt_industry_type）
  industryTypeSmall?: string; // 末级行业分类
  /** 企业简介 */
  companyText?: string;
  legalRepCertFrontUrl?: string; // 法定代表人证件人像面
  legalRepCertBackUrl?: string; // 法定代表人证件国徽面
  legalRepName?: string; // 法定代表人或负责人姓名
  legalRepCertNo?: string; // 法定代表人或负责人证件号
  legalRepPhone?: string; // 法定代表人或负责人手机号
  legalRepEmail?: string; // 法定代表人或负责人邮箱
  legalRepAuthMethod?: string; // 实名认证方式（字典 dt_company_auth_method）
  legalRepAuthLevel?: string; // 实名等级（字典 dt_auth_level）
  consumerSkip?: string; // 使用方是否暂不认证（0否 1是）
  consumerTradeUrl?: string; // 数据交易承诺函-使用方
  consumerSecurityUrl?: string; // 数据安全承诺书-使用方
  consumerFlowInstanceId?: number; // 使用方单独认证流程实例ID
  consumerCertified?: string; // 使用方是否已认证（0否 1是）
  providerSkip?: string; // 提供方是否暂不认证（0否 1是）
  providerTradeUrl?: string; // 数据交易承诺函-提供方
  providerSecurityUrl?: string; // 数据安全承诺书-提供方
  providerFlowInstanceId?: number; // 提供方单独认证流程实例ID
  providerCertified?: string; // 提供方是否已认证（0否 1是）
  serviceSkip?: string; // 服务商是否暂不认证（0否 1是）
  /** 服务商类型（字典 dt_service_type） */
  dtServiceType?: string;
  serviceCapabilityUrl?: string; // 数据服务能力证明文件
  serviceCreditUrl?: string; // 信用证明文件
  serviceOtherUrl?: string; // 其他文件
  serviceFlowInstanceId?: number; // 服务商单独认证流程实例ID
  serviceCertified?: string; // 服务商是否已认证（0否 1是）
  authStatus?: string; // 主体认证总状态
  flowInstanceId?: number; // 主体认证总流程实例ID
  submitTime?: string; // 主体认证总流程提交时间
  basicSubmitTime?: string; // 基础信息提交时间
  processNodeCode?: string; // 当前审批节点编码
  remark?: string; // 备注
  approveType?: string; // 申请类型（0注册 1更新 2注销）
  identityId?: string; // 可信身份凭证文件ossId / 主体身份标识
}

/**
 * 业务身份认证材料文件项（后端 *UrlList 数组元素）
 */
export interface AuthBusinessIdentityFileVo {
  ossId?: string; // 文件OSS ID
  fileName?: string; // 文件名
  fileUrl?: string; // 文件访问地址
}

/**
 * 业务身份及认证材料
 */
export interface AuthBusinessIdentityVo {
  identityType?: string; // 身份类型：consumer / provider / service
  identityName?: string; // 身份名称：数据使用方 / 数据提供方 / 数据服务商
  certified?: string; // 是否已开通（0否 1是）
  tradeUrl?: string; // 数据交易承诺函（使用方/提供方/个人）
  securityUrl?: string; // 数据安全承诺书（使用方/提供方/个人）
  dtServiceType?: string; // 服务商类型（字典 dt_service_type；仅服务商）
  capabilityUrl?: string; // 数据服务能力证明（仅服务商）
  creditUrl?: string; // 信用证明（仅服务商）
  otherUrl?: string; // 其他文件（仅服务商）
  /** 后端实际返回的文件列表（含文件名和文件地址） */
  tradeUrlList?: AuthBusinessIdentityFileVo[];
  securityUrlList?: AuthBusinessIdentityFileVo[];
  capabilityUrlList?: AuthBusinessIdentityFileVo[];
  creditUrlList?: AuthBusinessIdentityFileVo[];
  otherUrlList?: AuthBusinessIdentityFileVo[];
}

/**
 * 身份审核详情
 */
export interface AuthAuditDetailVo {
  applyId: number | string; // 申请主键 ⚠️ 支持字符串避免长整型精度丢失
  subjectCategory: string; // 主体类别（person/company）
  displayName: string; // 展示名称（个人姓名 / 企业名称）
  authStatus: string; // 审核状态（waiting / finish / back 等）
  approveType: string; // 申请类型
  currentTaskId?: number | null; // 当前待办任务 ID（canAudit=true 时有值）
  canAudit: boolean; // 是否可审批
  personApply?: DtPersonAuthApplyVo | null; // 个人认证申请详情（subjectCategory=person 时有值）
  companyApply?: DtCompanyAuthApplyVo | null; // 企业认证申请详情（subjectCategory=company 时有值）
  heldIdentities?: AuthBusinessIdentityVo[]; // 已有的业务身份及认证材料
  pendingIdentities?: AuthBusinessIdentityVo[]; // 待开通的业务身份及认证材料
  auditRecords?: WorkflowProgressResult; // 审核记录（工作流节点时间线）
}

/**
 * 身份审核详情查询参数
 */
export interface IdentityAuditDetailParams {
  applyId: number | string; // 申请主键 applyId（必填，将作为路径参数）⚠️ 支持字符串避免长整型精度丢失
  subjectCategory?: string; // 主体类别：0 个人 / 1 企业（可选，不传自动识别）
}

/**
 * 身份审核详情响应
 */
export interface IdentityAuditDetailResponse {
  code: number; // 消息状态码
  msg: string; // 消息内容
  data: AuthAuditDetailVo; // 数据对象
}

/**
 * 身份审核批量办理明细项（对应后端 AuthAuditBatchHandleBo.Item）
 */
export interface AuthAuditBatchItem {
  /** 申请ID（支持字符串避免长整型精度丢失） */
  applyId: number | string;
  /** 主体类别：0 个人 / 1 企业 */
  subjectCategory: string;
}

/**
 * 身份审核批量办理参数（对应后端 AuthAuditBatchHandleBo）
 */
export interface AuthAuditBatchHandleBo {
  /** 批量办理明细 */
  items: AuthAuditBatchItem[];
  /** 是否同意；true 为通过，false 为驳回 */
  approved: boolean;
  /** 审批意见，驳回时必填 */
  message?: string;
}
