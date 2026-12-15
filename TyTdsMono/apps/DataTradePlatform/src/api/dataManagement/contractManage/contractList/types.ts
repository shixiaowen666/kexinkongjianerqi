/**
 * 标题：      contractManage/contractList/types.ts
 * 功能：      数商合同清单类型定义
 * 说明：      对接 agreementList / agreementDetail / agreementExport
 * 开发信息：   Updated 2026-07-21
 */

/** 合同状态：0待签订 / 1已签订 / 2已归档 */
export const CONTRACT_AGREEMENT_STATUS = {
  PENDING: '0',
  SIGNED: '1',
  ARCHIVED: '2'
} as const;

/** 合同类型：1线上 / 2线下 */
export const CONTRACT_AGREEMENT_SIGN_TYPE = {
  ONLINE: '1',
  OFFLINE: '2'
} as const;

/** 导出合同方：0买方 / 1卖方 */
export const CONTRACT_AGREEMENT_PARTY_TYPE = {
  BUYER: 0,
  SELLER: 1
} as const;

export type ContractAgreementPartyType = (typeof CONTRACT_AGREEMENT_PARTY_TYPE)[keyof typeof CONTRACT_AGREEMENT_PARTY_TYPE];

/** 导出合同入参 */
export interface ContractAgreementExportQuery {
  /** 合同主键 */
  id: number | string;
  /** 合同方：0买方 / 1卖方 */
  partyType: ContractAgreementPartyType;
}

/** 列表查询入参 */
export interface ContractAgreementListQuery {
  /** 合同编号 */
  agreementNo?: string;
  /** 合同名称 */
  agreementName?: string;
  /** 使用方 / 买方主体名称 */
  buyerName?: string;
  /** 提供方 / 卖方主体名称 */
  sellerName?: string;
  /** 合同类型：1线上 2线下 */
  signType?: string;
  /** 付款方式（字典 payment_method）：1全款；2预付款；3按量计费 */
  paymentMethod?: string;
  /** 合同状态：0待签订 1已签订 2已归档 */
  status?: string;
  /** 签订时间（卖家）- 开始 */
  sellerSignTimeBegin?: string;
  /** 签订时间（卖家）- 结束 */
  sellerSignTimeEnd?: string;
  /** 有效期范围 - 开始 */
  validBeginTime?: string;
  /** 有效期范围 - 结束 */
  validEndTime?: string;
  pageNum?: number;
  pageSize?: number;
  orderByColumn?: string;
  isAsc?: string;
}

/** 列表行 VO（ContractAgreementListVo） */
export interface ContractAgreementListVo {
  /** 合同主键 */
  id?: number | string;
  /** 合同编号 */
  agreementNo?: string;
  /** 合同名称 */
  agreementName?: string;
  /** 关联订单编号 */
  orderNo?: string;
  /** 关联订单 ID（跳转订单详情用） */
  orderId?: number | string;
  /** 关联数字合约 */
  digitalContractNo?: string;
  /** 使用方 */
  buyerName?: string;
  /** 提供方 / 卖方主体名称 */
  sellerName?: string;
  /** 签约方（卖方主体名称，兼容旧字段） */
  sellerCompanyName?: string;
  /** 合同金额 */
  agreementAmount?: number;
  /** 币种 */
  currency?: string;
  /** 合同类型：1线上 2线下 */
  signType?: string;
  /** 合同类型展示 */
  signTypeLabel?: string;
  /** 付款方式（展示文案） */
  paymentMethodLabel?: string;
  /** 合同状态：0待签订 1已签订 2已归档 */
  status?: string;
  /** 合同状态展示 */
  statusLabel?: string;
  /** 签订时间（卖家） */
  sellerSignTime?: string;
  /** 有效期开始 */
  validStartTime?: string;
  /** 有效期结束 */
  validEndTime?: string;
}

/** 详情 VO（ContractAgreementDetailVo） */
export interface ContractAgreementOssFileItem {
  ossId?: string | number;
  fileName?: string;
  fileUrl?: string;
}

export interface ContractAgreementDetailVo {
  id?: number | string;
  agreementNo?: string;
  agreementName?: string;
  orderNo?: string;
  digitalContractNo?: string;
  /** 数字合约名称 */
  digitalContractName?: string;
  /** 数字合约签订时间 */
  digitalSignTime?: string;
  /** 数字合约有效期开始 */
  digitalValidStartTime?: string;
  /** 数字合约有效期结束 */
  digitalValidEndTime?: string;
  signType?: string;
  signTypeLabel?: string;
  productName?: string;
  productNo?: string;
  buyerName?: string;
  /** 买方联系方式 */
  buyerContact?: string;
  buyerPhone?: string;
  sellerCompanyName?: string;
  /** 卖方联系方式 */
  sellerContact?: string;
  sellerPhone?: string;
  /** 合同金额（接口可能返回 number 或数字字符串） */
  agreementAmount?: number | string;
  /** 付款方式（展示文案） */
  paymentMethodLabel?: string;
  /** 出账周期（展示文案） */
  billingCycleLabel?: string;
  currency?: string;
  sellerSignTime?: string;
  buyerSignTime?: string;
  sellerSigned?: boolean;
  buyerSigned?: boolean;
  validStartTime?: string;
  validEndTime?: string;
  /** 卖方合同文件 */
  sellerAgreementOssId?: string | number;
  sellerAgreementOssIdFileName?: string;
  sellerAgreementOssIdFileUrl?: string;
  sellerAgreementOssIdList?: ContractAgreementOssFileItem[];
  sellerFileName?: string | null;
  sellerAgreementUrl?: string;
  /** 买方合同文件 */
  buyerAgreementOssId?: string | number;
  buyerAgreementOssIdFileName?: string;
  buyerAgreementOssIdFileUrl?: string;
  buyerAgreementOssIdList?: ContractAgreementOssFileItem[];
  buyerFileName?: string | null;
  buyerAgreementUrl?: string;
  status?: string;
  statusLabel?: string;
}

/** 列表分页结果 */
export interface ContractAgreementListResult {
  total: number;
  rows: ContractAgreementListVo[];
  code?: number;
  msg?: string;
}

/** 页面查询表单（含仅前端使用的日期控件字段） */
export interface ContractAgreementQueryParam {
  agreementNo: string;
  agreementName: string;
  buyerName: string;
  signType: string;
  /** 付款方式（字典 payment_method） */
  paymentMethod: string;
  status: string;
  /** 签订时间（单日，请求时拆成 begin/end） */
  sellerSignTime: string;
  /** 有效期范围 */
  validPeriod: string[];
  pageNum: number;
  pageSize: number;
}
