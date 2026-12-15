/*
 * 标题：      demandAudit/type.ts
 * 功能：      平台侧需求审核 API 类型定义
 * 说明：      定义审核列表、审核详情与审核提交流程相关类型
 * 当前版本：   1.0
 * 创建信息：   Created by anran on 2026-07-24
 * 修改记录：
 */
/**
 * 平台管理后台需求审核列表查询参数
 */
export interface DemandAuditListQuery {
  /** 审核单号 */
  auditNo?: string;
  /** 需求编号 */
  demandNo?: string;
  /** 行业分类ID */
  industryCatId?: string[];
  /** 需求标题 */
  demandTitle?: string;
  /** 产品类型 */
  productType?: string;
  /** 需求状态 */
  demandStatus?: string;
  /** 开始时间 */
  startTime?: string;
  /** 结束时间 */
  endTime?: string;
  /** 需求方名称 */
  demandRequesterName?: string;
  /** 审核类型筛选：common/down/up/evaluate */
  auditType?: string;
  /** 审批状态筛选：pass/wait/reject */
  flowAuditResult?: string;
  /** 分页大小 */
  pageSize?: number;
  /** 当前页数 */
  pageNum?: number;
  /** 排序列 */
  orderByColumn?: string;
  /** 排序方向：desc/asc */
  isAsc?: 'desc' | 'asc';
}

export interface DemandAuditResponseItem {
  /** 审核单号 */
  auditNo?: string;
  /** 需求ID */
  demandId?: number;
  /** 需求标题 */
  demandTitle?: string;
  /** 需求类型 */
  demandType?: string;
  /** 产品类型 */
  productType?: string;
  /** 行业分类ID */
  industryCatId?: string;
  /** 需求截止时间 */
  demandDeadline?: string;
  /** 需求状态 */
  demandStatus?: number | string;
  /** 需求编号 */
  demandNo?: string;
  /** 需求方名称 */
  demandRequesterName?: string;
  /** 浏览量 */
  viewCount?: number;
  /** 需求响应数 */
  responseCount?: number;
  /** 创建时间 */
  createTime?: string;
  /** 关联订单编号 */
  orderNo?: string;
  /** 完成响应数量 */
  finishResponseNum?: number;
  /** 当前待办任务ID */
  currentTaskId?: number;
  /** 是否可审核 */
  canAudit?: boolean;
  /** 审核类型：common/down/up/evaluate */
  auditType?: string;
  /** 审核类型中文 */
  auditTypeName?: string;
  /** 响应主键ID */
  responseId?: number;
  /** Flowable流程待办任务ID */
  flowTaskId?: number;
  /** 是否允许上架 1是 0否 */
  upStatus?: number;
  /** 是否允许下架 1是 0否 */
  downStatus?: number;
  /** 来源标识 demand/response */
  sourceType?: string;
  /** 流程业务主键 */
  businessId?: unknown;
  /** 流程审核状态 wait/pass/reject */
  flowAuditStatus?: string;
  /** 流程审核状态中文 */
  flowAuditStatusName?: string;
  /** 当前审核节点名称 */
  currentNodeName?: string;
  /** 需求响应列表 */
  responseList?: DemandAuditResponseVO[];
  /** 是否存在待买方确认的响应 */
  hasWaitBuyerConfirm?: boolean;
}

export interface DemandAuditResponseVO {
  /** 响应主键ID */
  responseId?: number;
  /** 响应类型：1-主动响应，2-平台推送 */
  responseType?: number | string;
  /** 响应方案描述 */
  solutionDesc?: string;
  /** 审核状态 */
  auditStatus?: string;
  /** 审核意见 */
  auditRemark?: string;
}

export interface DemandAuditDemandPayload {
  /** 审核结果 pass/back */
  auditResult: string;
  /** 审核意见 */
  remark?: string;
}

export interface DemandAuditResponsePlanPayload extends DemandAuditDemandPayload {
  /** 响应ID */
  responseId: number | string;
  /** 流程任务ID */
  flowTaskId: number | string;
}

/**
 * 平台管理后台需求审核列表返回结果
 */
export interface DemandAuditListResponse {
  /** 总记录数 */
  total?: number;
  /** 列表数据 */
  rows?: DemandAuditResponseItem[];
}

/**
 * 需求批量审核明细项（对应后端 BatchDemandAuditDTO.Item）
 * 审核类型按业务项传递，支持一次提交混合审核类型
 */
export interface BatchDemandAuditItem {
  /** 需求ID；响应方案审核时为响应ID */
  businessId: number | string;
  /** 审核类型：common-需求发布，up-上架，down-下架，evaluate-响应方案 */
  auditType: string;
  /** 审核列表返回的当前待办任务ID；响应方案审核时必填 */
  currentTaskId?: number | string;
}

/**
 * 需求批量审核参数（对应后端 BatchDemandAuditDTO）
 */
export interface BatchDemandAuditBo {
  /** 批量审核明细 */
  items: BatchDemandAuditItem[];
  /** 审核结果：pass-通过，back-驳回 */
  auditResult: string;
  /** 是否接受响应方案 */
  acceptEvaluate?: string;
  /** 备注 */
  remark?: string;
}
