/*
  标题：         types.ts
  功能：         数据产品上架审核API类型定义
  说明：         定义数据产品上架审核相关的接口类型
  当前版本：     1.0
  创建信息：     Created by 李杰 on 2026-07-08
  修改记录：
  修改人：        李杰
    -  2026-07-08：初始化类型定义
    -  2026-07-16：更新接口字段，新增审核单号(approvalNo)、recordId、instanceId等字段
    -  2026-07-16：统计结果新增unlistedCount(未上架)和delistedCount(已下架)字段
  修改人：        郭旭东
    -  2026-09-14：列表产品上架状态补充 currentNodeName（字典 current_approval_node_type）
    -  2026-09-14：列表审核状态改取 basicSupportApprovalStatus（原总流程状态字段）
    -  2026-09-14：查询区审核状态筛选入参改为 basicSupportApprovalStatus
 */

/**
 * 数据产品上架审批状态枚举
 */
export enum ListApprovalStatus {
  PENDING = '0', // 待审核
  APPROVED = '1', // 已审核
  REJECTED = '2', // 已驳回
  RECALLED = '3' // 已撤回
}

/**
 * 审核类型枚举
 */
export enum ListingApprovalType {
  LISTING = '1', // 产品上架
  DELISTING = '2', // 产品下架
  UPDATE = '3' // 产品更新
}

/**
 * 产品类型枚举
 */
export enum ProductType {
  DATASET = '01', // 数据集
  API_PRODUCT = '02', // API产品
  DATA_APP = '03', // 数据应用
  DATA_REPORT = '04', // 数据报告
  OTHER = '05' // 其他
}

/**
 * 交付方式枚举
 */
export enum DeliveryMethod {
  FILE_TRANSFER = '01', // 文件传输
  STREAM_TRANSFER = '02', // 数据流传输
  API_TRANSFER = '03' // API传输
}

/**
 * 审批进度节点状态枚举
 */
export enum NodeStatus {
  DONE = 'done', // 已完成
  PROCESSING = 'processing', // 进行中
  PENDING = 'pending' // 待处理
}

/**
 * 查询数据产品上架列表参数
 */
export interface ProductListingQueryParams {
  approvalNo?: string; // 审核单号 ⭐ 新增
  productName?: string; // 数据产品名称
  productLabel?: string; // 产品标签，字典 product_label
  prodNo?: string; // 数据产品标识码
  dataSourceStatus?: string; // 数据源状态
  productType?: string; // 产品类型
  industryId?: string; // 行业分类ID
  industryIds?: string[]; // 行业分类ID列表 ⭐ 新增
  industryCategoryName?: string; // 行业分类名称
  dataType?: string; // 数据类型
  productRegion?: string; // 产品所在地区
  nodeName?: string; // 上架业务节点名称（兼容字段）
  listingNodeName?: string; // 上架业务节点名称
  listingNodeId?: string; // 上架业务节点ID
  listingApprovalType?: string; // 审核类型：1-产品上架，2-产品下架，3-产品更新 ⭐ 新增
  approvalType?: string; // 审核类型（兼容字段）
  pricingWay?: string; // 计量方式
  pricingUnit?: string; // 计量单位
  deliveryMethod?: string; // 交付方式
  listStatus?: string; // 上架状态（兼容字段）
  listApprovalStatus?: string; // 上架审批状态：0待审核，1已审核，2已驳回，3已撤回
  /** 审核状态（原总流程状态字段，字典 wf_business_status） */
  basicSupportApprovalStatus?: string;
  beginSubmitTime?: string; // 提交开始时间
  endSubmitTime?: string; // 提交结束时间
  beginListTime?: string; // 上架开始时间
  endListTime?: string; // 上架结束时间
  pageNum?: number; // 当前页数
  pageSize?: number; // 分页大小
  orderByColumn?: string; // 排序列
  isAsc?: string; // 排序方向
}

/** 产品图片 OSS 文件。 */
export interface ProductListingOssFileVo {
  ossId?: string | number; // OSS 文件 ID
  fileName?: string; // 文件名
  fileUrl?: string; // 文件访问地址
  listingOssIdsFileName?: string; // 交付附件兼容文件名
  listingOssIdsFileUrl?: string; // 交付附件兼容访问地址
}

/**
 * 数据产品上架状态事件
 */
export interface ListingStatusEventVo {
  status?: string; // 状态编码
  statusName?: string; // 状态名称
  eventTime?: string; // 事件时间
  reason?: string; // 原因/说明
  operatorId?: number; // 操作人ID
  operatorName?: string; // 操作人名称
}

/**
 * 审批进度节点
 */
export interface WorkflowProgressNode {
  nodeName?: string; // 节点名称
  nodeCode?: string; // 节点编码
  status?: string; // 展示状态：done / processing / pending
  statusText?: string; // 展示状态中文
  finishTime?: string; // 完成/处理时间
  approver?: string; // 审批人用户ID
  approverText?: string; // 审批人展示文案
  message?: string; // 审批意见
  customNode?: boolean; // 是否业务自定义节点
}

