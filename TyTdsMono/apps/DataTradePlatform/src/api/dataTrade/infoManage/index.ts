import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import { AddFormData, NewsFormData, TableRow } from './types';

/**
 * 查询新闻列表
 * @param query 查询条件，后端字段未确定前暂用宽松结构
 */
export const listDataTradeNews = (query?: Record<string, any>): AxiosPromise<TableRow[]> => {
  return request({
    url: 'data-trade/news/list',
    method: 'get',
    params: query
  });
};

/** 查询新闻详情 */
export const getDataTradeNewsDetail = (id: string): AxiosPromise<NewsFormData> => {
  return request({
    url: `data-trade/news/${id}`,
    method: 'get'
  });
};

// 新增新闻
export const addDataTradeNews = (data: AddFormData): AxiosPromise<any> => {
  return request({
    url: 'data-trade/news',
    method: 'post',
    data
  });
};

// 编辑新闻
export const updateDataTradeNews = (data: AddFormData): AxiosPromise<any> => {
  return request({
    url: 'data-trade/news',
    method: 'put',
    data
  });
};

// 新闻上下架
export const updateDataTradeNewsStatus = (id: string, status: string): AxiosPromise<any> => {
  return request({
    url: `data-trade/news/changePublishStatus/${id}/${status}`,
    method: 'put'
  });
};

// 删除新闻
export const deleteDataTradeNews = (id: string): AxiosPromise<any> => {
  return request({
    url: `data-trade/news/${id}`,
    method: 'put'
  });
};
