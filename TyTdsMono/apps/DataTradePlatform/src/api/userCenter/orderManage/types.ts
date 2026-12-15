/*
 * 标题：      orderManage/types.ts
 * 功能：      订单管理 API 类型定义
 * 开发信息：   Created by 李杰 2026-07-08
 * 修改记录：
 * 修改人：     李杰
 *   - 2026-07-15：根据真实接口文档更新类型定义
 */

/** 电子合约信息 */
export interface TraderOrderContractVo {
  id: number;
  orderId: number;
  orderNo: string;
  contractNo: string; // 合约标识
  contractName: string; // 合约名称
  contractFile: string; // 合约文件
  contractJson: string; // 合约JSON字符串
  signTime: string; // 签署时间
  validStartTime: string; // 有效期开始时间
  validEndTime: string; // 有效期结束时间
  createTime: string;
  updateTime: string;
}

/** 电子合同信息 */
export interface TraderOrderAgreementVo {
  id: number;
  orderId: number;
  orderNo: string;
  agreementNo: string; // 合同编号
  agreementName: string; // 合同名称
  agreementAmount: number; // 合同金额
  buyerSignTime: string; // 买方签订时间
  sellerSignTime: string; // 卖方签订时间
  validStartTime: string; // 有效期开始时间
  validEndTime: string; // 有效期结束时间
  buyerFileName?: string; // 买方合同文件名称
  sellerFileName?: string; // 卖方合同文件名称
  buyerAgreementOssId?: string | number; // 买方合同文件 OSS ID
  sellerAgreementOssId?: string | number; // 卖方合同文件 OSS ID
  buyerAgreementUrl: string; // 买方合同文件URL
  sellerAgreementUrl: string; // 卖方合同文件URL
  signType: string; // 合同签署方式：1线上，2线下
  contractTemplateNo: string; // 合同模板编号
  status: string; // 合同状态：0待签定；1已签订；2已归档
  paymentMethod?: string; // 付款方式：1全款；2预付款；3按量计费
  paymentStages?: Array<{
    amount: number | string;
    payTime?: string;
  }>; // 预付款/按量计费分期付款阶段
  traderOrderContractVo?: TraderOrderContractVo | null; // 关联数字合约信息（按订单ID查询）
}

/** 订单文件凭证 */
export interface TraderOrderFileVo {
  id: number;
  orderId: number;
  orderNo: string;
  fileType: string; // 文件类型
  fileName: string; // 文件名称
  fileUrl: string; // 文件URL
  ossId: number; // OSS对象存储主键
  originalName: string; // 文件原始名称
  fileSuffix: string; // 文件后缀名
  fileSize: number; // 文件大小（字节）
  version: number; // 文件版本号
  isCurrent: string; // 是否当前版本：0-历史版本；1-当前版本
  remark: string; // 备注
  createTime: string;
  updateTime: string;
}

/** 订单行（接口返回） */
export interface TraderOrderVo {
  orderId: number;
  orderNo: string;
  productId: number;
  productNo: string; // 产品编号
  productName: string;
  buyerId: number;
  buyerName: string;
  sellerCompanyNo: string; // 卖方主体身份标识
  sellerCompanyName: string; // 卖方主体名称
  sellerCompanyType: string; // 卖方主体类型：0个人,1企业
  totalAmount: number;
  usage: string;
  currency: string;
  orderStatus: number; // 订单状态
  deliveryMethod: number; // 交付方式
  orderType?: string | number; // 订单类型：1-正式订单，2-体验订单（字典 orderType）
  industryCatCode: string; // 行业分类code
  industryCatName: string; // 行业名称
  buyerConnNo: string; // 买方连接器标识
  sellerConnNo: string; // 卖方连接器标识
  upTime: string;
  validStartTime: string;
  validEndTime: string;
  remark: string;
  createTime: string;
  updateTime: string;
  quantity: number; // 数量
  buyerFeeAmount: number; // 买方服务费金额
  sellerFeeAmount: number; // 卖方服务费金额
  signType?: string; // 合同签署方式：1线上，2线下（根层级字段）
  isComment?: boolean; // 是否已评价：false-未评价，true-已评价（后端返回字段名为 isComment）
  isCommented?: string | number; // 是否已评价：0-未评价，1-已评价（兼容旧字段名，已废弃）
  traderOrderContractVo: TraderOrderContractVo | null; // 电子合约信息（包含contractNo）
  traderOrderAgreementVo: TraderOrderAgreementVo | null; // 电子合同信息
  traderOrderFileVoList: TraderOrderFileVo[]; // 费用支付凭证
  buyerPaymentVoucher?: TraderOrderFileVo | null; // 买方当前支付凭证（payment_buyer）
  sellerPaymentVoucher?: TraderOrderFileVo | null; // 卖方当前支付凭证（payment_seller）
  buyerServiceFeeVoucher?: TraderOrderFileVo | null; // 买方当前服务费凭证（service_fee_buyer）
  sellerServiceFeeVoucher?: TraderOrderFileVo | null; // 卖方当前服务费凭证（service_fee_seller）
}

/** /traderOrder/list 接口返回 */
export interface TraderOrderListResult {
  total: number;
  rows: TraderOrderVo[];
  code: number;
  msg: string;
}

/** 订单列表查询参数 */
export interface TraderOrderQuery {
  /** 订单号 */
  orderNo?: string;
  /** 产品名称/标识 */
  productKeyword?: string;
  /** 提供方/标识 */
  providerKeyword?: string;
  /** 交付方式 */
  deliveryMethod?: string;
  /** 订单类型：1-正式订单，2-体验订单（字典 order_type） */
  orderType?: string | number;
  /** 付款方式（字典 payment_method）：1全款；2预付款；3按量计费 */
  paymentMethod?: string;
  /** 订单状态 */
  orderStatus?: number;
  /** 行业分类codes（数组） */
  industryCatCodes?: string[];
  /** 创建时间开始 */
  beginCreateTime?: string;
  /** 创建时间结束 */
  endCreateTime?: string;
  /** 排序列 */
  orderByColumn?: string;
  /** 排序方向：desc或asc */
  isAsc?: string;
  /** 分页参数 */
  pageNum: number;
  pageSize: number;
}
