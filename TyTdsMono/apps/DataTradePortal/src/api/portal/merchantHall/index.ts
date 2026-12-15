import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import { QueryParams } from './types';

/**
 * @date 2026-07-20
 * @author 黄斌斌
 * 接口描述：查询商家列表
 */
export const getDemandList = (params: QueryParams): AxiosPromise<[]> => {
  return request({
    url: '/data-trade-portal/merchant/list',
    method: 'get',
    params
  });
};

/**
 * @date 2026-07-20
 * @author 黄斌斌
 * 接口描述：获取商家详情
 */
export const getDemandDetail = (id: string): AxiosPromise<any> => {
  return request({
    url: `/data-trade-portal/merchant/${id}`,
    method: 'get'
  });
};
