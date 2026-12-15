/**
 * 标题：      api/dataAnalysis/participant/types.ts
 * 功能：      参与主体分析 类型定义
 * 说明：      对接 Apifox「基础支撑模块平台 / 数据相关接口 / 参与主体分析」
 *              POST /basic-support/analysis/participant/**
 * 当前版本：  2.2
 * 创建信息：  Created by 郭旭东 on 2026-08-04
 * 修改记录：
 * 修改人：        郭旭东
 * 修改时间：      2026-08-10
 * 修改内容：      按后端接口拆分 VO，移除 mock 聚合结构
 * 修改人：        郭旭东
 * 修改时间：      2026-08-10
 * 修改内容：      接口改为 POST + AnalysisBo 请求体（timeType/startDate/endDate）
 * 修改人：        郭旭东
 * 修改时间：      2026-08-11
 * 修改内容：      LineVO 字段与接口对齐：xaxis / yvalue / xaxisData
 * 修改人：        郭旭东
 * 修改时间：      2026-08-12
 * 修改内容：      对齐最新 AnalysisBo（timeGranularityTag 替代 timeType）与 BarVo（axisXLabel/yValue）
 */

/**
 * 分析查询入参 AnalysisBo
 * 用于饼图 / 折线 / 柱状 / 活跃度 / 认证分页等 POST 接口请求体
 */
export interface ParticipantAnalysisQuery {
  /** 法人或组织名称（模糊查询） */
  orgName?: string;
  /** 所属主体类型：企业/个人（前端字典传值） */
  mainBodyType?: string;
  /** 法人或组织类型，字典 dt_org_type */
  orgTypeName?: string;
  /** 所属行业领域，对应 industryType */
  industryCode?: string;
  /** 认证状态：正常/禁用/注销 */
  authShowStatus?: string;
  /** 认证时间-起始 */
  certTimeStart?: string;
  /** 认证时间-结束 */
  certTimeEnd?: string;
  /** 时间粒度标签（后端 AnalysisBo.timeGranularityTag，替代原 timeType） */
  timeGranularityTag?: string;
  /** 周期-起始时间 */
  startDate?: string;
  /** 周期-结束时间 */
  endDate?: string;
}

/** @deprecated 后端已用 timeGranularityTag，保留别名避免存量引用报错 */
export type ParticipantTimeType = string;
/** @deprecated 使用 string / timeGranularityTag */
export type ParticipantPeriodEnum = ParticipantTimeType;

/** 饼图项 PieVo */
export interface ChartNameValueVO {
  /** 分类名称 */
  name: string;
  /** 统计数值 */
  value: number;
}

/**
 * 柱状图项 BarVo
 * 行业 TOP 等接口返回；图表侧可适配为 ChartNameValueVO
 */
export interface ParticipantBarItemVO {
  /** X 轴分类标签（如行业名称） */
  axisXLabel?: string;
  /** X 轴坐标刻度（时间） */
  axisXTime?: string;
  /** Y 轴指标数值 */
  axisYValue?: number;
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
  /** 曲线名称：主体总数、增长数、注销数量 */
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
export interface ParticipantAxisChartVO {
  categories: string[];
  series: Array<{ name: string; data: number[] }>;
}

/** 参与主体活跃度项 SubjectActiveItemVo */
export interface SubjectActiveItemVO {
  /** 排名 */
  rankNum?: number;
  /** 主体 applyId / 身份标识 */
  identityId?: string;
  /** 主体名称 */
  identityName?: string;
  /** 主体类型名称 */
  identityTypeName?: string;
  /** 行业分类名称 */
  industryCategoryName?: string;
  /** 周期总活跃度分数 */
  totalActivityScore?: number;
  /** 周期总交易规模（万元） */
  tradeTotal?: number;
}

/** 活跃度表格展示行（字段对齐页面列） */
export interface ParticipantActivityRankVO {
  rank: number;
  entityName: string;
  entityType: string;
  industry: string;
  activityScore: number;
  tradeScale: number;
}

/**
 * 分页查询认证信息入参
 * POST /analysis/participant/page：pageNum/pageSize 走 query，筛选走 AnalysisBo body
 */
export interface ParticipantAuthPageQuery extends PageQuery, ParticipantAnalysisQuery {
  /** 排序列 */
  orderByColumn?: string;
  /** 排序方向 */
  isAsc?: string;
}

/** 认证信息列表页表单查询（含日期区间、行业级联等展示字段） */
export interface ParticipantAuthFormQuery extends ParticipantAuthPageQuery {
  /** 所属行业领域级联路径（仅前端展示，提交时转 industryCode） */
  industryPath?: string[] | null;
  /** 认证时间区间（仅前端展示，提交时拆为 certTimeStart/certTimeEnd） */
  certTime?: string[] | null;
}

/** 认证信息列表项 ParticipantVo */
export interface ParticipantAuthVO {
  orgName?: string;
  identityId?: string;
  certTime?: string;
  authShowStatusName?: string;
  mainBodyTypeName?: string;
  businessIdentityName?: string;
  orgTypeName?: string;
  industryCategoryName?: string;
  applyId?: number | string;
}
