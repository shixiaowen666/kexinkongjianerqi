/**
 * 标题：      listingApproval/types.ts
 * 功能：      数据产品上架审核相关类型
 * 说明：      对接 Apifox「数据相关接口 / 数据产品上架审核」
 *            路径对齐 /basic-support/data-product/listing-approvals/**
 * 当前版本：   1.1
 * 创建人：     anran
 * 创建信息：   Created on 2026-07-14
 * 修改记录：
 * 修改人：     沈鑫
 *   -  2026-10-27：新增批量审批入参 DataProductListingBatchAuditBo；补充文件头信息块
 */

/**
 * 数据产品上架批量审批入参
 * POST /basic-support/data-product/listing-approvals/batch-audit
 */
export interface DataProductListingBatchAuditBo {
  /** 待审批记录 ID（大整数，用字符串传递避免精度丢失） */
  recordIds: (string | number)[];
  /** 是否同意：true 通过 / false 驳回 */
  approved: boolean;
  /** 审批意见，驳回时必填 */
  message?: string;
}

export interface ListingApprovalStatusEventVo {
  status?: string;
  statusName?: string;
  eventTime?: string;
  reason?: string;
  operatorId?: string | number;
  operatorName?: string;
}

export interface ListingApprovalRecordVo {
  recordType?: string;
  recordTypeName?: string;
  status?: string;
  statusName?: string;
  title?: string;
  timeLabel?: string;
  time?: string;
  operatorLabel?: string;
  operatorName?: string;
  opinionLabel?: string | null;
  opinion?: string | null;
  theme?: string;
}

export interface WorkflowProgressNodeVo {
  nodeName?: string;
  nodeCode?: string;
  status?: string;
  statusText?: string;
  finishTime?: string;
  approver?: string;
  approverText?: string;
  message?: string | null;
  customNode?: boolean;
}

export interface WorkflowProgressResult {
  instanceId?: string | number;
  flowStatus?: string;
  flowText?: string;
  nodes?: WorkflowProgressNodeVo[];
}

export interface ListingOssFileVo {
  ossId?: string | number;
  fileName?: string;
  fileUrl?: string;
}

export interface DataProductListingApprovalVo {
  recordId?: number;
  approvalNo?: string;
  prodId?: number;
  productName?: string;
  prodNo?: string;
  /** 产品标签 */
  productLabel?: string;
  /** 产品图片 OSS ID，多个以英文逗号分隔 */
  productImgOssId?: string;
  /** 产品图片 OSS 翻译列表 */
  productImgOssIdList?: ListingOssFileVo[];
  dataSourceStatus?: string;
  productType?: string;
  /** 行业分类 id */
  industryId?: string;
  /** 行业分类名称（详情直接展示该字段） */
  industryCategoryName?: string;
  dataType?: string;
  productRegion?: string;
  // ===== 产品基础信息（仅后端实际返回字段，不做字段映射）=====
  /** 覆盖时间范围开始 */
  coverStartTime?: string;
  /** 覆盖时间范围结束 */
  coverEndTime?: string;
  /** 是否涉及个人信息：0-否，1-是 */
  hasPersonalInfo?: string;
  /** 是否授权使用：0-否，1-是 */
  authorizationUse?: number;
  /** 使用限制 */
  useLimit?: string;
  /** 产品描述 */
  productDescription?: string;
  /** 产品描述配图直链 */
  imageIntroductionOssIdFileUrl?: string;
  /** 首次上架时间 */
  firstListTime?: string;
  /** 上架更新时间 */
  listUpdateTime?: string;
  listingNodeName?: string;
  listingNodeId?: string;
  listingNodeCode?: string;
  listingNodeLocation?: string;
  listingBusinessName?: string;
  approvalType?: string;
  changeDescription?: string;
  pricingWay?: string;
  pricingWayName?: string;
  pricingUnit?: string;
  pricingUnitName?: string;
  pricingAmount?: number;
  deliveryMethod?: string;
  deliveryFileOssIds?: number[];
  listingOssIdsList?: ListingOssFileVo[];
  listingOssIdsFileName?: string;
  listingOssIdsFileUrl?: string;
  submitTime?: string;
  listTime?: string;
  operatorId?: number;
  operatorName?: string;
  listApprovalStatus?: string;
  canListing?: boolean;
  canResubmitListing?: boolean;
  canWithdraw?: boolean;
  canDelist?: boolean;
  canResubmitDelist?: boolean;
  currentTaskId?: string | number;
  canAudit?: boolean;
  statusEvents?: ListingApprovalStatusEventVo[];
  approvalRecordList?: ListingApprovalRecordVo[];
  approvalProgress?: WorkflowProgressResult;
}

export interface ListingApprovalDetailResult {
  code?: number;
  msg?: string;
  data?: DataProductListingApprovalVo;
}

export interface ListingApprovalDetailRequest {
  /** 数据产品ID */
  recordId: string;
}

