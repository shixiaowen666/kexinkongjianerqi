// ==================== 通用基础类型 ====================

/** 分页列表响应通用结构 */
export interface TableDataInfo<T> {
  /** 总记录数 */
  total: number;
  /** 列表数据 */
  rows: T[];
  /** 消息状态码 */
  code: number;
  /** 消息内容 */
  msg: string;
}

/** 详情响应通用结构 */
export interface RData<T> {
  /** 消息状态码 */
  code: number;
  /** 消息内容 */
  msg: string;
  /** 数据对象 */
  data: T;
}

/** 通用空响应 */
export interface RVoid {
  code: number;
  msg: string;
  data: null;
}

/** 通用分页查询参数 */
export interface PageQuery {
  /** 当前页数 */
  pageNum?: number;
  /** 分页大小 */
  pageSize?: number;
  /** 排序列 */
  orderByColumn?: string;
  /** 排序方向 desc/asc */
  isAsc?: string;
}

/** 通用实体基础字段（查询用） */
export interface BaseEntityQuery {
  /** 创建部门 */
  createDept?: number;
  /** 创建者 */
  createBy?: number;
  /** 创建时间 */
  createTime?: string;
  /** 更新者 */
  updateBy?: number;
  /** 更新时间 */
  updateTime?: string;
}

// ==================== 审批流程类型 ====================

/** 审批流程节点 */
export interface WorkflowProgressNode {
  /** 节点名称 */
  nodeName: string;
  /** 节点编码 */
  nodeCode: string;
  /** 展示状态：done / back / processing / pending */
  status: string;
  /** 展示状态中文 */
  statusText: string;
  /** 完成/处理时间 */
  finishTime: string;
  /** 审批人用户ID */
  approver: string;
  /** 审批人展示文案 */
  approverText: string;
  /** 审批意见 */
  message: string;
  /** 是否业务自定义节点 */
  customNode: boolean;
}

/** 审批流程结果 */
export interface WorkflowProgressResult {
  instanceId: number;
  /** 流程/业务整体状态 */
  flowStatus: string;
  /** 流程/业务整体状态中文 */
  flowText: string;
  /** 审批进度节点 */
  nodes: WorkflowProgressNode[];
}

// ==================== 数据资产证书 ====================

/** 证书 OSS 文件项（核验详情 certificateOssIdList） */
export interface DataResourceCertificateOssFileVo {
  /** OSS 文件 ID */
  ossId?: string | number;
  /** 文件名 */
  fileName?: string;
  /** 文件访问/预览地址 */
  fileUrl?: string;
}

/** 数据资源证书详情 */
export interface DataResourceCertificateDetailVo {
  /** 证书ID */
  certificateId: number;
  /** 证书编号 */
  certificateNo: string;
  /** 资源ID */
  resourceId: number;
  /** 资源名称 */
  resourceName: string;
  /** 资源持有方 */
  resourceOwner: string;
  /** 颁证日期 */
  issueTime: string;
  /** 有效截止日期 */
  expireTime: string;
  /** 证书状态编码 */
  certificateStatus: string;
  /** 证书状态名称 */
  certificateStatusName: string;
  /** 公示ID */
  publicityId: number;
  /** 关联资源证书编号列表 */
  relatedCertificateNos: string[];
  /** 证书PDF文件OSS ID */
  certificateOssId: number;
  /** 证书文件名称 */
  certificateFileName: string;
  /** 证书文件地址 */
  certificateFileUrl: string;
  /** 证书文件 OSS 列表（核验接口优先返回） */
  certificateOssIdList?: DataResourceCertificateOssFileVo[];
  /** 证书文件摘要 */
  certificateHash: string;
  /** 发证机构 */
  issuerName: string;
  /** 注销人ID */
  cancelBy: number;
  /** 注销时间 */
  cancelTime: string;
  /** 注销原因 */
  cancelReason: string;
  /** 持有人 */
  holderName: string;
  /** 资产名称 */
  assetName: string;
}

