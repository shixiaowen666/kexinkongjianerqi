import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import { DetailResponse } from './types';

// 查询咨询列表
export function getConsultingServiceList(params: any): AxiosPromise<any> {
  return request({
    url: 'data-trade/consult/list',
    method: 'get',
    params
  });
}

// 获取咨询详情
export function getConsultingServiceDetail(consultId: number): AxiosPromise<DetailResponse> {
  return request({
    url: 'data-trade/consult/' + consultId,
    method: 'get'
  });
}

// 回复咨询
export function replyConsultingService(data: { consultId: number; content: string }): AxiosPromise<any> {
  return request({
    url: 'data-trade/consult/reply',
    method: 'post',
    data
  });
}

// 关闭咨询
export function closeConsultingService(data: { consultId: number }): AxiosPromise<any> {
  return request({
    url: 'data-trade/consult/close',
    method: 'put',
    data
  });
}

// 删除咨询
export function deleteConsultingService(consultId: number): AxiosPromise<any> {
  return request({
    url: 'data-trade/consult/' + consultId,
    method: 'put'
  });
}
