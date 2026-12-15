/**
 * 标题：         billAudit/types.ts
 * 功能：         账单支付凭证审批 — 列表/详情类型
 * 说明：         对齐 Apifox 列表/详情；详情类型仅保留页面展示字段
 * 当前版本：     1.2
 * 创建信息：     Created by 姚磊 on 2026-08-05
 * 修改记录：
 * 修改人：       yaolei
 *   -  2026-12-01：列表行 BillAuditListVo 新增付款方式字段 paymentMethodLabel
 */

/** 审批单列表查询参数 GET /billAudit/list */
export interface BillAuditListQuery {
  /** 审核单号（模糊） */
  auditNo?: string;
  /** 出账周期（billing_cycle：1按月；2按季；3半年；4按年） */
  billingCycle?: string;
  /** 账期（精确，如 2026-01 / 2026-Q1 / 2026-H1 / 2026） */
  billPeriod?: string;
  /** 订单编号（模糊，关联订单） */
  orderNo?: string;
  /** 提供方关键字 */
  providerKeyword?: string;
  /** 使用方关键字 */
  buyerKeyword?: string;
  /** 审核状态（wf_business_status） */
  status?: string;
  /** 更新时间起 */
  beginUpdateTime?: string;
  /** 更新时间止 */
  endUpdateTime?: string;
  pageNum?: number;
  pageSize?: number;
}

/**
 * 审批单列表行
 * GET /billAudit/list → rows[]
 */
export interface BillAuditListVo {
  /** 当前登录人是否可审批 */
  canAudit?: boolean;
  /** 当前用户待办任务 ID */
  currentTaskId?: number | string;
  /** 当前审核节点（字典 current_approval_node_type） */
  currentNodeName?: string;
  /** 审批单主键 */
  id?: number | string;
  /** 审核单号 */
  auditNo?: string;
  /** 账单ID */
  billId?: number | string;
  /** 订单ID */
  orderId?: number | string;
  /** 订单编号（关联订单） */
  orderNo?: string;
  /** 审批类型码 */
  type?: string;
  /** 审批类型名称 */
  typeName?: string;
  /** 审批状态（wf_business_status） */
  status?: string;
  /** 审核状态文案 */
  statusName?: string;
  /** 付款方式文案 */
  paymentMethodLabel?: string;
  /** 账期 */
  billPeriod?: string;
  /** 账期金额 */
  billAmount?: number | string;
  /** 出账周期码值（billing_cycle） */
  billingCycle?: string;
  /** 出账周期文案 */
  billingCycleLabel?: string;
  /** 使用方服务费 */
  buyerFeeAmount?: number | string;
  /** 提供方服务费 */
  sellerFeeAmount?: number | string;
  /** 使用方名称 */
  buyerName?: string;
  /** 提供方名称 */
  sellerCompanyName?: string;
  /** 提供方主体标识 */
  sellerCompanyNo?: string;
  /** 产品名称 */
  productName?: string;
  /** 更新时间 */
  updateTime?: string;
  /** 创建时间 */
  createTime?: string;
}

/** 服务费调整单侧快照（调整前 / 调整后） */
export interface BillServiceFeeSnapshotVo {
  /** 服务费配置主键 */
  id?: number | string;
  /** 账期 */
  billPeriod?: string;
  /** 订单/账单金额 */
  billAmount?: number | string;
  /** 1按比例；2自定义金额 */
  feeType?: string;
  /** 收取方式文案 */
  feeTypeName?: string;
  sellerFeeProportion?: number | string;
  sellerFeeAmount?: number | string;
  buyerFeeProportion?: number | string;
  buyerFeeAmount?: number | string;
  totalFeeAmount?: number | string;
  /** draft=审批中待生效；数字=正式生效版本 */
  version?: string;
}

/**
 * 服务费调整前后对比（详情页 feeCompare）
 * before=调整前，after=调整后
 */
export interface BillServiceFeeCompareVo {
  billId?: number | string;
  orderId?: number | string;
  orderNo?: string;
  /** 账期（账单级，快照无值时可回落） */
  billPeriod?: string;
  billAmount?: number | string;
  adjusting?: boolean;
  draftFeeId?: number | string;
  auditId?: number | string;
  before?: BillServiceFeeSnapshotVo;
  after?: BillServiceFeeSnapshotVo;
}

/**
 * 审批聚合详情（仅详情页展示字段）
 * GET /billAudit/detail/{id} → data
 */
export interface BillAuditDetailVo {
  /** 审批单主键（路由/办理） */
  id?: number | string;
  canAudit?: boolean;
  currentTaskId?: number | string;
  createTime?: string;
  /** 审批类型码：BILL_VOUCHER / BILL_SERVICE_FEE */
  type?: string;
  typeName?: string;

  /** 订单基本信息 */
  orderNo?: string;
  productId?: number | string;
  productNo?: string;
  productName?: string;
  /** 行业分类 */
  productIndustryName?: string;
  deliveryMethod?: string;
  sellerCompanyName?: string;

  /** 使用方信息 */
  buyerName?: string;
  /** 应用行业 */
  industryCatName?: string;
  orderValidStartTime?: string;
  orderValidEndTime?: string;
  usage?: string;

  /** 数字合约信息 */
  contractNo?: string;
  contractName?: string;
  contractSignTime?: string;
  contractValidStartTime?: string;
  contractValidEndTime?: string;

  /** 合同信息 */
  agreementName?: string;
  agreementAmount?: number | string;
  paymentMethodLabel?: string;
  billingCycleLabel?: string;
  buyerSignTime?: string;
  sellerSignTime?: string;
  agreementValidStartTime?: string;
  agreementValidEndTime?: string;
  buyerFileName?: string;
  buyerAgreementUrl?: string;
  sellerFileName?: string;
  sellerAgreementUrl?: string;

  /** 账单支付凭证 */
  billPeriod?: string;
  totalUsage?: number | string;
  billAmount?: number | string;
  buyerFeeAmount?: number | string;
  sellerFeeAmount?: number | string;
  buyerPaymentVoucherName?: string;
  buyerPaymentVoucherUrl?: string;
  buyerServiceFeeVoucherName?: string;
  buyerServiceFeeVoucherUrl?: string;
  sellerServiceFeeVoucherName?: string;
  sellerServiceFeeVoucherUrl?: string;

  /** 服务费调整前后对比（BILL_SERVICE_FEE 时有值） */
  feeCompare?: BillServiceFeeCompareVo;
}

/**
 * 账单凭证审批通过/驳回入参
 * POST /billAudit/approve | /billAudit/reject
 */
export interface BillAuditHandleForm {
  /** 审批单主键（详情 id） */
  auditId: number | string;
  /** 待办任务 ID（详情 currentTaskId） */
  taskId?: number | string;
  /** 办理意见；驳回时必填 */
  message?: string;
}

/**
 * 账单审批批量办理参数（对应后端 BillVoucherBatchAuditHandleBo）
 * POST /billAudit/batch-audit
 */
export interface BillVoucherBatchAuditHandleBo {
  /** 审核单ID列表 */
  auditIds: (number | string)[];
  /** 是否同意；true 为通过，false 为驳回 */
  approved: boolean;
  /** 审批意见；驳回时必填 */
  message?: string;
}
