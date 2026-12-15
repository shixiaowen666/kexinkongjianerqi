import request from '@/utils/request';
import { AxiosPromise } from 'axios';

/**
 * 查询订单审核列表
 * @param query 查询条件，后端字段未确定前暂用宽松结构
 */
export const listDataTradeAudit = (query?: Record<string, any>): AxiosPromise<any[]> => {
  return request({
    url: '/dataTrade/audit/list',
    method: 'get',
    params: query
  });
};

/**
 * 查询订单审核详情
 * @param id 审核订单主键
 */
export const getDataTradeAudit = (id: string | number): AxiosPromise<any> => {
  return request({
    url: `/dataTrade/audit/${id}`,
    method: 'get'
  });
};

/**
 * 提交订单审核结果
 * @param data 审核数据，后端字段未确定前暂用宽松结构
 */
export const submitDataTradeAudit = (data: Record<string, any>) => {
  return request({
    url: '/dataTrade/audit',
    method: 'put',
    data
  });
};
