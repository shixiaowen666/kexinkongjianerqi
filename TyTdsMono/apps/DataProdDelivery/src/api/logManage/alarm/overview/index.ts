/**
 * 标题：      api/logManage/alarm/overview/index.ts
 * 功能：      告警总览 接口
 * 说明：      基础支撑平台-日志管理-日志告警-告警总览（/trustspace-server-data-delivery/alert/record/statistics/*）
 * 当前版本：  1.1
 * 创建信息：  Created by 郭旭东 on 2026-08-03
 * 修改记录：
 * 修改人：        杨一良
 *   -  2026-08-03：补充概览与图表查询方法（mock）
 *   -  2026-08-14：联调替换为真实统计接口
 */
import request from '@/utils/request';
import type { AxiosPromise } from 'axios';
import type {
  AlarmLevelStatVo,
  AlarmMetricStatVo,
  AlarmOverviewQuery,
  AlarmOverviewVo,
  AlarmSourceStatVo,
  AlarmTrendPointVo
} from './types';

export * from './types';

const BASE_URL = '/trustspace-server-data-delivery/alert/record/statistics';

/**
 * 查询告警总数及 P0、P1、P2 数量
 * 接口路径：GET /trustspace-server-data-delivery/alert/record/statistics/summary
 */
export const getAlarmOverview = (query: AlarmOverviewQuery): AxiosPromise<{ data: AlarmOverviewVo }> => {
  return request({
    url: `${BASE_URL}/summary`,
    method: 'get',
    params: query
  });
};

/**
 * 查询告警数量趋势
 * 接口路径：GET /trustspace-server-data-delivery/alert/record/statistics/trend
 */
export const getAlarmTrend = (query: AlarmOverviewQuery): AxiosPromise<{ data: AlarmTrendPointVo[] }> => {
  return request({
    url: `${BASE_URL}/trend`,
    method: 'get',
    params: query
  });
};

/**
 * 查询告警来源分布
 * 接口路径：GET /trustspace-server-data-delivery/alert/record/statistics/source
 */
export const getAlarmSourceStat = (query: AlarmOverviewQuery): AxiosPromise<{ data: AlarmSourceStatVo[] }> => {
  return request({
    url: `${BASE_URL}/source`,
    method: 'get',
    params: query
  });
};

/**
 * 查询各监控指标告警数量
 * 接口路径：GET /trustspace-server-data-delivery/alert/record/statistics/metric
 */
export const getAlarmMetricStat = (query: AlarmOverviewQuery): AxiosPromise<{ data: AlarmMetricStatVo[] }> => {
  return request({
    url: `${BASE_URL}/metric`,
    method: 'get',
    params: query
  });
};

/**
 * 查询各级别告警占比
 * 接口路径：GET /trustspace-server-data-delivery/alert/record/statistics/level
 */
export const getAlarmLevelStat = (query: AlarmOverviewQuery): AxiosPromise<{ data: AlarmLevelStatVo[] }> => {
  return request({
    url: `${BASE_URL}/level`,
    method: 'get',
    params: query
  });
};
