/*
 * 标题：      productExperienceReview/type.ts
 * 功能：      体验产品审核接口类型定义
 * 说明：      字段严格对应接口文档，禁止前端字段映射
 * 当前版本：   1.0
 * 创建信息：   Created by anran on 2026-08-20
 */

/** 体验产品审核分页查询参数。 */
export interface DataProductExperienceApprovalQuery {
  /** 审核单号 */
  approvalNo?: string;
  /** 数据产品名称 */
  productName?: string;
  /** 产品标签，字典 product_label */
  productLabel?: string;
  /** 数据产品提供方名称 */
  providerName?: string;
  /** 行业分类 */
  industry?: string;
  /** 审核类型：ONLINE、UPDATE、OFFLINE */
  approvalType?: string;
  /** 审核状态：waiting、finish、back、cancel */
  approvalStatus?: string;
  /** 创建时间起始值 */
  beginCreateTime?: string;
  /** 创建时间结束值 */
  endCreateTime?: string;
  /** 当前页码 */
  pageNum?: number;
  /** 每页条数 */
  pageSize?: number;
  /** 排序列 */
  orderByColumn?: string;
  /** 排序方向 */
  isAsc?: string;
}

/** 体验产品审核列表记录。 */
export interface DataProductExperienceApprovalVo {
  [key: string]: unknown;
  /** 审核记录ID */
  recordId: number;
  /** 数据产品ID */
  prodId: number;
  /** 审核单号 */
  approvalNo?: string;
  /** 数据产品名称 */
  productName?: string;
  /** 产品标签，字典 product_label */
  productLabel?: string;
  /** 产品类型 */
  productType?: string;
  /** 数据产品提供方名称 */
  providerName?: string;
  /** 行业分类 */
  industry?: string;
  /** 单个用户允许体验次数 */
  experienceLimit?: number;
  /** 收费类型：FREE、PAID */
  chargeType?: string;
  /** 收费类型名称 */
  chargeTypeName?: string;
  /** 单次体验价格 */
  experiencePrice?: number;
  /** 本次申请的体验产品上架时间 */
  listingTime?: string;
  /** 审核类型 */
  approvalType?: string;
  /** 审核类型名称 */
  approvalTypeName?: string;
  /** 审核状态 */
  approvalStatus?: string;
  /** 审核状态名称 */
  approvalStatusName?: string;
  /** 当前待办任务ID */
  currentTaskId?: number;
  /** 当前用户是否可审核 */
  canAudit?: boolean;
  /** 申请提交时间 */
  createTime?: string;
  /** 审核记录最后更新时间 */
  updateTime?: string;
}

/** 产品图片 OSS 文件。 */
export interface ProductExperienceOssFileVo {
  /** OSS 文件 ID */
  ossId?: string | number;
  /** 文件名 */
  fileName?: string;
  /** 文件访问地址 */
  fileUrl?: string;
}

/** 体验产品审核详情。 */
export interface DataProductExperienceApprovalDetailVo extends DataProductExperienceApprovalVo {
  /** 数据产品标识码 */
  prodNo?: string;
  /** 产品图片 OSS ID，多个以英文逗号分隔 */
  productImgOssId?: string;
  /** 产品图片 OSS 翻译列表 */
  productImgOssIdList?: ProductExperienceOssFileVo[];
  /** 上架业务节点名称 */
  listingNodeName?: string;
  /** 上架业务节点ID */
  listingNodeId?: string;
  /** 上架业务节点位置 */
  listingNodeLocation?: string;
  /** 本次申请提交时间 */
  submitTime?: string;
  /** 上架、变更或下架说明 */
  operationDescription?: string;
  /** 关联体验配置ID */
  experienceId?: number;
  /** 审核人ID */
  approvalBy?: number;
  /** 审核意见 */
  approvalOpinion?: string;
  /** 审核完成时间 */
  approvalTime?: string;
  /** 工作流审批节点时间线 */
  approvalProgress?: {
    /** 流程实例ID */
    instanceId?: number;
    /** 流程整体状态 */
    flowStatus?: string;
    /** 流程整体状态文案 */
    flowText?: string;
    /** 工作流节点列表 */
    nodes?: WorkflowProgressNode[];
  };
}

/** 工作流审批节点。 */
export interface WorkflowProgressNode {
  /** 节点名称 */
  nodeName?: string;
  /** 节点编码 */
  nodeCode?: string;
  /** 节点状态码 */
  status?: string;
  /** 节点状态展示文案 */
  statusText?: string;
  /** 完成或处理时间 */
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

/** 审批通过或驳回请求参数。 */
export interface DataProductExperienceAuditBo {
  /** 审核记录ID */
  recordId: string | number;
  /** 审批意见 */
  message?: string;
}

/** 分页响应。 */
export interface TableDataInfo<T> {
  /** 总条数 */
  total?: number;
  /** 当前页记录 */
  rows?: T[];
}

/** 体验产品批量审批参数（对应后端 DataProductExperienceBatchAuditBo）。 */
export interface DataProductExperienceBatchAuditBo {
  /** 审核记录ID列表 */
  recordIds: (number | string)[];
  /** 是否同意；true 为通过，false 为驳回 */
  approved: boolean;
  /** 审批意见，驳回时必填 */
  message?: string;
}
