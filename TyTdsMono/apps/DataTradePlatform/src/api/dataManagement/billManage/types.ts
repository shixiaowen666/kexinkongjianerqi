export interface BillListVo {
  /** 账单账期（YYYY-MM） */
  billPeriod?: string;
  /** 订单主键 */
  orderId?: number | string;
  /** 使用方用户ID（买方；点击使用方弹窗传此字段） */
  buyerId?: number | string;
  /** 提供方企业编号（点击提供方弹窗传此字段） */
  sellerCompanyNo?: number | string;
  /** 订单编号 */
  orderNo?: string;
  /** 产品ID */
  productId?: number | string;
  /** 数据产品名称 */
  productName?: string;
  /** 提供方名称（买方中心列表） */
  providerName?: string;
  /** 使用方名称（数商中心列表） */
  buyerName?: string;
  /** 数字合约标识 */
  contractNo?: string;
  /** 账期用量合计 */
  totalUsage?: number | string;
  /** 计价单位（如：次、MB） */
  pricingUnit?: string;
  /** 单价 */
  unitPrice?: number | string;
  /** 账期金额 */
  billAmount?: number | string;
  /** 付款方式文案（列表展示） */
  paymentMethodLabel?: string;
  /** 月账单主键 */
  billId?: number | string;
  /**
   * 支付状态码（字典 billing_payment_status）
   * 0待支付；5卖方确认；6财务审；7管理员审；1已支付；-3凭证驳回
   */
  paymentStatus?: string | number;
  /** 支付状态描述（兼容字段，列表展示改用字典） */
  paymentStatusDesc?: string;
  /** 买方是否可点「支付」 */
  canPay?: boolean;
  /** 驳回原因（凭证驳回时） */
  rejectReason?: string;
}

/**
 * 账单列表查询参数（对齐 Apifox GET /bill/list）
 */
export interface BillListQuery {
  /** 账单账期（YYYY-MM） */
  billPeriod?: string;
  /** 订单编号（模糊） */
  orderNo?: string;
  /** 数据产品名称（模糊） */
  productName?: string;
  /** 提供方名称（模糊，买方中心） */
  providerName?: string;
  /** 使用方名称（模糊，数商中心） */
  buyerName?: string;
  /** 数字合约标识 */
  contractNo?: string;
  pageNum?: number;
  pageSize?: number;
}

/**
 * 账期明细汇总查询（对齐 Apifox GET /bill/summary）
 */
export interface BillSummaryQuery {
  /** 订单主键 */
  orderId: number | string;
  /** 账单账期（YYYY-MM） */
  billPeriod: string;
}

/**
 * 账期明细汇总 — 详情页顶部回填字段
 * GET /data-trade/bill/summary
 */
export interface BillSummaryVo {
  /** 账期 */
  billPeriod?: string;
  /** 订单主键 */
  orderId?: number | string;
  /** 使用方用户ID（买方） */
  buyerId?: number | string;
  /** 数据产品 */
  productName?: string;
  /** 提供方（买方中心详情） */
  providerName?: string;
  /** 使用方（数商中心详情） */
  buyerName?: string;
  /** 数字合约标识 */
  contractNo?: string;
  /** 账期用量 */
  totalUsage?: number | string;
  /** 账单金额 */
  billAmount?: number | string;
  /**
   * 付款方式（字符串）
   * 1：预付款；2：按量计费
   */
  paymentMethod?: string;
  /** 付款方式文案（详情展示） */
  paymentMethodLabel?: string;
  /** 状态 */
  paymentStatusDesc?: string;
  /** 账单支付凭证文件名（买方展示） */
  buyerPaymentVoucherName?: string;
  /** 账单支付凭证 URL（买方预览） */
  buyerPaymentVoucherUrl?: string;
  /** 服务费支付凭证文件名（买方展示） */
  buyerServiceFeeVoucherName?: string;
  /** 服务费支付凭证 URL（买方预览） */
  buyerServiceFeeVoucherUrl?: string;
  /** 服务费支付凭证文件名（卖方展示） */
  sellerServiceFeeVoucherName?: string;
  /** 服务费支付凭证 URL（卖方预览） */
  sellerServiceFeeVoucherUrl?: string;
}

/**
 * 账期用量明细查询（对齐 Apifox GET /bill/detail/list）
 * 入参与 summary 一致，另可按天筛选
 */
export interface BillUsageDetailQuery {
  /** 订单主键 */
  orderId: number | string;
  /** 账单账期（YYYY-MM） */
  billPeriod: string;
  /** 调用日期（明细筛选，格式：YYYY-MM-DD） */
  executeDate?: string;
  pageNum?: number;
  pageSize?: number;
}

/**
 * 账期用量明细行（对齐 Apifox BillUsageDetailVo）
 */
export interface BillUsageDetailVo {
  /** 主键id（页面「调用ID」） */
  id?: number | string;
  /** 调用时间 */
  executeTime?: string;
  /** 用量 */
  usage?: number | string;
  /** 单价 */
  unitPrice?: number | string;
  /** 小计（用量 × 单价） */
  subtotal?: number | string;
}

/**
 * 账单-使用方/提供方信息查询（buyerId 与 sellerCompanyNo 二选一）
 * GET /data-trade/bill/subjectInfo
 */
export interface BillBuyerInfoQuery {
  /** 使用方用户ID */
  buyerId?: number | string;
  /** 提供方企业编号 */
  sellerCompanyNo?: number | string;
}

/**
 * 账单-使用方/提供方信息（对齐 Apifox BillBuyerInfoVo）
 * GET /data-trade/bill/subjectInfo
 */
