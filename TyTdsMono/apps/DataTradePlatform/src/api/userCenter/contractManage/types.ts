/**
 * 标题：      userCenter/contractManage/types.ts
 * 功能：      使用方合同清单类型
 * 说明：      与数商侧 ContractAgreement* VO 字段一致；对接 ByUser 接口
 * 开发信息：   Updated 2026-07-21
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

/** 使用方列表查询表单（含仅前端使用的日期控件字段） */
export interface UserContractAgreementQueryParam {
  agreementNo: string;
  agreementName: string;
  /** 签约方 / 提供方 */
  sellerName: string;
  signType: string;
  status: string;
  /** 签订时间范围 */
  signTimeRange: string[];
  /** 有效期范围 */
  validPeriod: string[];
  pageNum: number;
  pageSize: number;
}
