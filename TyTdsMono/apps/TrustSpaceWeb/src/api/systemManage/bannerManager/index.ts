import request from '@/utils/request';
import { AxiosPromise } from 'axios';

/**
 * 查询 Banner 列表
 * @param query 查询条件，后端字段未确定前暂用宽松结构
 */
export const listBanner = (query?: any): AxiosPromise<[]> => {
  return request({
    url: '/systemManage/banner/list',
    method: 'get',
    params: query
  });
};
