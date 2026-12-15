/**
 * 标题：      api/home/index.ts
 * 功能：      后台首页统计接口
 * 说明：      GET /basic-support/home-page/statistics
 * 当前版本：  1.0
 * 创建信息：  Created by 杨一良 on 2026-10-19
 */
import request from '@/utils/request';
import type { AxiosPromise } from 'axios';
import type { HomePageStatisticsVo } from './types';

export * from './types';

/**
 * 查询首页统计
 * 接口路径：GET /basic-support/home-page/statistics
 * @returns 用户、资源、产品数量及登记类型、登记状态分布
 */
export const getHomePageStatistics = (): AxiosPromise<{ data: HomePageStatisticsVo }> => {
  return request({
    url: '/basic-support/home-page/statistics',
    method: 'get'
  });
};
