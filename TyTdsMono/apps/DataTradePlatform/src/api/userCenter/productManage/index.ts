import request from '@/utils/request';
import { AxiosPromise } from 'axios';

/**
 * 产品管理列表查询接口
 * @param query 查询条件，后端字段未确定前暂用宽松结构
 */
export const getList = (query?: Record<string, any>): AxiosPromise<any[]> => {
  return request({
    url: '/userCenter/productManage/list',
    method: 'get',
    params: query
  });
};
/**
 * 评价接口
 * @param id 产品记录主键
 */
export const evaluate = (id: string): AxiosPromise<any[]> => {
  return request({
    url: '/userCenter/productManage/evaluate',
    method: 'post',
    params: { id }
  });
};