export interface BillBuyerInfoVo {
  buyerId?: number | string;
  /** 主体类别：0 个人，1 企业 */
  subjectCategory?: string;
  /** 个人姓名 */
  realName?: string;
  /** 个人证件号码 */
  certNo?: string;
  /** 个人手机号 */
  phonenumber?: string;
  /** 个人电子邮箱 */
  email?: string;
  /** 个人联系地址 */
  contactAddress?: string;
  orgName?: string;
  /** 证件类型。个人为中文，如公民身份证 */
  certType?: string;
  creditCode?: string;
  registeredAddress?: string;
  registeredCapital?: string;
  establishDate?: string;
  industryType?: string;
  industryTypeSmall?: string;
  businessTermStart?: string;
  businessTermEnd?: string;
  /** 是否长期（1是 0否） */
  businessTermLongTerm?: string;
  /** 法人或其他组织类型 */
  orgType?: string;
  businessScope?: string;
  legalRepName?: string;
  legalRepPhone?: string;
  legalRepEmail?: string;
  legalRepCertNo?: string;
  identityId?: string;
  referrerUserId?: number | string;
  referrerName?: string;
}

/**
 * 【买方-上传支付凭证】弹窗回显
 * GET /data-trade/bill/payInfo/{billId}
 */
export interface BillPayInfoVo {
  billId?: number | string;
  orderId?: number | string;
  orderNo?: string;
  billPeriod?: string;
  productName?: string;
  providerName?: string;
  sellerCompanyNo?: string;
  /** 账期金额 / 订单金额 */
  billAmount?: number | string;
  /** 买方服务费金额 */
  serviceFeeAmount?: number | string;
  paymentStatus?: string | number;
  paymentStatusDesc?: string;
  canPay?: boolean;
  /** 驳回原因（已驳回时回显） */
  rejectReason?: string;
  /** 上传备注回显 */
  remark?: string;
  buyerPaymentVoucherOssId?: string;
  buyerPaymentVoucherName?: string;
  buyerPaymentVoucherUrl?: string;
  buyerServiceFeeVoucherOssId?: string;
  buyerServiceFeeVoucherName?: string;
  buyerServiceFeeVoucherUrl?: string;
  /** 是否存在在途的服务费调整流程，继续签署将作废该流程（需二次确认） */
  needConfirmServiceFeeChange?: boolean;
  /** 是否需要上传服务费支付凭证（false = 服务费金额为 0，隐藏上传组件） */
  needServiceFeeVoucher?: boolean;
}

/** 【买方-上传支付凭证】提交参数（POST /bill/voucher/buyer，JSON body） */
export interface UploadBuyerBillVoucherForm {
  /** 月账单主键ID */
  billId: number | string;
  /** 本次上传备注（选填） */
  remark?: string;
  /** 买方支付凭证 ossId */
  paymentOssId: string;
  /** 买方服务费凭证 ossId */
  serviceFeeOssId: string;
}

/**
 * 【卖方-支付服务费】弹窗回显
 * GET /data-trade/bill/sellerPayInfo/{billId}
 */
export interface BillSellerPayInfoVo {
  /** 月账单主键（提交用） */
  billId?: number | string;
  /** 账期 */
  billPeriod?: string;
  /** 产品名称 */
  productName?: string;
  /** 使用方/买方 */
  buyerName?: string;
  /** 服务费金额 */
  serviceFeeAmount?: number | string;
  /** 账期金额 */
  billAmount?: number | string;
  /** 驳回原因 */
  rejectReason?: string;
  /** 备注 */
  remark?: string;
  /** 服务费支付凭证 */
  sellerServiceFeeVoucherOssId?: string;
  sellerServiceFeeVoucherName?: string;
  sellerServiceFeeVoucherUrl?: string;
  /** 是否存在在途的服务费调整流程，继续签署将作废该流程（需二次确认） */
  needConfirmServiceFeeChange?: boolean;
  /** 是否需要上传服务费支付凭证（false = 服务费金额为 0，隐藏上传组件） */
  needServiceFeeVoucher?: boolean;
}

/**
 * 【卖方-确认支付凭证】弹窗回显
 * GET /data-trade/bill/sellerConfirmInfo/{billId}
 */
export interface BillSellerConfirmInfoVo {
  /** 账期 */
  billPeriod?: string;
  /** 产品名称 */
  productName?: string;
  /** 使用方/买方 */
  buyerName?: string;
  /** 账单金额 */
  billAmount?: number | string;
  /** 备注 */
  remark?: string;
  /** 上传时间 */
  uploadTime?: string;
  /** 支付凭证 */
  buyerPaymentVoucherOssId?: string;
  buyerPaymentVoucherName?: string;
  buyerPaymentVoucherUrl?: string;
  /** 确认/驳回办理用 */
  auditId?: number | string;
  taskId?: number | string;
}

/**
 * 【卖方-确认支付凭证】确认/驳回办理入参
 * POST /billAudit/approve | /billAudit/reject
 */
export interface BillVoucherAuditHandleForm {
  /** 审批单主键（必填） */
  auditId: number | string;
  /** 待办任务 ID */
  taskId?: number | string;
  /** 办理意见；驳回时必填 */
  message?: string;
}

/** 【卖方-支付服务费】提交参数（POST /bill/voucher/seller，JSON body） */
export interface UploadSellerBillVoucherForm {
  /** 月账单主键ID */
  billId: number | string;
  /** 本次上传备注（选填） */
  remark?: string;
  /** 卖方服务费凭证 ossId */
  serviceFeeOssId: string;
}

/** @deprecated 兼容旧引用，请使用 BillListVo */
export type TableProps = BillListVo;
/** @deprecated 兼容旧引用，请使用 BillListQuery */
export type QueryParam = BillListQuery;