/** 证书查询参数（GET /publicity-hall/certificate/{certificateNo}） */
export interface CertificateQuery extends BaseEntityQuery, PageQuery {
  /** 异议ID */
  objectionId?: number;
  /** 主键ID */
  publicityId?: number;
  /** 公示编号 */
  publicityNo?: string;
  /** 公示类型 */
  publicityType?: string;
  /** 资源ID */
  resourceId?: number;
  acctCertId?: number;
  /** 公示开始时间 */
  publicityStartAt?: string;
  /** 公示结束时间 */
  publicityEndAt?: string;
  /** 当前暂停开始时间 */
  pauseStartedAt?: string;
  /** 累计暂停秒数 */
  totalPausedSeconds?: number;
  /** 公示天数 */
  publicityDays?: number;
  /** 发布时间 */
  publishAt?: string;
  /** 公示状态：0-公示中, 1-异议处理中, 2-已作废, 3-已颁证 */
  status?: string;
  statusList?: string[];
  /** 待处理数 */
  unhandledCount?: number;
  /** 异议数 */
  objectionCount?: number;
  /** 是否允许提前结束公示 0-否 1-是 */
  allowEarlyEnd?: number;
  /** 资源唯一标识 */
  resourceNo?: string;
  /** 资源名称 */
  resourceName?: string;
  /** 资源持有人 */
  resourceOwner?: string;
  /** 是否需要公示 0-不需要 1-需要 */
  isPublish?: number;
  /** 审批流ID */
  recordId?: string;
  /** 数据资产名称或持有人 */
  keyword?: string;
  /** 证书编号 */
  certificateNo?: string;
}

// ==================== 数据资产登记 ====================

/** 数据资产登记信息 */
export interface DataAssetRegistrationVo {
  /** 数据资产ID */
  assetId: number;
  /** 持有人 */
  holderName: string;
  /** 资产类型：1 数据资源，2 数据产品 */
  assetType: string;
  /** 资产类型名称 */
  assetTypeName: string;
  /** 资产名称 */
  assetName: string;
  /** 资产标识码 */
  assetNo: string;
  /** 数据来源 */
  dataSource: string;
  /** 提交时间 */
  submitTime: string;
}

/** 登记查询参数（GET /publicity-hall/registrations） */
export interface RegistrationQuery extends BaseEntityQuery, PageQuery {
  objectionId?: number;
  publicityId?: number;
  publicityNo?: string;
  publicityType?: string;
  resourceId?: number;
  acctCertId?: number;
  publicityStartAt?: string;
  publicityEndAt?: string;
  pauseStartedAt?: string;
  totalPausedSeconds?: number;
  publicityDays?: number;
  publishAt?: string;
  status?: string;
  statusList?: string[];
  unhandledCount?: number;
  objectionCount?: number;
  allowEarlyEnd?: number;
  resourceNo?: string;
  resourceName?: string;
  resourceOwner?: string;
  isPublish?: number;
  recordId?: string;
  /** 数据资产名称或持有人 */
  keyword?: string;
  /** 证书编号 */
  certificateNo?: string;
}

/** 登记分页响应 */
export type TableDataInfoDataAssetRegistrationVo = TableDataInfo<DataAssetRegistrationVo>;

// ==================== 数据资源公示 ====================

/** 数据资源公示异议 */
export interface DataResourcePublicityObjectionVo {
  /** 主键ID */
  objectionId: number;
  /** 公示ID */
  publicityId: number;
  /** 异议提出人用户ID */
  objectorUserId: number;
  /** 异议提出人/组织名称 */
  objectorName: string;
  /** 联系电话 */
  contactPhone: string;
  /** 异议内容 */
  objectionContent: string;
  /** 最终处理意见 */
  handleOpinion: string;
  /** 处理状态：0-待处理、1-已审定（有效）、2-已审定（无效）、3-已撤回 */
  handleStatus: string;
  /** 异议提交时间 */
  submitTime: string;
  /** 异议处理时间 */
  handleTime: string;
}

