/**
 * 标题：      api/connector/usageAnalysis/index.ts
 * 功能：      连接器使用分析 接口
 * 说明：      基础支撑平台-连接器管理-连接器使用分析，概览指标、使用趋势、
 *              连接器明细分页均已对接后端真实接口
 * 当前版本：  1.4
 * 创建信息：  Created by 曹奇虎 on 2026-08-07
 * 修改记录：
 * 修改人：        曹奇虎
 *   - 2026-08-07：新增概览指标、使用趋势、连接器明细 mock 接口
 *   - 2026-08-07：概览与趋势接口支持统计周期参数（快捷周期 / 自定义起止时间）
 *   - 2026-08-07：概览指标对接后端 POST /basic-support/connectorUsageAnalysis/summary
 *   - 2026-08-07：使用趋势对接后端 POST /basic-support/connectorUsageAnalysis/trend
 *   - 2026-08-07：连接器明细对接后端 POST /basic-support/connectorUsageAnalysis/detail/page，移除全部 mock
 */
import type { AxiosPromise } from 'axios';
import request from '@/utils/request';
import type {
  ConnectorUsageAnalysisQuery,
  ConnectorUsageDetailQuery,
  ConnectorUsageDetailVO,
  ConnectorUsageSummaryVO,
  ConnectorUsageTrendPointVO
} from './types';

/**
 * 查询连接器使用分析概览指标
 * POST /basic-support/connectorUsageAnalysis/summary
 * @param data 统计周期（periodType 与 startTime/endTime 二选一，自定义起止时间优先）
 * @returns 连接器总数、数据产品数、数据交付总次数三张指标卡（含环比）
 */
export const getConnectorUsageSummary = (data?: ConnectorUsageAnalysisQuery): AxiosPromise<ConnectorUsageSummaryVO> => {
  return request({
    url: '/basic-support/connectorUsageAnalysis/summary',
    method: 'post',
    data
  });
};

/**
 * 查询连接器使用趋势
 * POST /basic-support/connectorUsageAnalysis/trend
 * @param data 统计周期（periodType 与 startTime/endTime 二选一，自定义起止时间优先）
 * @returns 按时间点的数据产品交付 / 数据产品登记 / 数据资源登记次数
 */
export const getConnectorUsageTrend = (data?: ConnectorUsageAnalysisQuery): AxiosPromise<ConnectorUsageTrendPointVO[]> => {
  return request({
    url: '/basic-support/connectorUsageAnalysis/trend',
    method: 'post',
    data
  });
};

/**
 * 查询连接器明细分页
 * POST /basic-support/connectorUsageAnalysis/detail/page
 * @param data 查询条件（统计周期 + 名称/主体/标识/类型筛选 + 分页与排序）
 * @returns 分页后的连接器明细数据（响应拦截器已剥离 axios 外层，直接得到 { code, msg, rows, total }）
 */
export const listConnectorUsageDetail = (data?: ConnectorUsageDetailQuery): Promise<TableDataInfo<ConnectorUsageDetailVO>> => {
  return request({
    url: '/basic-support/connectorUsageAnalysis/detail/page',
    method: 'post',
    data
  });
};
