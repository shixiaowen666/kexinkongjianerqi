/**
 * 标题：      consultingService/index.ts
 * 功能：      咨询管理 API
 * 说明：      对接 GET /data-trade/consult/list、GET /data-trade/consult/{consultId}、POST /data-trade/consult/reply、DELETE /data-trade/consult/{consultId}
 * 开发信息：   Updated 2026-07-20
 */
import request from '@/utils/request';
import type { ConsultDetailVO, ConsultListQuery, ConsultListResult, ConsultReplyPayload } from './types';

const baseUrl = '/data-trade';

/**
 * 查询咨询列表
 * @param query 查询条件（含分页）
 */
export const listConsult = (query?: ConsultListQuery): Promise<ConsultListResult> => {
  return request({
    url: `${baseUrl}/consult/list`,
    method: 'get',
    params: query
  });
};

/**
 * 查询咨询详情
 * @param consultId 咨询 ID
 */
export const getConsultDetail = (consultId: string | number): Promise<{ code?: number; msg?: string; data?: ConsultDetailVO }> => {
  return request({
    url: `${baseUrl}/consult/${consultId}`,
    method: 'get'
  });
};

/**
 * 回复咨询
 * @param data 回复内容
 */
export const replyConsult = (data: ConsultReplyPayload): Promise<{ data?: number | string; code?: number; msg?: string }> => {
  return request({
    url: `${baseUrl}/consult/reply`,
    method: 'post',
    data
  });
};

/**
 * 删除咨询
 * @param consultId 咨询 ID
 */
export const delConsult = (consultId: string | number): Promise<{ data?: null; code?: number; msg?: string }> => {
  return request({
    url: `${baseUrl}/consult/${consultId}`,
    method: 'put'
  });
};