/** 数据资源公示 */
export interface DataResourcePublicityVo {
  /** 异议ID */
  objectionId: number;
  /** 主键ID */
  publicityId: number;
  /** 公示编号 */
  publicityNo: string;
  /** 公示类型 */
  publicityType: string;
  /** 资源ID */
  resourceId: number;
  acctCertId: number;
  /** 公示开始时间 */
  publicityStartAt: string;
  /** 公示结束时间 */
  publicityEndAt: string;
  /** 当前暂停开始时间 */
  pauseStartedAt: string;
  /** 累计暂停秒数 */
  totalPausedSeconds: number;
  /** 公示天数 */
  publicityDays: number;
  /** 发布时间 */
  publishAt: string;
  /** 公示状态：0-公示中, 1-异议处理中, 2-已作废, 3-已颁证 */
  status: string;
  /** 异议-待处理数 */
  unhandledCount: number;
  /** 异议数 */
  objectionCount: number;
  /** 是否允许提前结束公示 0-否 1-是 */
  allowEarlyEnd: number;
  /** 资源唯一标识 */
  resourceNo: string;
  /** 资源名称 */
  resourceName: string;
  /** 资源持有人 */
  resourceOwner: string;
  /** 证书编号 */
  certificateNo: string;
  /** 颁证日期 */
  certificateIssueTime: string;
  /** 证书有效期截止日期 */
  certificateExpireTime: string;
  /** 证书状态：VALID-有效、EXPIRED-已过期、CANCELED-已注销 */
  certificateStatus: string;
  /** 证书PDF文件OSS ID */
  certificateOssId: number;
  /** 公示作废处理说明 */
  invalidOpinion: string;
  /** 公示作废时间 */
  invalidTime: string;
  /** 公示作废操作人ID */
  invalidOperatorId: number;
  /** 公示作废操作人名称 */
  invalidOperatorName: string;
  /** 资源审批及公示处理进度 */
  progress: WorkflowProgressResult;
  /** 公示异议记录 */
  objectionList: DataResourcePublicityObjectionVo[];
}

/** 资源公示查询参数（GET /publicity-hall/resources） */
export interface ResourcePublicityQuery extends BaseEntityQuery, PageQuery {
  objectionId?: number;
  publicityId?: number;
  publicityNo?: string;
  publicityType?: string;
  resourceId?: number;
  acctCertId?: number;
  publicityStartAt?: string;
  publicityEndAt?: string;
  pauseStartedAt?: string;
  totalPausedSeconds?: number;
  publicityDays?: number;
  publishAt?: string;
  status?: string;
  statusList?: string[];
  unhandledCount?: number;
  objectionCount?: number;
  allowEarlyEnd?: number;
  resourceNo?: string;
  resourceName?: string;
  resourceOwner?: string;
  isPublish?: number;
  recordId?: string;
  /** 数据资产名称或持有人 */
  keyword?: string;
  /** 证书编号 */
  certificateNo?: string;
}

/** 资源公示分页响应 */
export type TableDataInfoDataResourcePublicityVo = TableDataInfo<DataResourcePublicityVo>;

/** 资源公示详情响应 */
export type RDataResourcePublicityVo = RData<DataResourcePublicityVo>;

// ==================== 数据产品公示 ====================

/** 数据产品公示异议 */
export interface DataProductPublicityObjectionVo {
  /** 主键ID */
  objectionId: number;
  /** 公示ID */
  publicityId: number;
  /** 异议提出人用户ID */
  objectorUserId: number;
  /** 异议人/组织名称 */
  objectorName: string;
  /** 联系电话 */
  contactPhone: string;
  /** 异议说明 */
  objectionContent: string;
  /** 证明材料OSS ID（逗号分隔） */
  evidenceOssIds: string;
  /** 处理状态：SUBMITTED-待处理 INVALID-已审定（无效） VALID-已审定（有效） WITHDRAWN-已撤回 */
  handleStatus: string;
  /** 处理说明 */
  handleOpinion: string;
  /** 提交时间 */
  submitTime: string;
  /** 处理时间 */
  handleTime: string;
  /** 处理人用户ID */
  handleBy: number;
  /** 处理人名称 */
  handleByName: string;
  /** 数据产品ID */
  prodId: number;
  /** 数据产品名称 */
  productName: string;
  /** 数据产品标识码 */
  prodNo: string;
  /** 数据持有人 */
  providerName: string;
  /** 产品登记提交时间 */
  productSubmitTime: string;
}

