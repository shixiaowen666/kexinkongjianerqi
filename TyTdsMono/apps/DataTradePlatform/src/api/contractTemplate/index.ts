/*
 * 标题：      contractTemplate/index.ts
 * 功能：      合同模版管理 API
 * 开发信息：   Created by 李杰 2026-07-16
 * 修改记录：
 * 修改人：     李杰
 *   - 2026-07-16：创建合同模版API接口
 */
import request from '@/utils/request';
import type { ContractTemplateVo, ContractTemplateQuery, TableDataInfo } from './types';

/**
 * 查询合同模版列表
 * @param query 查询条件
 */
export const fetchContractTemplateList = (query?: ContractTemplateQuery) => {
  return request<TableDataInfo<ContractTemplateVo>>({
    url: '/data-trade/contractTemplate/list',
    method: 'get',
    params: query
  });
};

/**
 * 当前卖家可选合同模版（管理员已发布 + 本企业已发布）
 * 返回数组，不分页
 */
export const fetchSellerSelectableContractTemplates = () => {
  return request<ContractTemplateVo[]>({
    url: '/data-trade/contractTemplateByDataProvided/sellerSelectableList',
    method: 'get'
  });
};
