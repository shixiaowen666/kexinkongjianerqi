import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import type { DemandItem, DemandListItem, DemandListQuery, DemandPublishParams, DemandRespondParams } from './types';

/**
 * @date 2026-07-20
 * @author 黄斌斌
 * 接口描述：需求列表查询
 */
export const getDemandList = (params: DemandListQuery): AxiosPromise<DemandListItem[]> => {
  return request({
    url: '/trustspace-server-data-trade-portal/trade/demand/list',
    method: 'get',
    params
  });
};

/**
 * @date 2026-07-20
 * @author 黄斌斌
 * 需求发布
 */
export const publishDemand = (params: DemandPublishParams) => {
  return request({
    url: '/trustspace-server-data-trade-portal/trade/demand/save',
    method: 'post',
    data: params
  });
};

/**
 * @date 2026-07-20
 * @author 黄斌斌
 * 接口描述：需求详情
 */
export const getDemandDetail = (id: string): AxiosPromise<DemandItem> => {
  return request({
    url: `/trustspace-server-data-trade-portal/trade/demand/detail/${id}`,
    method: 'get'
  });
};

/**
 * @date 2026-07-20
 * @author 黄斌斌
 * 接口描述：响应需求
 */
export const respondDemand = (params: DemandRespondParams) => {
  return request({
    url: '/trustspace-server-data-trade-portal/trade/demand/response/submit',
    method: 'post',
    data: params
  });
};
