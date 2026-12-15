/**
 * 标题：      dataTrade/contract/manifest/index.ts
 * 功能：      平台方合同清单 API
 * 说明：      对接 GET agreementList / agreementStat / agreementDetail / agreementExport
 * 开发信息：   Updated 2026-09-07
 */
import request from '@/utils/request';
import type {
  ContractAgreementDetailVo,
  ContractAgreementExportQuery,
  ContractAgreementListQuery,
  ContractAgreementListResult,
  ContractAgreementStatQuery,
  ContractAgreementStatVo
} from './types';

const baseUrl = '/data-trade/contractTemplate';

/**
 * 查询合同清单列表（平台方）
 * GET /data-trade/contractTemplate/agreementList
 */
export const listPlatformContractAgreement = (query?: ContractAgreementListQuery): Promise<ContractAgreementListResult> => {
  return request({
    url: `${baseUrl}/agreementList`,
    method: 'get',
    params: query
  });
};

/**
 * 合同清单统计（合同数量、合同金额合计）
 * GET /data-trade/contractTemplate/agreementStat
 * 筛选条件与列表一致；不传条件时统计全部
 */
export const getPlatformContractAgreementStat = (
  query?: ContractAgreementStatQuery
): Promise<{
  code?: number;
  msg?: string;
  data?: ContractAgreementStatVo;
}> => {
  return request({
    url: `${baseUrl}/agreementStat`,
    method: 'get',
    params: query
  });
};

/**
 * 合同详情（平台方范围：全部合同）
 * GET /data-trade/contractTemplate/agreementDetail?id=
 */
export const getPlatformContractAgreementDetail = (
  id: number | string
): Promise<{ code?: number; msg?: string; data?: ContractAgreementDetailVo }> => {
  return request({
    url: `${baseUrl}/agreementDetail`,
    method: 'get',
    params: { id }
  });
};

/**
 * 导出买方或卖方合同（平台方范围）
 * GET /data-trade/contractTemplate/agreementExport?id=&partyType=
 * partyType：0买方 / 1卖方
 */
export const exportPlatformContractAgreement = (query: ContractAgreementExportQuery): Promise<Blob> => {
  return request({
    url: `${baseUrl}/agreementExport`,
    method: 'get',
    params: query,
    responseType: 'blob'
  });
};

/** @deprecated 请使用 listPlatformContractAgreement */
export const listDataTradeContractManifest = listPlatformContractAgreement;
