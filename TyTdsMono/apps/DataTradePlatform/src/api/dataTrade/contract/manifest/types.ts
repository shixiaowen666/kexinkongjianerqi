/**
 * 标题：      dataTrade/contract/manifest/types.ts
 * 功能：      平台方合同清单类型
 * 说明：      对接 agreementList / agreementStat / agreementDetail / agreementExport
 * 开发信息：   Updated 2026-09-07
 */

export {
  CONTRACT_AGREEMENT_STATUS,
  CONTRACT_AGREEMENT_SIGN_TYPE,
  CONTRACT_AGREEMENT_PARTY_TYPE,
  type ContractAgreementPartyType,
  type ContractAgreementExportQuery,
  type ContractAgreementListQuery,
  type ContractAgreementListVo,
  type ContractAgreementDetailVo,
  type ContractAgreementListResult
} from '@/api/dataManagement/contractManage/contractList/types';

import type { ContractAgreementListQuery } from '@/api/dataManagement/contractManage/contractList/types';

/**
 * 合同清单统计查询入参
 * 与 agreementList 筛选字段一致（不含分页）；不传则统计全部
 * @see GET /data-trade/contractTemplate/agreementStat
 */
export type ContractAgreementStatQuery = Omit<ContractAgreementListQuery, 'pageNum' | 'pageSize' | 'orderByColumn' | 'isAsc'> & {
  /** 订单 ID（可选） */
  orderId?: number | string;
};

/** 合同清单统计 VO */
export interface ContractAgreementStatVo {
  /** 合同数量 */
  agreementCount?: number;
  /** 合同金额合计 */
  agreementAmount?: number;
}

/** 平台方列表查询表单 */
export interface PlatformContractAgreementQueryParam {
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
