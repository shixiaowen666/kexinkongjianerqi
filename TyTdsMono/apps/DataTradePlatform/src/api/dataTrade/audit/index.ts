/**
 * 标题：      audit/index.ts
 * 功能：      订单审核 API
 * 说明：      订单审核相关接口
 * 当前版本：  1.0
 * 创建信息：  Created by 李杰 on 2026-07-23
 * 修改记录：
 * 修改人：    李杰
 *   - 2026-06-18：创建订单审核API文件
 */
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

/**
 * 下载OSS对象存储文件
 * @param ossId OSS对象ID
 * @returns 文件blob
 */
export const downloadOssFile = (ossId: string | number) => {
  return request({
    url: `/resource/oss/download/${ossId}`,
    method: 'get',
    responseType: 'blob'
  });
};
