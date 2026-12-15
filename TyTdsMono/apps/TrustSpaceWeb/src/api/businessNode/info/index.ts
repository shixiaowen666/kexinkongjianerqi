import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import type { BusinessNodeEditRequest } from './types';

/**
 * @date 2026-07-08
 * @author 曹奇虎
 * 查询业务节点信息列表
 * @param query 查询条件
 */
export const listBusinessNode = (query?: Record<string, any>): AxiosPromise<any> => {
  return request({
    url: '/basic-support/node/list',
    method: 'get',
    params: query
  });
};

/**
 * @date 2026-07-08
 * @author 曹奇虎
 * 导出业务节点信息列表
 * @param data 查询条件
 */
export const exportBusinessNodeList = (data?: Record<string, any>): AxiosPromise<any> => {
  return request({
    url: '/basic-support/node/export',
    method: 'post',
    data,
    responseType: 'blob'
  });
};

/**
 * @date 2026-07-08
 * @author 曹奇虎
 * 查询业务节点详情
 * @param 参数nodeId 业务节点主键
 */
export const getBusinessNode = (query: any): AxiosPromise<any> => {
  return request({
    url: `/basic-support/node/serviceNodeDetails`,
    method: 'get',
    params: query
  });
};

/**
 * @date 2026-07-08
 * @author 曹奇虎
 * 新增业务节点
 * @param data 表单数据
 */
export const addBusinessNode = (data: Record<string, any>) => {
  return request({
    url: '/basic-support/node',
    method: 'post',
    data
  });
};

/**
 * @date 2026-07-08
 * @author 曹奇虎
 * 业务节点禁用/注销
 * @param data ServiceNodeBo 请求体
 */
export const changeBusinessNodeStatus = (data: Record<string, any>) => {
  return request({
    url: '/basic-support/node/changeStatus',
    method: 'put',
    data
  });
};
/**
 * @date 2026-07-08
 * @author 曹奇虎
 * 业务节点注销
 * @param data ServiceNodeBo 请求体
 */
export const cancelBusinessNode = (data: Record<string, any>) => {
  return request({
    url: '/basic-support/node/back',
    method: 'put',
    data
  });
};
/**
 * @date 2026-07-08
 * @author 曹奇虎
 * 修改业务节点信息
 * @param data ServiceNodeBo 请求体
 */
export const updateBusinessNode = (data: BusinessNodeEditRequest) => {
  return request({
    url: '/basic-support/node',
    method: 'put',
    data
  });
};
