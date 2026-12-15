import request from '@/utils/request';
import { AxiosPromise } from 'axios';

const BASE_URL = '/data-trade/dataPropertyAnalysis';

/** 统计分析公共查询条件 */
export interface DataPropertyAnalysisQuery {
  /** 统计起始时间 */
  startTime?: string;
  /** 统计结束时间（不包含） */
  endTime?: string;
}

/** 登记类型饼图 VO */
export interface DataPropertyRegistrationPieVo {
  /** 登记类型编码 */
  registrationType?: string;
  /** 登记类型描述 */
  registrationTypeText?: string;
  /** 登记数量 */
  registrationCount?: number;
}

/** 登记状态分布 VO */
export interface DataPropertyStatusPieVo {
  /** 登记状态编码 */
  propertyStatus?: string;
  /** 登记状态描述 */
  propertyStatusText?: string;
  /** 数量 */
  value?: number;
}

/** 异议情况统计 VO */
export interface DataPropertyObjectionStatVo {
  /** 异议状态编码：0待处理 1已审定(无效) 2已审定(有效) */
  objectionStatus?: string;
  /** 异议状态中文描述 */
  objectionStatusText?: string;
  /** 异议数 */
  objectionCount?: number;
}

/** 按日期统计 VO */
export interface DataPropertyDailyStatVo {
  /** 统计日期（yyyy-MM-dd） */
  date?: string;
  /** 登记数 */
  registrationCount?: number;
  /** 登记数文本描述 */
  registrationCountText?: string;
  /** 已颁证数 */
  certificateCount?: number;
  /** 已颁证数文本描述 */
  certificateCountText?: string;
}

/**
 * 登记类型饼图查询
 */
export const getRegistrationTypePie = (
  data: DataPropertyAnalysisQuery
): AxiosPromise<{ data?: DataPropertyRegistrationPieVo[] }> => {
  return request({
    url: `${BASE_URL}/registrationTypePie`,
    method: 'post',
    data
  });
};

/**
 * 按日期统计登记数与颁证数
 */
export const getDailyStat = (
  data: DataPropertyAnalysisQuery
): AxiosPromise<{ data?: DataPropertyDailyStatVo[] }> => {
  return request({
    url: `${BASE_URL}/dailyStat`,
    method: 'post',
    data
  });
};

/**
 * 登记状态分布统计
 */
export const getPropertyStatusPie = (
  data: DataPropertyAnalysisQuery
): AxiosPromise<{ data?: DataPropertyStatusPieVo[] }> => {
  return request({
    url: `${BASE_URL}/propertyStatusPie`,
    method: 'post',
    data
  });
};

/**
 * 异议情况统计
 */
export const getObjectionStat = (
  data: DataPropertyAnalysisQuery
): AxiosPromise<{ data?: DataPropertyObjectionStatVo[] }> => {
  return request({
    url: `${BASE_URL}/objectionStat`,
    method: 'post',
    data
  });
};
