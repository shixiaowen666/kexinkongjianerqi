/*
 * 标题：      consultingService/index.ts
 * 功能：      咨询管理 API
 * 开发信息：   Created by 姚磊 2026-07-20
 * 修改记录：
 *   - 2026-07-20：对接咨询管理 API
 */
import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import { ConsultCreatePayload, ConsultDetailVO, ConsultListQuery, ConsultReplyPayload } from './types';

const baseUrl = '/data-trade';

/**
 * 查询咨询列表
 * @param query 查询条件（含分页）
 */
export const getConsultList = (query?: ConsultListQuery): AxiosPromise<any> => {
  return request({
    url: `${baseUrl}/consult/list`,
    method: 'get',
    params: query,
    headers: { 'client-role': 'BuyerUser' }
  });
};

/**
 * 查询咨询详情
 * @param consultId 咨询ID
 */
export const getConsultDetail = (consultId: string | number): AxiosPromise<ConsultDetailVO> => {
  return request({
    url: `${baseUrl}/consult/${consultId}`,
    method: 'get',
    headers: { 'client-role': 'BuyerUser' }
  });
};

/**
 * 新增咨询
 * @param data 咨询信息
 */
export const createConsult = (data: ConsultCreatePayload): AxiosPromise<any> => {
  return request({
    url: `${baseUrl}/consult`,
    method: 'post',
    data,
    headers: { 'client-role': 'BuyerUser' }
  });
};

/**
 * 回复咨询
 * @param data 回复内容
 */
export const replyConsult = (data: ConsultReplyPayload): AxiosPromise<any> => {
  return request({
    url: `${baseUrl}/consult/reply`,
    method: 'post',
    data,
    headers: { 'client-role': 'BuyerUser' }
  });
};

/**
 * 关闭咨询
 * @param data 咨询ID
 */
export const closeConsult = (data: { consultId: number | string }): AxiosPromise<any> => {
  return request({
    url: `${baseUrl}/consult/close`,
    method: 'put',
    data,
    headers: { 'client-role': 'BuyerUser' }
  });
};
