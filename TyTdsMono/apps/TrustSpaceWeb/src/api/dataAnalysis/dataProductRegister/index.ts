/**
 * 标题：      api/dataAnalysis/dataProductRegister/index.ts
 * 功能：      数据产品登记分析 接口
 * 说明：      基础支撑平台-数据分析管理-数据产品登记分析
 *              对接 POST /basic-support/analysis/product/**
 * 当前版本：  2.1
 * 创建信息：  Created by 郭旭东 on 2026-08-04
 * 修改记录：
 * 修改人：        郭旭东
 * 修改时间：      2026-08-07
 * 修改内容：      按蓝湖稿更新 mock：产品格式/登记趋势含月季年
 * 修改人：        郭旭东
 * 修改时间：      2026-08-12
 * 修改内容：      移除 mock，对接 pie/bar/line 真实接口与字段适配
 * 修改人：        郭旭东
 * 修改时间：      2026-08-12
 * 修改内容：      补充来源分布详情 page/export 接口
 * 修改人：        郭旭东
 * 修改时间：      2026-09-15
 * 修改内容：      adaptLineChartVO 改为索引对齐，修复跨月重复 X 标签错值
 */
import type { AxiosPromise } from 'axios';
import request, { download } from '@/utils/request';
import { adaptAnalysisLineChart } from '@/utils/adaptAnalysisLineChart';
import type {
  ChartNameValueVO,
  DataProductAnalysisQuery,
  DataProductAxisChartVO,
  DataProductRegisterPageQuery,
  DataProductRegisterVO,
  LineChartVO,
  ProductBarItemVO
} from './types';

const BASE = '/basic-support/analysis/product';

/**
 * 数据产品来源分布饼图
 * POST /basic-support/analysis/product/pie
 */
export const getProductSourcePie = (data?: DataProductAnalysisQuery): AxiosPromise<ChartNameValueVO[]> => {
  return request({
    url: `${BASE}/pie`,
    method: 'post',
    data
  });
};

/**
 * 数据产品类型/格式柱状图
 * POST /basic-support/analysis/product/bar
 */
export const getProductFormatBar = (data?: DataProductAnalysisQuery): AxiosPromise<ProductBarItemVO[]> => {
  return request({
    url: `${BASE}/bar`,
    method: 'post',
    data
  });
};

/**
 * 数据产品登记趋势折线图
 * POST /basic-support/analysis/product/line
 */
export const getProductRegisterLine = (data?: DataProductAnalysisQuery): AxiosPromise<LineChartVO> => {
  return request({
    url: `${BASE}/line`,
    method: 'post',
    data
  });
};

/**
 * 分页查询数据产品登记详情（来源分布「查看详情」）
 * POST /basic-support/analysis/product/page
 * pageNum/pageSize 走 query，筛选条件走 DataProductBaseBo body
 */
export const listProductRegisterPage = (
  query?: DataProductRegisterPageQuery
): Promise<TableDataInfo<DataProductRegisterVO>> => {
  const { pageNum, pageSize, orderByColumn, isAsc, ...bo } = query || {};
  return request({
    url: `${BASE}/page`,
    method: 'post',
    params: { pageNum, pageSize, orderByColumn, isAsc },
    data: bo
  });
};

/**
 * 导出数据产品登记详情列表
 * POST /basic-support/analysis/product/export（无需分页参数）
 */
export const exportProductRegisterPage = (params?: Omit<DataProductRegisterPageQuery, 'pageNum' | 'pageSize'>) => {
  return download(`${BASE}/export`, params || {}, `数据产品登记信息_${Date.now()}.xlsx`);
};

/**
 * 将后端 BarVo 列表转为图表 categories + series
 * 字段对齐接口：axisXLabel / axisXTime / axisYValue
 */
export const adaptBarChartVO = (list?: ProductBarItemVO[] | null): DataProductAxisChartVO => {
  if (!Array.isArray(list) || !list.length) {
    return { categories: [], series: [] };
  }

  const getCategory = (item: ProductBarItemVO) => String(item.axisXTime ?? '').trim();
  const getSeriesName = (item: ProductBarItemVO) => String(item.axisXLabel ?? '').trim();
  const getValue = (item: ProductBarItemVO) => {
    const value = Number(item.axisYValue);
    return Number.isFinite(value) ? value : 0;
  };

  const categories: string[] = [];
  const categorySet = new Set<string>();
  list.forEach((item) => {
    const category = getCategory(item);
    if (category && !categorySet.has(category)) {
      categorySet.add(category);
      categories.push(category);
    }
  });

  const seriesNames: string[] = [];
  const nameSet = new Set<string>();
  list.forEach((item) => {
    const name = getSeriesName(item);
    if (name && !nameSet.has(name)) {
      nameSet.add(name);
      seriesNames.push(name);
    }
  });

  const series = seriesNames.map((name) => ({
    name,
    data: categories.map((category) => {
      const matched = list.find((item) => getSeriesName(item) === name && getCategory(item) === category);
      return matched ? getValue(matched) : 0;
    })
  }));

  return { categories, series };
};

/**
 * 将后端 LineVO 转为图表 categories + series
 * 字段对齐接口：xAxisData / seriesList.data.axisXLabel / axisYValue
 * 跨月重复 X 标签按索引对齐，避免后者覆盖前者
 */
export const adaptLineChartVO = (line?: LineChartVO | null): DataProductAxisChartVO => {
  return adaptAnalysisLineChart(line);
};
