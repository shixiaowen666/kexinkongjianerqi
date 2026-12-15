import request from '@/utils/request';
import type { AxiosPromise } from 'axios';
import type { NewsListQuery, TableDataInfoNewsInfoVo, RNewsInfoVo } from './types';

/** 查询新闻列表（GET /news/list） */
export const getNewsList = (params: NewsListQuery): AxiosPromise<TableDataInfoNewsInfoVo> => {
  return request({
    url: '/data-trade-portal/news/list',
    method: 'get',
    params
  });
};

/** 获取新闻详情（GET /news/{infoId}） */
export const getNewsDetail = (infoId: number | string): AxiosPromise<RNewsInfoVo> => {
  return request({
    url: `/data-trade-portal/news/${infoId}`,
    method: 'get'
  });
};

/** 增加新闻浏览量（PUT /news/viewCount/add/{infoId}） */
export const addViewCount = (infoId: number | string): AxiosPromise<{ code: number; msg: string }> => {
  return request({
    url: `/data-trade-portal/news/viewCount/add/${infoId}`,
    method: 'put'
  });
};
