/**
 * 标题：      contract/template/index.ts
 * 功能：      合同模板管理 API
 * 说明：      对接 list / add / update / delete / changeStatus / detail / count 合同模板接口
 * 开发信息：   Updated 2026-07-20
 */
import request from '@/utils/request';
import type {
  ContractTemplateCountData,
  ContractTemplateCountQuery,
  ContractTemplateFormPayload,
  ContractTemplateListQuery,
  ContractTemplateListResult,
  DtContractTemplateVo
} from './types';

const baseUrl = '/data-trade';

/**
 * 查询合同模板列表
 * @param query 查询条件（含分页）
 */
export const listDataTradeContractTemplate = (query?: ContractTemplateListQuery): Promise<ContractTemplateListResult> => {
  return request({
    url: `${baseUrl}/contractTemplate/list`,
    method: 'get',
    params: query
  });
};

/**
 * 合同模板来源 Tab 数量统计
 * @param query 查询条件（不含分页与来源）
 * @returns data.value 为全部；data.value0 / value1… 对应来源字典枚举
 */
export const countContractTemplate = (
  query?: ContractTemplateCountQuery
): Promise<{ code?: number; msg?: string; data?: ContractTemplateCountData }> => {
  return request({
    url: `${baseUrl}/contractTemplate/count`,
    method: 'get',
    params: query
  });
};

/**
 * 新增合同模板
 * @param data 模板表单
 */
export const addContractTemplate = (data: ContractTemplateFormPayload): Promise<{ code?: number; msg?: string; data?: null }> => {
  return request({
    url: `${baseUrl}/contractTemplate`,
    method: 'post',
    data
  });
};

/**
 * 修改合同模板
 * @param data 模板表单（含 id）
 */
export const updateContractTemplate = (data: ContractTemplateFormPayload): Promise<{ code?: number; msg?: string; data?: null }> => {
  return request({
    url: `${baseUrl}/contractTemplate`,
    method: 'put',
    data
  });
};

/**
 * 删除合同模板
 * @param ids 主键，多个用逗号分隔
 */
export const delContractTemplate = (ids: string | number): Promise<{ code?: number; msg?: string; data?: null }> => {
  return request({
    url: `${baseUrl}/contractTemplate/${ids}`,
    method: 'put'
  });
};

/**
 * 合同模板上架/下架
 * @param id 主键
 * @param status 0上架 1下架
 */
export const changeContractTemplateStatus = (id: string | number, status: number): Promise<{ code?: number; msg?: string; data?: null }> => {
  return request({
    url: `${baseUrl}/contractTemplate/changeStatus/${id}`,
    method: 'put',
    params: { status }
  });
};

/**
 * 查询合同模板详情
 * @param id 主键
 */
export const getContractTemplate = (id: string | number): Promise<{ code?: number; msg?: string; data?: DtContractTemplateVo }> => {
  return request({
    url: `${baseUrl}/contractTemplate/${id}`,
    method: 'get'
  });
};
