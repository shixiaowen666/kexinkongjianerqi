/**
 * 标题：      api/dataAnalysis/connectorAccess/types.ts
 * 功能：      连接器接入分析 类型定义
 * 说明：      对接 Apifox「基础支撑模块平台 / 连接器接入分析」
 *              POST /basic-support/analysis/connector/**
 * 当前版本：  2.1
 * 创建信息：  Created by 郭旭东 on 2026-08-04
 * 修改记录：
 * 修改人：        郭旭东
 * 修改时间：      2026-08-07
 * 修改内容：      按蓝湖稿补充接入/调用趋势月季年维度
 * 修改人：        郭旭东
 * 修改时间：      2026-08-12
 * 修改内容：      移除 mock 聚合结构，对齐 summary/pie/accessLine/callLine 真实 VO
 * 修改人：        郭旭东
 * 修改时间：      2026-08-12
 * 修改内容：      补充在线分析详情分页/导出类型（BasicConnConnectorBo/Vo）
 */

/**
 * 分析查询入参 AnalysisBo
 * 用于接入趋势 / 调用趋势等 POST 接口请求体
 */
export interface ConnectorAnalysisQuery {
  /** 时间粒度标签（后端 AnalysisBo.timeGranularityTag） */
  timeGranularityTag?: string;
  /** 周期-起始时间 */
  startDate?: string;
  /** 周期-结束时间 */
  endDate?: string;
}

/**
 * 顶部概览 AnalsisVo（文档拼写为 Analsis）
 * POST /analysis/connector/summary
 */
export interface ConnectorAccessSummaryVO {
  /** 接入总数 */
  totalCount?: number;
  /** 在线数量 */
  onlineCount?: number;
  /** 离线数量 */
  offlineCount?: number;
  /** 异常数量 */
  errorCount?: number;
}

/** 饼图项 PieVo */
export interface ChartNameValueVO {
  /** 分类名称（如 SAAS连接器、硬件连接器） */
  name: string;
  /** 统计数值 */
  value: number;
}

/** 折线图坐标点 LinePointVo */
export interface LinePointVO {
  /** X 轴：月份/时间 */
  axisXLabel?: string;
  /** Y 轴数值 */
  axisYValue?: number;
}

/** 折线系列 LineSeriesVo */
export interface LineSeriesVO {
  /** 曲线名称 */
  seriesName?: string;
  /** 该曲线坐标点集合 */
  data?: LinePointVO[];
}

/** 标准折线图 VO LineVO */
export interface LineChartVO {
  /** 图表标题 */
  title?: string;
  /** X 轴刻度集合 */
  xAxisData?: string[];
  /** 多条曲线系列 */
  seriesList?: LineSeriesVO[];
}

/** 图表组件使用的多系列折线结构（由 LineVO 适配） */
export interface ConnectorAxisChartVO {
  categories: string[];
  series: Array<{ name: string; data: number[] }>;
}

/**
 * 连接器接入统计分页筛选（BasicConnConnectorBo，不含分页）
 * POST /analysis/connector/page：pageNum/pageSize 走 query，筛选走 body
 */
export interface ConnectorAccessPageBo {
  /** 连接器名称 */
  connectorName?: string;
  /** 接入主体名称 */
  ownerIdentityName?: string;
  /** 唯一标识编码 */
  identityId?: string;
  /** 连接器状态（0禁用 1启用 2注销） */
  status?: string;
  /** 运行状态（1在线 2离线 3异常） */
  runningStatus?: number | string;
  /** 连接器类型（字典 connector_type） */
  connectorType?: number | string;
  /** 接入时间范围（逗号分隔：yyyy-MM-dd,yyyy-MM-dd） */
  joinTimeQuery?: string;
}

/**
 * 分页查询入参
 * pageNum/pageSize 走 query，其余走 body
 */
export interface ConnectorAccessPageQuery extends PageQuery, ConnectorAccessPageBo {}

/** 详情列表页表单查询（含日期区间等展示字段） */
export interface ConnectorAccessFormQuery extends ConnectorAccessPageQuery {
  /** 接入时间区间（仅前端展示，提交时转 joinTimeQuery） */
  joinTime?: string[] | null;
}

/** 连接器接入统计列表项 BasicConnConnectorVo */
export interface ConnectorAccessDetailVO {
  connectorId?: number | string;
  /** 连接器名称 */
  connectorName?: string;
  /** 接入主体名称 */
  ownerIdentityName?: string;
  /** 唯一标识编码 */
  identityId?: string;
  /** 连接器状态（0禁用 1启用 2注销） */
  status?: string;
  /** 连接器类型（字典 connector_type） */
  connectorType?: number | string;
  /** 接入时间 */
  joinTime?: string;
  /** 运行状态（1在线 2离线 3异常） */
  runningStatus?: number | string;
  /** 在线时长（分钟） */
  onlineDurationMin?: number;
  /** 离线时长（分钟） */
  offlineDurationMin?: number;
  /** 最近上线时间 */
  lastOnlineTime?: string;
  /** 最近离线时间 */
  lastOfflineTime?: string;
  /** 最后心跳时间 */
  lastHeartbeatTime?: string;
}
