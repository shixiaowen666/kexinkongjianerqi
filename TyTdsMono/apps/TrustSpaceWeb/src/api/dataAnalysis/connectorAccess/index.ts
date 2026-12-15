/**
 * 标题：      api/dataAnalysis/connectorAccess/index.ts
 * 功能：      连接器接入分析 接口
 * 说明：      基础支撑平台-数据分析管理-连接器接入分析
 *              对接 POST /basic-support/analysis/connector/**
 * 当前版本：  2.1
 * 创建信息：  Created by 郭旭东 on 2026-08-04
 * 修改记录：
 * 修改人：        郭旭东
 * 修改时间：      2026-08-07
 * 修改内容：      按蓝湖稿更新 mock：接入/调用趋势含月季年，类型占比对齐稿面数值
 * 修改人：        郭旭东
 * 修改时间：      2026-08-12
 * 修改内容：      移除 mock，对接 summary/pie/accessLine/callLine 真实接口
 * 修改人：        郭旭东
 * 修改时间：      2026-08-12
 * 修改内容：      pie 接口支持 AnalysisBo 时间区间
 * 修改人：        郭旭东
 * 修改时间：      2026-08-12
 * 修改内容：      对接 page/export 详情列表接口
 * 修改人：        郭旭东
 * 修改时间：      2026-09-15
 * 修改内容：      adaptLineChartVO 改为索引对齐，修复跨月重复 X 标签错值
 */
import type { AxiosPromise } from 'axios';
import request, { download } from '@/utils/request';
import { adaptAnalysisLineChart } from '@/utils/adaptAnalysisLineChart';
import type {
  ChartNameValueVO,
  ConnectorAccessDetailVO,
  ConnectorAccessPageQuery,
  ConnectorAccessSummaryVO,
  ConnectorAnalysisQuery,
  ConnectorAxisChartVO,
  LineChartVO
} from './types';

const BASE = '/basic-support/analysis/connector';

/**
 * 顶部概览（连接器在线分析）
 * POST /basic-support/analysis/connector/summary
 */
export const getConnectorSummary = (): AxiosPromise<ConnectorAccessSummaryVO> => {
  return request({
    url: `${BASE}/summary`,
    method: 'post'
  });
};

/**
 * 连接器类型占比（字典 connector_type）
 * POST /basic-support/analysis/connector/pie
 */
export const getConnectorTypePie = (data?: ConnectorAnalysisQuery): AxiosPromise<ChartNameValueVO[]> => {
  return request({
    url: `${BASE}/pie`,
    method: 'post',
    data
  });
};

/**
 * 连接器接入趋势折线图
 * POST /basic-support/analysis/connector/accessLine
 */
export const getConnectorAccessLine = (data?: ConnectorAnalysisQuery): AxiosPromise<LineChartVO> => {
  return request({
    url: `${BASE}/accessLine`,
    method: 'post',
    data
  });
};

/**
 * 连接器调用趋势折线图
 * POST /basic-support/analysis/connector/callLine
 */
export const getConnectorCallLine = (data?: ConnectorAnalysisQuery): AxiosPromise<LineChartVO> => {
  return request({
    url: `${BASE}/callLine`,
    method: 'post',
    data
  });
};

/**
 * 分页查询连接器接入统计（在线分析「查看详情」）
 * POST /basic-support/analysis/connector/page
 * pageNum/pageSize 走 query，筛选条件走 BasicConnConnectorBo body
 */
export const listConnectorAccessPage = (
  query?: ConnectorAccessPageQuery
): Promise<TableDataInfo<ConnectorAccessDetailVO>> => {
  const { pageNum, pageSize, orderByColumn, isAsc, ...bo } = query || {};
  return request({
    url: `${BASE}/page`,
    method: 'post',
    params: { pageNum, pageSize, orderByColumn, isAsc },
    data: bo
  });
};

/**
 * 导出连接器接入统计
 * POST /basic-support/analysis/connector/export（无需分页参数）
 */
export const exportConnectorAccessPage = (data?: Omit<ConnectorAccessPageQuery, 'pageNum' | 'pageSize'>) => {
  return download(`${BASE}/export`, data || {}, `连接器接入统计_${Date.now()}.xlsx`);
};

/**
 * 将后端 LineVO 转为图表组件使用的 categories + series
 * 字段对齐接口：xAxisData / seriesList.data.axisXLabel / axisYValue
 * 跨月重复 X 标签按索引对齐，避免后者覆盖前者
 */
export const adaptLineChartVO = (line?: LineChartVO | null): ConnectorAxisChartVO => {
  return adaptAnalysisLineChart(line);
};
