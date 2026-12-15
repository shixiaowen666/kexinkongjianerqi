/**
 * 标题：      api/trustspace/stat/index.ts
 * 功能：      经营分析接口（/trustspace/stat/**，10 端点）
 * 说明：      spaceId 省略时后端取 X-Space-Id（request.ts 自动附加）；管理员传 spaceId=0 表示全部空间。
 *             导出走 proxy.download(TOPIC_EXPORT_URL, params, fileName)（POST + blob）。
 * 当前版本：   2.0
 * 创建信息：   AI研发（W6） 2026-12-12
 */
import request from '@sx2a/utils/request';
import type { AxiosPromise } from 'axios';
import type {
  StatQuery,
  TsStatDistributionVo,
  TsStatGrowthVo,
  TsStatOverviewVo,
  TsStatRebuildVo,
  TsStatTargetBo,
  TsStatTargetVo,
  TsStatTopItemVo,
  TsStatTopicVo,
  TsStatTrendPointVo
} from './types';

export const TOPIC_EXPORT_URL = '/trustspace/stat/topic/export';

export const getStatOverview = (params: StatQuery = {}): AxiosPromise<TsStatOverviewVo> =>
  request({ url: '/trustspace/stat/overview', method: 'get', params });

export const getStatTrend = (params: StatQuery = {}): AxiosPromise<TsStatTrendPointVo[]> =>
  request({ url: '/trustspace/stat/trend', method: 'get', params });

export const getStatDistribution = (params: StatQuery = {}): AxiosPromise<TsStatDistributionVo[]> =>
  request({ url: '/trustspace/stat/distribution', method: 'get', params });

export const getStatTop = (params: StatQuery = {}): AxiosPromise<TsStatTopItemVo[]> =>
  request({ url: '/trustspace/stat/top', method: 'get', params });

export const getStatTopic = (params: StatQuery = {}): AxiosPromise<TsStatTopicVo> =>
  request({ url: '/trustspace/stat/topic', method: 'get', params });

export const getStatGrowth = (params: StatQuery = {}): AxiosPromise<TsStatGrowthVo> =>
  request({ url: '/trustspace/stat/growth', method: 'get', params });

export const listStatTarget = (params: { spaceId?: number | string; periodType?: string; periodPrefix?: string } = {}): AxiosPromise<TsStatTargetVo[]> =>
  request({ url: '/trustspace/stat/target', method: 'get', params });

export const saveStatTarget = (data: TsStatTargetBo): AxiosPromise<number | string> =>
  request({ url: '/trustspace/stat/target', method: 'put', data });

export const rebuildStat = (date?: string): AxiosPromise<TsStatRebuildVo> =>
  request({ url: '/trustspace/stat/rebuild', method: 'post', params: date ? { date } : {} });
