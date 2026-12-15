import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import type { BasicRouteNodeReportListVo, Request as RouteNodeReportRequest, Response as RouteNodeReportResponse } from './types';

/**
 * 查询路由节点上报列表
 * @param query 查询条件
 */
export const listRouteNodeReport = (query?: RouteNodeReportRequest): Promise<RouteNodeReportResponse> => {
  return request({
    url: '/basic-support/routeNodeReport/list',
    method: 'get',
    params: query
  });
};

/**
 * 查询连接器组网列表
 * @param query 查询条件，后端字段未确定前暂用宽松结构
 */
export const listConnectorNetwork = (query?: Record<string, any>): AxiosPromise<any[]> => {
  return request({
    url: '/connector/network/list',
    method: 'get',
    params: query
  });
};

/**
 * 查询连接器组网详情
 * @param id 组网配置主键
 */
export const getConnectorNetwork = (id: string | number): AxiosPromise<any> => {
  return request({
    url: `/connector/network/${id}`,
    method: 'get'
  });
};

/**
 * 保存连接器组网配置
 * @param data 表单数据，后端字段未确定前暂用宽松结构
 */
export const saveConnectorNetwork = (data: Record<string, any>) => {
  return request({
    url: '/connector/network',
    method: 'post',
    data
  });
};

/**
 * 同步连接器组网配置
 * @param id 组网配置主键
 */
export const syncConnectorNetwork = (id: string | number) => {
  return request({
    url: `/connector/network/${id}/sync`,
    method: 'post'
  });
};

export type { BasicRouteNodeReportListVo };
