/**
 * 标题：      contractManage/contractList/index.ts
 * 功能：      数商合同清单 API
 * 说明：      对接 GET agreementList / agreementDetail / agreementExport（数商卖方范围）
 * 开发信息：   Updated 2026-07-21
 */
import request from '@/utils/request';
import type { ContractAgreementDetailVo, ContractAgreementExportQuery, ContractAgreementListQuery, ContractAgreementListResult } from './types';

const baseUrl = '/data-trade/contractTemplateByDataProvided';

/**
 * 查询合同清单列表（数商）
 * GET /data-trade/contractTemplateByDataProvided/agreementList
 */
export const listMerchantContractAgreement = (query?: ContractAgreementListQuery): Promise<ContractAgreementListResult> => {
  return request({
    url: `${baseUrl}/agreementList`,
    method: 'get',
    params: query
  });
};

/**
 * 合同详情（数商范围：仅自己是卖方）
 * GET /data-trade/contractTemplateByDataProvided/agreementDetail?id=
 */
export const getMerchantContractAgreementDetail = (
  id: number | string
): Promise<{ code?: number; msg?: string; data?: ContractAgreementDetailVo }> => {
  return request({
    url: `${baseUrl}/agreementDetail`,
    method: 'get',
    params: { id }
  });
};

/**
 * 导出买方或卖方合同（数商范围）
 * GET /data-trade/contractTemplateByDataProvided/agreementExport?id=&partyType=
 * partyType：0买方 / 1卖方
 */
export const exportMerchantContractAgreement = (query: ContractAgreementExportQuery): Promise<Blob> => {
  return request({
    url: `${baseUrl}/agreementExport`,
    method: 'get',
    params: query,
    responseType: 'blob'
  });
};
