/**
 * 标题：      orderManagement/types.ts
 * 功能：      订单管理类型定义
 * 说明：      订单合同相关接口类型定义
 * 当前版本：  1.0
 * 创建信息：  Created by 李杰 on 2026-07-23
 * 修改记录：
 * 修改人：    李杰
 *   - 2026-07-23：创建订单管理类型定义文件，包含确认合同信息相关类型
 *   - 2026-07-30：新增数字合约签署相关类型定义
 */

/** 付款方式：1全款（默认）；2预付款；3按量计费 */
export const PAYMENT_METHOD = {
  FULL: '1',
  PREPAY: '2',
  PAY_AS_YOU_GO: '3'
} as const;

/** 出账周期：1按月；2按季；3按年 */
export const BILLING_CYCLE = {
  MONTH: '1',
  QUARTER: '2',
  YEAR: '3'
} as const;

/** 合同状态：0待签定；1已签订；2已归档 */
export const AGREEMENT_STATUS = {
  PENDING: '0',
  SIGNED: '1',
  ARCHIVED: '2'
} as const;

/** 合同签署方式：1线上；2线下 */
export const SIGN_TYPE = {
  ONLINE: '1',
  OFFLINE: '2'
} as const;

/**
 * 数字合约状态枚举
 * @description 数字合约在流转过程中的各种状态
 */
export const DIGITAL_CONTRACT_STATUS = {
  /** 草稿 */
  DRAFT: 'draft',
  /** 协商中 */
  NEGOTIATING: 'negotiating',
  /** 待买方签署 */
  PENDING_BUYER_SIGN: 'pending_buyer_sign',
  /** 已备案 */
  FILED: 'filed',
  /** 履行中 */
  PERFORMING: 'performing',
  /** 已终止 */
  TERMINATED: 'terminated'
} as const;

/** 数字合约状态类型 */
export type DigitalContractStatusType = (typeof DIGITAL_CONTRACT_STATUS)[keyof typeof DIGITAL_CONTRACT_STATUS];

export interface AgreementPaymentStage {
  /** 阶段付款金额（元） */
  amount: number;
  /** 付款时间，格式 yyyy-MM-dd */
  payTime?: string;
}

/**
 * 确认合同信息回显VO
 * 接口：GET /agreement/confirmInfo/{orderId}
 */
export interface TraderOrderAgreementVo {
  /** 主键ID */
  id?: number;
  /** 订单ID */
  orderId?: number;
  /** 订单编号 */
  orderNo?: string;
  /** 合同编号 */
  agreementNo?: string;
  /** 合同名称 */
  agreementName?: string;
  /** 产品名称（回显用，取自订单，非合同表字段） */
  productName?: string;
  /** 合同金额 */
  agreementAmount?: number;
  /** 买方签订时间 */
  buyerSignTime?: string;
  /** 卖方签订时间 */
  sellerSignTime?: string;
  /** 有效期开始时间 */
  validStartTime?: string;
  /** 有效期结束时间 */
  validEndTime?: string;
  /** 买方合同文件ossId */
  buyerAgreementOssId?: string;
  /** 卖方合同文件ossId */
  sellerAgreementOssId?: string;
  /** 买方合同文件名称 */
  buyerFileName?: string;
  /** 卖方合同文件名称 */
  sellerFileName?: string;
  /** 买方合同文件URL */
  buyerAgreementUrl?: string;
  /** 卖方合同文件URL */
  sellerAgreementUrl?: string;
  /** 合同签署方式：1线上，2线下 */
  signType?: string;
  /** 合同模板编号 */
  contractTemplateNo?: string;
  /** 合同状态：0待签定；1已签订；2已归档 */
  status?: string;
  /** 付款方式：1全款（默认）；2预付款；3按量计费 */
  paymentMethod?: string;
  /** 预付金额（付款方式为预付款时必填） */
  prepaidAmount?: number;
  /** 出账周期：1按月；2按季；3按年（预付款、按量计费时使用） */
  billingCycle?: string;
  /** 按量计费按周期的分期付款阶段 */
  paymentStages?: AgreementPaymentStage[];
  /** 定价方式：按周期或按次数 */
  pricingWay?: string;
  /** 单次价格或周期价格（预付款场景） */
  price?: number;
  /** 计量单位 */
  pricingUnit?: string;
  /** 预付款按周期可用次数 */
  availableTimes?: number;
}

