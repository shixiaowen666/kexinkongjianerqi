/**
 * 标题：      contractManage/contractTemplate/index.ts
 * 功能：      数商合同模版 API
 * 说明：      对接 GET/POST/PUT/DELETE /data-trade/contractTemplateByDataProvided*
 * 开发信息：   Updated 2026-07-15
 */
import request from '@/utils/request';
import type {
  MerchantContractTemplateFormPayload,
  MerchantContractTemplateListQuery,
  MerchantContractTemplateListResult,
  MerchantContractTemplateVo
} from './types';

const baseUrl = '/data-trade/contractTemplateByDataProvided';

/** 查询合同模版列表（管理员来源 + 本企业自建） */
export const listMerchantContractTemplate = (query?: MerchantContractTemplateListQuery): Promise<MerchantContractTemplateListResult> => {
  return request({
    url: `${baseUrl}/list`,
    method: 'get',
    params: query
  });
};

/** 获取合同模版详细信息 */
export const getMerchantContractTemplate = (id: string | number): Promise<{ code?: number; msg?: string; data?: MerchantContractTemplateVo }> => {
  return request({
    url: `${baseUrl}/${id}`,
    method: 'get'
  });
};

/** 新增合同模版 */
export const addMerchantContractTemplate = (data: MerchantContractTemplateFormPayload): Promise<{ code?: number; msg?: string; data?: null }> => {
  return request({
    url: baseUrl,
    method: 'post',
    data
  });
};

/** 修改合同模版 */
export const updateMerchantContractTemplate = (data: MerchantContractTemplateFormPayload): Promise<{ code?: number; msg?: string; data?: null }> => {
  return request({
    url: baseUrl,
    method: 'put',
    data
  });
};

/** 删除合同模版 */
export const delMerchantContractTemplate = (ids: string | number): Promise<{ code?: number; msg?: string; data?: null }> => {
  return request({
    url: `${baseUrl}/${ids}`,
    method: 'put'
  });
};

/**
 * 上架或下架合同模版
 * @param id 主键
 * @param status 0上架 1下架
 */
export const changeMerchantContractTemplateStatus = (id: string | number, status: number): Promise<{ code?: number; msg?: string; data?: null }> => {
  return request({
    url: `${baseUrl}/changeStatus/${id}`,
    method: 'put',
    params: { status }
  });
};

/** @deprecated 请改从 @/api/dataManagement/contractManage/contractList 引入 */
export { listMerchantContractAgreement, getMerchantContractAgreementDetail, exportMerchantContractAgreement } from '../contractList';
