/**
 * 标题：      userCenter/contractManage/index.ts
 * 功能：      使用方合同清单 API
 * 说明：      对接 GET agreementList / agreementDetail / agreementExport（买方范围）
 * 开发信息：   Updated 2026-07-21
 */
import request from '@/utils/request';
import type { ContractAgreementDetailVo, ContractAgreementExportQuery, ContractAgreementListQuery, ContractAgreementListResult } from './types';

const baseUrl = '/data-trade/contractTemplateByUser';

/**
 * 查询合同清单列表（使用方）
 * GET /data-trade/contractTemplateByUser/agreementList
 */
export const listUserContractAgreement = (query?: ContractAgreementListQuery): Promise<ContractAgreementListResult> => {
  return request({
    url: `${baseUrl}/agreementList`,
    method: 'get',
    params: query
  });
};

/**
 * 合同详情（使用方范围：仅自己是买方）
 * GET /data-trade/contractTemplateByUser/agreementDetail?id=
 */
export const getUserContractAgreementDetail = (id: number | string): Promise<{ code?: number; msg?: string; data?: ContractAgreementDetailVo }> => {
  return request({
    url: `${baseUrl}/agreementDetail`,
    method: 'get',
    params: { id }
  });
};

/**
 * 导出买方或卖方合同（使用方范围）
 * GET /data-trade/contractTemplateByUser/agreementExport?id=&partyType=
 * partyType：0买方 / 1卖方
 */
export const exportUserContractAgreement = (query: ContractAgreementExportQuery): Promise<Blob> => {
  return request({
    url: `${baseUrl}/agreementExport`,
    method: 'get',
    params: query,
    responseType: 'blob'
  });
};
