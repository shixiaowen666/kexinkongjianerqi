/*
 * 标题：      experienceStatistics/index.ts
 * 功能：      体验产品统计接口封装
 * 说明：      查询体验订单汇总、趋势、产品类型、热门产品及评分分布
 * 当前版本：   1.0
 * 创建信息：   Created by anran on 2026-08-21
 */
import request from '@/utils/request';
import type {
  ExperienceHotProductVo,
  ExperienceProductTypeVo,
  ExperienceRatingDistributionVo,
  ExperienceStatisticsQuery,
  ExperienceStatisticsResponse,
  ExperienceStatisticsSummaryVo,
  ExperienceStatisticsTrendVo
} from './types';

export type {
  ExperienceHotProductVo,
  ExperienceProductTypeVo,
  ExperienceRatingDistributionVo,
  ExperienceStatisticsQuery,
  ExperienceStatisticsResponse,
  ExperienceStatisticsSummaryVo,
  ExperienceStatisticsTrendVo
} from './types';

const baseUrl = '/data-trade/product_experience/statistics';

/**
 * 查询体验订单汇总统计
 * @author anran
 * @date 2026-08-20
 */
export const getExperienceStatisticsSummary = (
  params: ExperienceStatisticsQuery
): Promise<ExperienceStatisticsResponse<ExperienceStatisticsSummaryVo>> => {
  return request({ url: `${baseUrl}/summary`, method: 'get', params });
};

/**
 * 查询体验订单趋势
 * @author anran
 * @date 2026-08-20
 */
export const getExperienceStatisticsTrend = (
  params: ExperienceStatisticsQuery
): Promise<ExperienceStatisticsResponse<ExperienceStatisticsTrendVo[]>> => {
  return request({ url: `${baseUrl}/trend`, method: 'get', params });
};

/**
 * 查询体验产品类型占比
 * @author anran
 * @date 2026-08-20
 */
export const getExperienceProductTypeStatistics = (
  params: ExperienceStatisticsQuery
): Promise<ExperienceStatisticsResponse<ExperienceProductTypeVo[]>> => {
  return request({ url: `${baseUrl}/productType`, method: 'get', params });
};

/**
 * 查询热门体验产品
 * @author anran
 * @date 2026-08-20
 */
export const getExperienceHotProducts = (params: ExperienceStatisticsQuery): Promise<ExperienceStatisticsResponse<ExperienceHotProductVo[]>> => {
  return request({ url: `${baseUrl}/hotProducts`, method: 'get', params });
};

/**
 * 查询体验订单评分分布
 * @author anran
 * @date 2026-08-20
 */
export const getExperienceRatingDistribution = (
  params: ExperienceStatisticsQuery
): Promise<ExperienceStatisticsResponse<ExperienceRatingDistributionVo[]>> => {
  return request({ url: `${baseUrl}/ratingDistribution`, method: 'get', params });
};
