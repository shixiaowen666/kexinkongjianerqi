import request from '@/utils/request';
import type { AxiosPromise } from 'axios';
import type {
  AlarmItemVO,
  AlarmOverviewVO,
  AlarmPageQuery,
  AlarmStatisticsQuery,
  AlarmTrendVO,
  DeliveryOrderPageVO,
  DeliveryOrderQuery,
  DeliveryStatisticsQuery,
  DeliveryStatisticsVO,
  TradeStatisticsQuery,
  TradeStatisticsVO
} from './types';

/**
 * 查询交付统计分析大盘
 * @author anran
 * @date 2026-08-10
 */
export const getDeliveryStatistics = (query?: DeliveryStatisticsQuery): AxiosPromise<DeliveryStatisticsVO> => {
  return request({
    url: '/data-delivery/order/delivery/analysis',
    method: 'get',
    params: query
  });
};

/**
 * 分页查询交付订单
 * @author anran
 * @date 2026-08-10
 */
export const getDeliveryOrderList = (query: DeliveryOrderQuery): AxiosPromise<DeliveryOrderPageVO[]> => {
  return request({
    url: '/data-delivery/order/delivery/orderList',
    method: 'get',
    params: query
  });
};

/**
 * 查询交易数据分析大盘
 * @author anran
 * @date 2026-08-11
 */
export const getTradeStatistics = (query?: TradeStatisticsQuery): AxiosPromise<TradeStatisticsVO> => {
  return request({
    url: '/data-delivery/bill/statistics/analysis',
    method: 'get',
    params: query
  });
};

/**
 * 查询预警概览
 * @author anran
 * @date 2026-08-10
 */
export const getAlarmOverview = (query?: AlarmStatisticsQuery): AxiosPromise<AlarmOverviewVO> => {
  return request({
    url: '/data-delivery/abnormal/alarmStat/overview',
    method: 'get',
    params: query
  });
};

/**
 * 查询预警趋势�?
 * @author anran
 * @date 2026-08-10
 */
export const getAlarmTrend = (query?: AlarmStatisticsQuery): AxiosPromise<AlarmTrendVO[]> => {
  return request({
    url: '/data-delivery/abnormal/alarmStat/trend',
    method: 'get',
    params: query
  });
};

/**
 * 分页查询预警明细列表
 * @author anran
 * @date 2026-08-10
 */
export const getAlarmPageList = (query: AlarmPageQuery): AxiosPromise<AlarmItemVO[]> => {
  return request({
    url: '/data-delivery/abnormal/alarmStat/pageList',
    method: 'get',
    params: query
  });
};

/**
 * 查询预警详情
 * @author anran
 * @date 2026-08-10
 */
export const getAlarmDetail = (alarmId: string): AxiosPromise<AlarmItemVO> => {
  return request({
    url: '/data-delivery/abnormal/alarmStat/detail',
    method: 'get',
    params: { alarmId }
  });
};