/**
 * 审批进度结果
 */
export interface WorkflowProgressResult {
  instanceId?: number; // 实例ID
  flowStatus?: string; // 流程/业务整体状态
  flowText?: string; // 流程/业务整体状态中文
  nodes?: WorkflowProgressNode[]; // 审批进度节点
}

/**
 * 数据产品上架审核列表/详情视图对象
 */
export interface ProductListingApprovalVo {
  recordId?: number; // 记录ID ⭐ 新增
  approvalNo?: string; // 审核单号 ⭐ 新增
  instanceId?: number; // 实例ID ⭐ 新增
  prodId: number; // 产品ID
  productName?: string; // 数据产品名称
  productLabel?: string; // 产品标签，字典 product_label
  productImgOssId?: string; // 产品图片 OSS ID，多个以英文逗号分隔
  productImgOssIdList?: ProductListingOssFileVo[]; // 产品图片 OSS 翻译列表
  prodNo?: string; // 数据产品标识码
  dataSourceStatus?: string; // 数据源状态
  productType?: string; // 产品类型
  industryId?: string; // 行业分类ID
  industryCategoryName?: string; // 行业分类名称
  dataType?: string; // 数据类型
  productRegion?: string; // 产品所在地区
  listingNodeName?: string; // 上架业务节点名称
  listingNodeId?: string; // 上架业务节点ID
  listingNodeCode?: string; // 上架业务节点编码
  listingNodeLocation?: string; // 上架业务节点位置
  listingBusinessName?: string; // 上架业务名称
  approvalType?: string; // 审核类型（兼容字段）
  listingApprovalType?: string; // 审核类型：1-产品上架，2-产品下架，3-产品更新 ⭐ 新增
  changeDescription?: string; // 变更说明
  coverStartTime?: string; // 覆盖时间范围开始
  coverEndTime?: string; // 覆盖时间范围结束
  hasPersonalInfo?: string; // 是否涉及个人信息
  authorizationUse?: number; // 是否授权使用
  useLimit?: string; // 使用限制
  productDescription?: string; // 产品描述
  /** 产品描述配图直链 */
  imageIntroductionOssIdFileUrl?: string;
  firstListTime?: string; // 首次上架时间
  listUpdateTime?: string; // 上架更新时间
  pricingWay?: string; // 计量方式
  pricingWayName?: string; // 计量方式名称 ⭐ 新增
  pricingUnit?: string; // 计量单位
  pricingUnitName?: string; // 计量单位名称 ⭐ 新增
  pricingAmount?: number; // 价格
  deliveryMethod?: string; // 交付方式
  deliveryFileOssIds?: number[]; // 交付文件OSS ID列表
  listingOssIdsList?: ProductListingOssFileVo[]; // 交付方式说明文件列表
  submitTime?: string; // 提交时间
  listTime?: string; // 上架时间
  operatorId?: number; // 操作人ID
  operatorName?: string; // 操作人名称
  listStatus?: string; // 上架状态（兼容字段）
  listApprovalStatus?: string; // 上架审批状态：0待审核，1已审核，2已驳回，3已撤回
  canListing?: boolean; // 是否可上架
  canResubmitListing?: boolean; // 是否可重新提交上架
  canWithdraw?: boolean; // 是否可撤回
  canDelist?: boolean; // 是否可下架
  canUpdate?: boolean; // 是否可更新
  canResubmitDelist?: boolean; // 是否可重新提交下架
  currentTaskId?: number; // 当前待办任务ID
  canAudit?: boolean; // 是否可审核
  /** 产品上架状态（字典 current_approval_node_type） */
  currentNodeName?: string;
  /** 基础支撑平台审核状态（列表「审核状态」，字典 wf_business_status） */
  basicSupportApprovalStatus?: string;
  statusEvents?: ListingStatusEventVo[]; // 状态事件
  approvalProgress?: WorkflowProgressResult; // 审批进度
}

/**
 * 分页响应数据
 */
export interface TableDataInfo<T> {
  total: number; // 总记录数
  rows: T[]; // 列表数据
  code: number; // 消息状态码
  msg: string; // 消息内容
}

/**
 * 数据产品上架数量统计结果
 */
export interface ProductListingStatisticsVo {
  totalCount?: number; // 全部数量
  unlistedCount?: number; // 未上架数量 ⭐ 新增
  pendingCount?: number; // 上架待审核数量
  approvedCount?: number; // 已上架数量
  rejectedCount?: number; // 上架驳回数量
  withdrawnCount?: number; // 上架撤回数量
  delistedCount?: number; // 已下架数量 ⭐ 新增
}

/**
 * 数据产品上架审核批量审批参数（对应后端 DataProductListingBatchAuditBo）
 */
export interface ProductListingBatchAuditBo {
  /** 审核记录ID列表 */
  recordIds: (number | string)[];
  /** 是否同意；true 为通过，false 为驳回 */
  approved: boolean;
  /** 审批意见，驳回时必填 */
  message?: string;
}
