/**
 * 标题：      api/dataAnalysis/evidenceService/types.ts
 * 功能：      存证服务分析 类型定义
 * 说明：      对接 Apifox「基础支撑模块平台 / 数据相关接口 / 数据源看板 / 存证服务分析」
 *              GET /basic-support/analysis/cert/**
 * 当前版本：  2.0
 * 创建信息：  Created by 郭旭东 on 2026-08-04
 * 修改记录：
 * 修改人：        郭旭东
 * 修改时间：      2026-08-04
 * 修改内容：      补充看板类型
 * 修改人：        郭旭东
 * 修改时间：      2026-08-07
 * 修改内容：      按蓝湖稿补充趋势图月/季/年维度类型
 * 修改人：        郭旭东
 * 修改时间：      2026-08-21
 * 修改内容：      移除 mock 聚合结构，对齐 CertOverviewVo / LineVO / PieVo / BarVo
 */

/** 趋势查询入参（对齐 AnalysisBo 常用时间字段） */
export interface CertAnalysisQuery {
  /** 时间粒度标签：month / quarter / year */
  timeGranularityTag?: string;
  /** 周期-起始时间 */
  startDate?: string;
  /** 周期-结束时间 */
  endDate?: string;
}

/** 异常排名查询入参 */
export interface CertExceptionRankQuery {
  /** 时间类型（接口必填） */
  timeType: string;
  /** 时间值（可选，如具体月份） */
  timeValue?: string;
}

/** 顶部摘要 CertOverviewVo */
export interface CertOverviewVO {
  /** 本月存证次数 */
  monthlyCertCount?: number;
  /** 服务对象数量 */
  serviceObjectCount?: number;
  /** 存证成功率，单位百分比（接口可能返回 string） */
  successRate?: string | number;
  /** 存证查询次数 */
  queryCount?: number;
}

/** 图表通用名称-数值项（适配后供饼图/条形图使用） */
export interface ChartNameValueVO {
  /** 分类名称 */
  name: string;
  /** 对应数量 */
  value: number;
}

/** 饼图项 PieVo */
export interface CertPieItemVO {
  /** 分类名称 */
  name?: string;
  /** 统计数值 */
  value?: number;
}

/** 柱状图项 BarVo */
export interface CertBarItemVO {
  /** X 轴分类标签（异常原因等） */
  axisXLabel?: string;
  /** X 轴坐标刻度（时间） */
  axisXTime?: string;
  /** Y 轴指标数值 */
  axisYValue?: number;
}

/** 折线图坐标点 LinePointVo */
export interface CertLinePointVO {
  /** X 轴：月份/时间 */
  axisXLabel?: string;
  /** Y 轴数值 */
  axisYValue?: number;
}

/** 折线系列 LineSeriesVo */
export interface CertLineSeriesVO {
  /** 曲线名称：存证次数、存证查询 */
  seriesName?: string;
  /** 该曲线坐标点集合 */
  data?: CertLinePointVO[];
}

/** 折线图 LineVO */
export interface CertLineChartVO {
  /** 图表标题 */
  title?: string;
  /** X 轴刻度集合 */
  xAxisData?: string[];
  /** 多条曲线系列 */
  seriesList?: CertLineSeriesVO[];
}

/** 顶部指标卡展示结构（适配后） */
export interface EvidenceServiceSummaryVO {
  /** 本月存证总次数 */
  monthEvidenceCount: number;
  /** 已接入存证服务的对象数量 */
  serviceObjectCount: number;
  /** 存证成功率，百分比数值（如 99.7） */
  successRate: number;
  /** 存证记录被查询的总次数 */
  queryCount: number;
}

/** 折线/柱状图多系列数据 */
export interface ChartSeriesVO {
  /** 系列名称 */
  name: string;
  /** 与横轴分类一一对应的数值序列 */
  data: number[];
}

/** 单周期轴类图表（趋势折线） */
export interface EvidenceServiceAxisChartVO {
  /** 横轴分类标签 */
  categories: string[];
  /** 多系列数据 */
  series: ChartSeriesVO[];
}
