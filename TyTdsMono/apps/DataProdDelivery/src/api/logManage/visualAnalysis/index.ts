/**
 * 标题：      api/logManage/visualAnalysis/index.ts
 * 功能：      日志可视化分析 接口
 * 说明：      基础支撑平台-日志管理-日志可视化分析（/trustspace-server-data-delivery/operLog/*logStatistics）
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
  LogAgreementStatisticsVo,
  LogSourceStatisticsVo,
  LogStatisticsVo,
  LogTendencyStatisticsVo,
  LogVisualAnalysisQuery
} from './types';

export * from './types';

const BASE_URL = '/trustspace-server-data-delivery/operLog';

/**
 * 日志数量统计（总量 + 各类型）
 * 接口路径：GET /trustspace-server-data-delivery/operLog/logStatistics
 */
export const getLogStatistics = (query: LogVisualAnalysisQuery): AxiosPromise<{ data: LogStatisticsVo } | LogStatisticsVo> => {
  return request({
    url: `${BASE_URL}/logStatistics`,
    method: 'get',
    params: query
  });
};

/**
 * 采集源日志数量统计
 * 接口路径：GET /trustspace-server-data-delivery/operLog/source/logStatistics
 */
export const getLogSourceStatistics = (
  query: LogVisualAnalysisQuery
): AxiosPromise<{ data: LogSourceStatisticsVo } | LogSourceStatisticsVo> => {
  return request({
    url: `${BASE_URL}/source/logStatistics`,
    method: 'get',
    params: query
  });
};

/**
 * 协议类型日志数量统计
 * 接口路径：GET /trustspace-server-data-delivery/operLog/agreement/logStatistics
 */
export const getLogAgreementStatistics = (
  query: LogVisualAnalysisQuery
): AxiosPromise<{ data: LogAgreementStatisticsVo } | LogAgreementStatisticsVo> => {
  return request({
    url: `${BASE_URL}/agreement/logStatistics`,
    method: 'get',
    params: query
  });
};

/**
 * 日志数量趋势分析
 * 接口路径：GET /trustspace-server-data-delivery/operLog/tendency/logStatistics
 */
export const getLogTendencyStatistics = (
  query: LogVisualAnalysisQuery
): AxiosPromise<{ data: LogTendencyStatisticsVo } | LogTendencyStatisticsVo> => {
  return request({
    url: `${BASE_URL}/tendency/logStatistics`,
    method: 'get',
    params: query
  });
};
