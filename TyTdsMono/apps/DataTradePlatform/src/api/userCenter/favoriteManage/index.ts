import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import { CollectQuery } from './types';

const baseUrl = '/data-trade';

/** 使用方中心身份请求头（收藏管理为使用方专有功能） */
const buyerHeaders = { 'client-role': 'BuyerUser' };

/**
 * @date 2026-07-16
 * @author 姚磊
 * 查询收藏列表
 * @param query 查询条件
 */
export const getCollectList = (query?: CollectQuery): AxiosPromise<any> => {
  return request({
    url: `${baseUrl}/collect/list`,
    method: 'get',
    params: query,
    headers: buyerHeaders
  });
};

/**
 * @date 2026-07-16
 * @author 姚磊
 * 取消收藏
 * @param id 收藏主键 id，多个用逗号拼接
 */
export const deleteCollect = (id: string | number | Array<string | number>): AxiosPromise<any> => {
  const ids = Array.isArray(id) ? id.join(',') : id;
  return request({
    url: `${baseUrl}/collect/${ids}`,
    method: 'put',
    headers: buyerHeaders
  });
};
