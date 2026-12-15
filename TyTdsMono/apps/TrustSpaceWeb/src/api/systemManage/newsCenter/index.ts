/**
 * 标题：         index.ts
 * 功能：         新闻中心 API 接口
 * 说明：         封装新闻中心相关的所有 HTTP 请求
 * 当前版本：     1.0
 * 创建信息：     Created by 李杰 on 2026-07-03
 */

import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import { NewsCenterQuery, NewsCenterVO, NewsCenterForm } from './types';

/**
 * 查询新闻中心列表
 * @param query 查询参数
 * @returns 新闻中心列表数据
 */
export const fetchNewsCenterList = (query?: NewsCenterQuery): AxiosPromise<TableDataInfo<NewsCenterVO>> => {
  return request({
    url: '/basic-support/pressCenter/list',
    method: 'get',
    params: query
  });
};

/**
 * 查询新闻中心详情
 * @param centerId 新闻中心主键
 * @returns 新闻中心详情数据
 */
export const getNewsCenterDetail = (centerId: number): AxiosPromise<NewsCenterVO> => {
  return request({
    url: `/basic-support/pressCenter/${centerId}`,
    method: 'get'
  });
};

/**
 * 新增新闻中心
 * @param data 新闻中心表单数据
 * @returns 操作结果
 */
export const postNewsCenter = (data: NewsCenterForm) => {
  return request({
    url: '/basic-support/pressCenter',
    method: 'post',
    data
  });
};

/**
 * 修改新闻中心
 * @param data 新闻中心表单数据
 * @returns 操作结果
 */
export const putNewsCenter = (data: NewsCenterForm) => {
  return request({
    url: '/basic-support/pressCenter',
    method: 'put',
    data
  });
};

/**
 * 删除新闻中心
 * @param centerId 新闻中心主键
 * @returns 操作结果
 */
export const deleteNewsCenter = (centerId: number) => {
  return request({
    url: `/basic-support/pressCenter/${centerId}`,
    method: 'put'
  });
};

/**
 * 批量删除新闻中心
 * @param centerIds 新闻中心主键数组
 * @returns 操作结果
 */
export const batchDeleteNewsCenter = (centerIds: number[]) => {
  return request({
    url: `/basic-support/pressCenter/${centerIds.join(',')}`,
    method: 'put'
  });
};

/**
 * 导出新闻中心列表
 * @param query 查询参数
 * @returns 导出文件
 */
export const exportNewsCenterList = (query?: NewsCenterQuery) => {
  return request({
    url: '/basic-support/pressCenter/export',
    method: 'post',
    params: query,
    responseType: 'blob'
  });
};
