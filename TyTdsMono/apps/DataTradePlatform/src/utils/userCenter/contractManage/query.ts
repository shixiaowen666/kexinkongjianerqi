/**
 * 标题：      query.ts
 * 功能：      使用方合同列表查询入参组装
 * 说明：      将表单中的日期范围控件拆成接口查询字段（不做 VO 字段重命名映射）
 * 开发信息：   Created by 郭旭东 2026-07-21
 */
import type { ContractAgreementListQuery, UserContractAgreementQueryParam } from '@/api/userCenter/contractManage/types';

/** 由表单条件组装列表接口入参 */
export const buildUserContractListQuery = (queryParams: UserContractAgreementQueryParam): ContractAgreementListQuery => {
  const [sellerSignTimeBegin, sellerSignTimeEnd] = queryParams.signTimeRange?.length === 2 ? queryParams.signTimeRange : ['', ''];
  const [validBeginTime, validEndTime] = queryParams.validPeriod?.length === 2 ? queryParams.validPeriod : ['', ''];
  return {
    agreementNo: queryParams.agreementNo || undefined,
    agreementName: queryParams.agreementName || undefined,
    sellerName: queryParams.sellerName || undefined,
    signType: queryParams.signType || undefined,
    status: queryParams.status || undefined,
    sellerSignTimeBegin: sellerSignTimeBegin || undefined,
    sellerSignTimeEnd: sellerSignTimeEnd || undefined,
    validBeginTime: validBeginTime || undefined,
    validEndTime: validEndTime || undefined,
    pageNum: queryParams.pageNum,
    pageSize: queryParams.pageSize
  };
};