/** 数据产品公示异议分组 */
export interface DataProductPublicityObjectionGroupVo {
  /** 处理状态 */
  handleStatus: string;
  /** 处理说明 */
  handleOpinion: string;
  /** 处理时间 */
  handleTime: string;
  /** 操作人ID */
  handleBy: number;
  /** 操作人名称 */
  handleByName: string;
  /** 组内异议记录 */
  objections: DataProductPublicityObjectionVo[];
}

/** 数据产品公示 */
export interface DataProductPublicityVo {
  /** 主键ID */
  publicityId: number;
  /** 公示编号 */
  publicityNo: string;
  /** 数据产品ID */
  prodId: number;
  /** 登记审批记录ID */
  recordId: number;
  /** 公示开始时间 */
  publicityStartAt: string;
  /** 公示预计结束时间 */
  publicityEndAt: string;
  /** 当前暂停开始时间 */
  pauseStartedAt: string;
  /** 累计暂停秒数 */
  totalPausedSeconds: number;
  /** 公示天数 */
  publicityDays: number;
  /** 发布时间 */
  publishAt: string;
  /** 公示状态：0-公示中, 1-异议处理中, 2-已作废, 3-已颁证 */
  status: string;
  /** 异议数 */
  objectionCount: number;
  /** 待处理异议数 */
  unhandledCount: number;
  /** 作废处理说明 */
  invalidReason: string;
  /** 作废时间 */
  invalidTime: string;
  /** 作废操作人 */
  invalidBy: number;
  /** 数据产品名称 */
  productName: string;
  /** 数据产品标识码 */
  prodNo: string;
  /** 数据持有人 */
  providerName: string;
  /** 证书编号（已颁证时） */
  certificateNo: string;
  /** 颁证日期 */
  certificateTime: string;
  /** 有效期至 */
  expireDate: string;
  /** 证书文件OSS ID */
  certificateOssId: number;
  /** 登记审批状态 */
  registerApprovalStatus: string;
  /** 登记提交时间 */
  submitTime: string;
  /** 是否公示：0-否 1-是 */
  isPublish: string;
  /** 审批流程记录 */
  approvalProgress: WorkflowProgressResult;
  /** 异议分组列表 */
  objectionGroups: DataProductPublicityObjectionGroupVo[];
}

/** 产品公示查询参数（GET /publicity-hall/products） */
export interface ProductPublicityQuery extends BaseEntityQuery, PageQuery {
  publicityId?: number;
  publicityNo?: string;
  /** 数据产品ID */
  prodId?: number;
  /** 登记审批记录ID */
  recordId?: number;
  publicityStartAt?: string;
  publicityEndAt?: string;
  pauseStartedAt?: string;
  totalPausedSeconds?: number;
  publicityDays?: number;
  publishAt?: string;
  status?: string;
  statusList?: string[];
  /** 作废处理说明 */
  invalidReason?: string;
  /** 作废时间 */
  invalidTime?: string;
  /** 作废操作人 */
  invalidBy?: number;
  /** 数据产品名称（查询） */
  productName?: string;
  /** 数据产品标识码（查询） */
  prodNo?: string;
  /** 数据持有人（查询） */
  providerName?: string;
  /** 是否需要公示：0-否 1-是 */
  isPublish?: number;
}

/** 产品公示分页响应 */
export type TableDataInfoDataProductPublicityVo = TableDataInfo<DataProductPublicityVo>;

/** 产品公示详情响应 */
export type RDataProductPublicityVo = RData<DataProductPublicityVo>;

// ==================== 公示异议提交 ====================

/** 公示异议提交请求体（POST /publicity-hall/publicities/{publicityId}/objections） */
export interface DataResourcePublicityObjectionBo {
  /** 异议类型：1-资源公示异议、2-产品公示异议 */
  objectionType: string;
  /** 主键ID */
  objectionId?: number;
  /** 公示ID */
  publicityId: string;
  /** 异议提出人用户ID */
  objectorUserId?: number;
  /** 异议提出人/组织名称 */
  objectorName: string;
  /** 联系电话 */
  contactPhone: string;
  /** 异议内容 */
  objectionContent: string;
  /** 证明材料OSS ID（逗号分隔） */
  evidenceOssIds?: string;
  /** 最终处理意见 */
  handleOpinion?: string;
  /** 处理状态 */
  handleStatus?: string;
  /** 提交时间 */
  handleTime?: string;
}
