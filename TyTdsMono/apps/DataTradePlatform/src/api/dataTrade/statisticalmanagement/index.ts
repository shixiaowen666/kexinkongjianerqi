/**
 * 标题：      index.ts
 * 功能：      统计分析接口
 * 说明：      定义产品、交易、数商统计查询与报表导出接口
 * 当前版本：   1.0
 * 开发信息：   Created by anran 2026-08-08
 */

import request from '@/utils/request';
import type { MerchantStatisticsResponse, ProductStatisticsResponse, StatisticsQuery, TradeStatisticsResponse } from './types';

/**
 * 查询产品分析统计
 * @author anran
 * @date 2026-08-08
 */
export const getProductStatistics = (params?: StatisticsQuery): Promise<ProductStatisticsResponse> => {
  return request({
    url: '/data-trade-portal/statistics/product',
    method: 'get',
    params
  });
};

/**
 * 查询交易分析统计
 * @author anran
 * @date 2026-08-08
 */
export const getTradeStatistics = (params?: StatisticsQuery): Promise<TradeStatisticsResponse> => {
  return request({
    url: '/data-trade-portal/statistics/trade',
    method: 'get',
    params
  });
};

/**
 * 查询数商分析统计
 * @author anran
 * @date 2026-08-08
 */
export const getMerchantStatistics = (params?: StatisticsQuery): Promise<MerchantStatisticsResponse> => {
  return request({
    url: '/data-trade-portal/statistics/merchant',
    method: 'get',
    params
  });
};

/**
 * 导出产品分析报表
 * @author anran
 * @date 2026-08-08
 */
export const exportProductStatistics = (params?: StatisticsQuery): Promise<Blob> => {
  return request({
    url: '/data-trade-portal/statistics/product/export',
    method: 'get',
    params,
    responseType: 'blob'
  });
};

/**
 * 导出交易分析报表
 * @author anran
 * @date 2026-08-08
 */
export const exportTradeStatistics = (params?: StatisticsQuery): Promise<Blob> => {
  return request({
    url: '/data-trade-portal/statistics/trade/export',
    method: 'get',
    params,
    responseType: 'blob'
  });
};

/**
 * 导出数商分析报表
 * @author anran
 * @date 2026-08-08
 */
export const exportMerchantStatistics = (params?: StatisticsQuery): Promise<Blob> => {
  return request({
    url: '/data-trade-portal/statistics/merchant/export',
    method: 'get',
    params,
    responseType: 'blob'
  });
};