/**
 * 确认合同信息回显响应
 */
export interface TraderOrderAgreementResult {
  code?: number;
  msg?: string;
  data?: TraderOrderAgreementVo;
}

/**
 * 确认合同信息提交DTO
 * 接口：POST /agreement/confirm
 */
export interface AgreementConfirmDto {
  /** 合同主键ID */
  id: string;
  /** 合同金额 */
  agreementAmount: number;
  /** 付款方式：1全款（默认）；2预付款；3按量计费 */
  paymentMethod: string;
  /** 预付金额（付款方式为预付款时必填） */
  prepaidAmount: number;
  /** 出账周期：1按月；2按季；3按年（预付款、按量计费时使用） */
  billingCycle: string;
  /** 定价方式：按周期或按次数 */
  pricingWay: string;
  /** 单次价格或预付款周期价格 */
  price: number;
  /** 按量计费按周期的分期付款阶段 */
  paymentStages?: AgreementPaymentStage[];
  /** 计量单位 */
  pricingUnit: string;
  /** 预付款按周期可用次数 */
  availableTimes?: number;
  /** 有效期开始时间 */
  validStartTime: string;
  /** 有效期结束时间 */
  validEndTime: string;
}

/**
 * 通用响应（无数据）
 */
export interface RVoid {
  code?: number;
  msg?: string;
  data?: null;
}

/**
 * 订单开通/凭证审核请求参数
 * 接口：POST /traderOrder/open
 */
export interface OrderOpenParams {
  /** 订单ID（必填） */
  orderId: number;
  /** 订单编号（合同上传等场景使用） */
  orderNo?: string;
  /** 签署方：buyer-买方；seller-卖方（合同上传等场景使用） */
  partyRole?: string;
  /** 文件类型（文件上传场景使用） */
  fileType?: string;
  /** 是否审核通过（财务审核、平台管理员审核时必填；确认/开通可不传） */
  approved?: boolean;
  /** 审核备注（驳回时建议填写） */
  auditRemark?: string;
}

/**
 * 数字合约签署前置查询响应VO
 * 接口：GET /contract/sign/guide/{orderId}
 * @description 返回合约状态；草稿态同时返回合约编号。合约不存在返回 null。
 */
export interface DigitalContractSignGuideVo {
  /** 合约状态码（null表示合约不存在） */
  status: DigitalContractStatusType | null;
  /** 合约编号（仅草稿态返回，便于前端继续编辑） */
  contractNo?: string;
  /** 跳转地址（协商中状态时返回，用于跳转到协商页面） */
  redirectUrl?: string;
}

/**
 * 数字合约签署前置查询响应
 */
export interface RDigitalContractSignGuideVo {
  code?: number;
  msg?: string;
  data?: DigitalContractSignGuideVo | null;
}

/**
 * 创建数字合约请求参数
 * 接口：POST /contract/sign
 */
export interface CreateDigitalContractParams {
  /** 订单ID（必填） */
  orderId: number;
  /** 订单编号（必填） */
  orderNo: string;
  /** 买方名称（必填） */
  buyerName: string;
  /** 买方连接器标识（必填） */
  buyerConnNo: string;
  /** 产品名称（必填） */
  productName: string;
  /** 卖方主体名称（必填） */
  sellerCompanyName: string;
  /** 卖方连接器标识（必填） */
  sellerConnNo: string;
  /** 当前页面访问主机（IP/域名，不含端口） */
  pageAccessIp?: string;
}

/**
 * 创建数字合约响应VO
 * @description 调用京东数字合约服务创建空白合约，返回合约标识与编辑跳转地址
 */
export interface DigitalContractSignVo {
  /** 合约标识（来自对方平台） */
  contractNo: string;
  /** 跳转签署平台编辑页地址（本平台按配置拼接，非对方创建接口返回） */
  editUrl: string;
}

/**
 * 创建数字合约响应
 */
export interface RDigitalContractSignVo {
  code?: number;
  msg?: string;
  data?: DigitalContractSignVo;
}
