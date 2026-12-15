import request from '@/utils/request';
import { AxiosPromise } from 'axios';

/**
 * 查询数据产品列表
 * @param query 查询参数，未确定前可使用任意结构
 */
export const listDataTradeContractDataProduct = (query?: Record<string, any>): AxiosPromise<any[]> => {
  return request({
    url: '/data-trade/specialZone/product/candidate/list',
    method: 'get',
    params: query
  });
};

/**
 * 查询数据产品详情
 * @param id 数据产品 ID
 */
export const getDataTradeContractDataProduct = (id: string | number): AxiosPromise<any> => {
  return request({
    url: `/data-trade/specialZone/product/detail/${id}`,
    method: 'get'
  });
};