export interface ListingApprovalApproveBody {
  /** 审批意见；驳回时必填 */
  message?: string;
  /** 产品ID */
  prodId?: number;
  recordId?: number;
  /** 工作流待办任务ID，可不传；不传时后端按产品ID自动查询当前待办 */
  taskId?: number;
}

export interface ListingApprovalOperateResult {
  code?: number;
  msg?: string;
  data?: null;
}

export interface DataProductListingApprovalStatisticsVo {
  totalCount?: number;
  pendingCount?: number;
  approvedCount?: number;
  rejectedCount?: number;
  withdrawnCount?: number;
}

export interface ListingApprovalStatisticsResult {
  code?: number;
  msg?: string;
  data?: DataProductListingApprovalStatisticsVo;
}

export interface ListingApprovalPageResult {
  total: number;
  rows: DataProductListingApprovalVo[];
  code?: number;
  msg?: string;
}

export interface ListingApprovalPageQuery {
  /** 审核单号 */
  approvalNo?: string;
  /** 审核类型：1-产品上架，2-产品下架，3-产品更新 */
  listingApprovalType?: string;
  /** 数据产品名称 */
  productName?: string;
  /** 数据产品标识码 */
  prodNo?: string;
  /** 产品标签 */
  productLabel?: string;
  /** 数据源状态 */
  dataSourceStatus?: string;
  /** 产品类型 */
  productType?: string;
  /** 行业分类ID */
  industryId?: string;
  /** 行业分类ID列表 */
  industryIds?: string[];
  /** 行业分类名称 */
  industryCategoryName?: string;
  /** 数据类型 */
  dataType?: string;
  /** 产品所在地区 */
  productRegion?: string;
  /** 上架业务节点ID */
  listingNodeId?: string;
  /** 上架业务节点名称 */
  listingNodeName?: string;
  /** 上架状态 */
  listStatus?: string;
  /** 上架业务节点名称 */
  nodeName?: string;
  /** 审核类型：1-产品上架，2-产品下架，3-产品更新 */
  approvalType?: string;
  /** 计量方式 */
  pricingWay?: string;
  /** 计量单位 */
  pricingUnit?: string;
  /** 交付方式 */
  deliveryMethod?: string;
  /** 上架审批状态 */
  listApprovalStatus?: string;
  /** 提交开始时间 */
  beginSubmitTime?: string;
  /** 提交结束时间 */
  endSubmitTime?: string;
  /** 上架开始时间 */
  beginListTime?: string;
  /** 上架结束时间 */
  endListTime?: string;
  /** 分页大小 */
  pageSize?: number;
  /** 当前页数 */
  pageNum?: number;
  /** 排序列 */
  orderByColumn?: string;
  /** 排序的方向desc或者asc */
  isAsc?: string;
}

export interface ListingApprovalExportRequest {
  /** 审核单号 */
  approvalNo?: string;
  /** 审核类型 */
  approvalType?: string;
  /** 上架开始时间 */
  beginListTime?: string;
  /** 提交开始时间 */
  beginSubmitTime?: string;
  /** 数据源状态 */
  dataSourceStatus?: string;
  /** 数据类型 */
  dataType?: string;
  /** 交付方式 */
  deliveryMethod?: string;
  /** 上架结束时间 */
  endListTime?: string;
  /** 提交结束时间 */
  endSubmitTime?: string;
  /** 行业分类名称 */
  industryCategoryName?: string;
  /** 行业分类ID */
  industryId?: string;
  /** 行业分类ID列表 */
  industryIds?: string[];
  listApprovalStatus?: string;
  /** 审核类型：1-产品上架，2-产品下架 */
  listingApprovalType?: string;
  /** 上架业务节点ID */
  listingNodeId?: string;
  /** 上架业务节点名称 */
  listingNodeName?: string;
  /** 上架状态 */
  listStatus?: string;
  /** 上架业务节点名称 */
  nodeName?: string;
  /** 计量单位 */
  pricingUnit?: string;
  /** 计量方式 */
  pricingWay?: string;
  /** 数据产品标识码 */
  prodNo?: string;
  /** 数据产品名称 */
  productName?: string;
  /** 产品标签 */
  productLabel?: string;
  /** 产品所在地区 */
  productRegion?: string;
  /** 产品类型 */
  productType?: string;
}

export interface ListingApprovalFormQuery extends ListingApprovalPageQuery {
  submitTime?: string[] | null;
  listTimeRange?: string[] | null;
}

export const PRODUCT_TYPE_OPTIONS = [
  { label: '数据集', value: '数据集' },
  { label: '数据应用', value: '数据应用' },
  { label: '数据报告', value: '数据报告' }
];

export const PRICING_WAY_OPTIONS = [
  { label: '周期', value: '周期' },
  { label: '按次', value: '按次' },
  { label: '按量', value: '按量' }
];
