/**
 * 标题：      api/dataAnalysis/participant/index.ts
 * 功能：      参与主体分析 接口
 * 说明：      基础支撑平台-数据分析管理-参与主体分析
 *              对接 POST /basic-support/analysis/participant/**
 * 当前版本：  2.2
 * 创建信息：  Created by 郭旭东 on 2026-08-04
 * 修改记录：
 * 修改人：        郭旭东
 * 修改时间：      2026-08-10
 * 修改内容：      移除 mock，对接饼图/折线/柱状/活跃度/认证分页真实接口
 * 修改人：        郭旭东
 * 修改时间：      2026-08-10
 * 修改内容：      改为 POST；图表走 AnalysisBo 请求体，认证分页仍走 query
 * 修改人：        郭旭东
 * 修改时间：      2026-08-11
 * 修改内容：      adaptLineChartVO 按接口字段 xaxis/yvalue/xaxisData 映射
 * 修改人：        郭旭东
 * 修改时间：      2026-08-12
 * 修改内容：      对齐最新文档：分页拆 query/body；BarVo 适配 axisXLabel/yValue；LineVO 优先驼峰字段
 * 修改人：        郭旭东
 * 修改时间：      2026-09-15
 * 修改内容：      adaptLineChartVO 改为索引对齐，修复跨月重复「15日」等标签被 Map 覆盖导致首点错值
 */
import type { AxiosPromise } from 'axios';
import request, { download } from '@/utils/request';
import { adaptAnalysisLineChart } from '@/utils/adaptAnalysisLineChart';
import type {
  ChartNameValueVO,
  LineChartVO,
  ParticipantActivityRankVO,
  ParticipantAnalysisQuery,
  ParticipantAuthPageQuery,
  ParticipantAuthVO,
  ParticipantAxisChartVO,
  ParticipantBarItemVO,
  SubjectActiveItemVO
} from './types';

const BASE = '/basic-support/analysis/participant';

/**
 * 主体类型分布饼图
 * POST /basic-support/analysis/participant/pie
 */
export const getParticipantTypePie = (data?: ParticipantAnalysisQuery): AxiosPromise<ChartNameValueVO[]> => {
  return request({
    url: `${BASE}/pie`,
    method: 'post',
    data
  });
};

/**
 * 主体增长趋势折线图
 * POST /basic-support/analysis/participant/line
 */
export const getParticipantGrowthLine = (data?: ParticipantAnalysisQuery): AxiosPromise<LineChartVO> => {
  return request({
    url: `${BASE}/line`,
    method: 'post',
    data
  });
};

/**
 * 行业领域 TOP10 柱状图
 * POST /basic-support/analysis/participant/bartop
 */
export const getParticipantIndustryBarTop = (data?: ParticipantAnalysisQuery): AxiosPromise<ParticipantBarItemVO[]> => {
  return request({
    url: `${BASE}/bartop`,
    method: 'post',
    data
  });
};

/**
 * 参与主体活跃度 TOP10
 * POST /basic-support/analysis/participant/active
 */
export const getParticipantActivityTop = (data?: ParticipantAnalysisQuery): AxiosPromise<SubjectActiveItemVO[]> => {
  return request({
    url: `${BASE}/active`,
    method: 'post',
    data
  });
};

/**
 * 分页查询认证信息（主体类型分布「查看详情」）
 * POST /basic-support/analysis/participant/page
 * pageNum/pageSize 走 query，筛选条件走 AnalysisBo body
 */
export const listParticipantAuthPage = (
  query: ParticipantAuthPageQuery = {} as ParticipantAuthPageQuery
): Promise<TableDataInfo<ParticipantAuthVO>> => {
  const { pageNum, pageSize, orderByColumn, isAsc, ...bo } = query;
  return request({
    url: `${BASE}/page`,
    method: 'post',
    params: { pageNum, pageSize, orderByColumn, isAsc },
    data: bo
  });
};

/**
 * 导出认证信息列表
 * POST /basic-support/analysis/participant/export（AnalysisBo body，无需分页）
 */
export const exportParticipantAuthPage = (data?: Omit<ParticipantAuthPageQuery, 'pageNum' | 'pageSize'>) => {
  return download(`${BASE}/export`, data || {}, `参与主体认证信息_${Date.now()}.xlsx`);
};

/**
 * 将后端 LineVO 转为图表组件使用的 categories + series
 * 字段对齐接口：xAxisData / seriesList.data.axisXLabel / axisYValue
 * 跨月重复 X 标签按索引对齐，避免后者覆盖前者
 */
export const adaptLineChartVO = (line?: LineChartVO | null): ParticipantAxisChartVO => {
  return adaptAnalysisLineChart(line);
};

/**
 * 将行业 TOP BarVo 列表适配为横向条图使用的 name/value
 * 字段对齐接口：axisXLabel / axisYValue
 */
export const adaptIndustryBarTopList = (list?: ParticipantBarItemVO[] | null): ChartNameValueVO[] => {
  if (!Array.isArray(list)) {
    return [];
  }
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
 * 将活跃度接口项转为表格展示行
 */
export const adaptActivityRankList = (list?: SubjectActiveItemVO[] | null): ParticipantActivityRankVO[] => {
  if (!Array.isArray(list)) {
    return [];
  }
  return list.map((item, index) => ({
    rank: Number(item.rankNum) || index + 1,
    entityName: item.identityName || '-',
    entityType: item.identityTypeName || '-',
    industry: item.industryCategoryName || '-',
    activityScore: Number(item.totalActivityScore) || 0,
    tradeScale: Number(item.tradeTotal) || 0
  }));
};
