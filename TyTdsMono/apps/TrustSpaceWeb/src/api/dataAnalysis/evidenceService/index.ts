/**
 * 标题：      api/dataAnalysis/evidenceService/index.ts
 * 功能：      存证服务分析 接口
 * 说明：      对接 Apifox「基础支撑模块平台 / 数据相关接口 / 数据源看板 / 存证服务分析」
 *              GET /basic-support/analysis/cert/**
 * 当前版本：  2.0
 * 创建信息：  Created by 郭旭东 on 2026-08-04
 * 修改记录：
 * 修改人：        郭旭东
 * 修改时间：      2026-08-04
 * 修改内容：      补充 mock 看板接口
 * 修改人：        郭旭东
 * 修改时间：      2026-08-07
 * 修改内容：      按蓝湖稿更新 mock：异常排名、分布数据与趋势月季年
 * 修改人：        郭旭东
 * 修改时间：      2026-08-21
 * 修改内容：      移除 mock，对接 overview/trend/pie/bar 真实接口与字段适配
 * 修改人：        郭旭东
 * 修改时间：      2026-08-21
 * 修改内容：      趋势接口改为 POST + 请求体传 startDate/endDate（避免 GET body 丢失）
 * 修改人：        郭旭东
 * 修改时间：      2026-09-15
 * 修改内容：      adaptCertLineChartVO 改为索引对齐，修复跨月重复 X 标签错值
 */
import type { AxiosPromise } from 'axios';
import request from '@/utils/request';
import { adaptAnalysisLineChart } from '@/utils/adaptAnalysisLineChart';
import type {
  CertAnalysisQuery,
  CertBarItemVO,
  CertExceptionRankQuery,
  CertLineChartVO,
  CertOverviewVO,
  CertPieItemVO,
  ChartNameValueVO,
  EvidenceServiceAxisChartVO,
  EvidenceServiceSummaryVO
} from './types';

const BASE = '/basic-support/analysis/cert';

/**
 * 顶部数据统计
 * GET /basic-support/analysis/cert/overview
 */
export const getCertOverview = (): AxiosPromise<CertOverviewVO> => {
  return request({
    url: `${BASE}/overview`,
    method: 'get'
  });
};

/**
 * 存证服务趋势
 * POST /basic-support/analysis/cert/trend（请求体 AnalysisBo：startDate/endDate）
 * 说明：后端 @RequestBody AnalysisBo；GET 带 body 会被丢弃，故用 POST
 */
export const getCertTrend = (data?: CertAnalysisQuery): AxiosPromise<CertLineChartVO> => {
  return request({
    url: `${BASE}/trend`,
    method: 'post',
    data: data || {}
  });
};

/**
 * 服务对象分布饼图
 * GET /basic-support/analysis/cert/service-object-distribution
 */
export const getCertServiceObjectDistribution = (): AxiosPromise<CertPieItemVO[]> => {
  return request({
    url: `${BASE}/service-object-distribution`,
    method: 'get'
  });
};

/**
 * 存证类型分布饼图
 * GET /basic-support/analysis/cert/type-distribution
 */
export const getCertTypeDistribution = (): AxiosPromise<CertPieItemVO[]> => {
  return request({
    url: `${BASE}/type-distribution`,
    method: 'get'
  });
};

/**
 * 存证状态分布（路径仍为 exception-ranking，文档名：存证状态分布）
 * GET /basic-support/analysis/cert/exception-ranking
 */
export const getCertExceptionRanking = (params: CertExceptionRankQuery): AxiosPromise<CertBarItemVO[]> => {
  return request({
    url: `${BASE}/exception-ranking`,
    method: 'get',
    params
  });
};

/**
 * 解析成功率（接口可能返回 "99.7" / "99.7%" / number）
 */
const parseSuccessRate = (raw?: string | number): number => {
  if (raw == null || raw === '') return 0;
  const num = Number(String(raw).replace(/%/g, '').trim());
  return Number.isFinite(num) ? num : 0;
};

/**
 * 将 CertOverviewVo 适配为指标卡结构
 */
export const adaptCertOverview = (raw?: CertOverviewVO | null): EvidenceServiceSummaryVO => {
  return {
    monthEvidenceCount: Number(raw?.monthlyCertCount) || 0,
    serviceObjectCount: Number(raw?.serviceObjectCount) || 0,
    successRate: parseSuccessRate(raw?.successRate),
    queryCount: Number(raw?.queryCount) || 0
  };
};

/**
 * 将 PieVo 列表适配为图表 name/value
 */
export const adaptCertPieList = (list?: CertPieItemVO[] | null): ChartNameValueVO[] => {
  if (!Array.isArray(list)) return [];
  return list
    .map((item) => {
      const name = String(item?.name ?? '').trim();
      const value = Number(item?.value);
      return {
        name: name || '-',
        value: Number.isFinite(value) ? value : 0
      };
    })
    .filter((item) => item.name !== '-' || item.value > 0);
};

/**
 * 将 BarVo 列表适配为横向条图 name/value
 * 字段：axisXLabel / axisYValue
 */
export const adaptCertBarList = (list?: CertBarItemVO[] | null): ChartNameValueVO[] => {
  if (!Array.isArray(list)) return [];
  return list
    .map((item) => {
      const name = String(item?.axisXLabel ?? '').trim();
      const value = Number(item?.axisYValue);
      return {
        name: name || '-',
        value: Number.isFinite(value) ? value : 0
      };
    })
    .filter((item) => item.name !== '-' || item.value > 0);
};

/**
 * 将 LineVO 转为 categories + series
 * 字段：xAxisData / seriesList.data.axisXLabel / axisYValue
 * 跨月重复 X 标签按索引对齐，避免后者覆盖前者
 */
export const adaptCertLineChartVO = (line?: CertLineChartVO | null): EvidenceServiceAxisChartVO => {
  return adaptAnalysisLineChart(line);
};
