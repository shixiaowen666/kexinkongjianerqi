/**
 * 标题：      api/dataAnalysis/dataResourceRegister/types.ts
 * 功能：      数据资源登记分析 类型定义
 * 说明：      对接 POST /basic-support/analysis/resource/**
 * 当前版本：  2.1
 * 创建信息：  Created by 郭旭东 on 2026-08-04
 * 修改记录：
 * 修改人：        郭旭东
 * 修改时间：      2026-08-06
 * 修改内容：      按蓝湖稿调整为资源格式柱图，并支持月/季/年维度
 * 修改人：        郭旭东
 * 修改时间：      2026-08-11
 * 修改内容：      移除 mock 聚合结构，按后端 pie/bar/line 接口拆分 VO
 * 修改人：        郭旭东
 * 修改时间：      2026-08-11
 * 修改内容：      补充来源分布详情分页 page/export 相关类型
 * 修改人：        郭旭东
 * 修改时间：      2026-08-12
 * 修改内容：      对齐最新 AnalysisBo（timeGranularityTag）/ BarVo（axisXLabel/yValue）/ LineVO 驼峰字段
 */

/**
 * 分析查询入参 AnalysisBo
 * 看板图表 POST 请求体 / 详情列表筛选
 */
export interface DataResourceAnalysisQuery {
  /** 时间粒度标签（后端 AnalysisBo.timeGranularityTag，替代原 timeType） */
  timeGranularityTag?: string;
  /** 周期-起始时间 */
  startDate?: string;
  /** 周期-结束时间 */
  endDate?: string;
  /** 登记时间-起始 */
  registerStartDate?: string;
  /** 登记时间-结束 */
  registerEndDate?: string;
  /** 资源名称 */
  resourceName?: string;
  /** 资源唯一标识 */
  resourceNo?: string;
  /** 所属行业领域 */
  industryCode?: string;
  /** 是否涉及个人信息 */
  personalInformation?: number | string;
}

/** @deprecated 后端已用 timeGranularityTag */
export type DataResourcePeriodEnum = string;

/**
 * 详情分页查询入参
 * POST /analysis/resource/page：page 走 query，筛选走 body
 */
export interface DataResourceRegisterPageQuery extends PageQuery, DataResourceAnalysisQuery {}

/** 详情列表页表单查询（含日期区间、行业级联等展示字段） */
export interface DataResourceRegisterFormQuery extends DataResourceRegisterPageQuery {
  /** 所属行业领域级联路径（仅前端展示，提交时转 industryCode） */
  industryPath?: string[] | null;
  /** 登记时间区间（仅前端展示，提交时拆为 registerStartDate/registerEndDate） */
  registerTime?: string[] | null;
}

/** 详情列表项 DataResourceVo */
export interface DataResourceRegisterVO {
  resourceId?: string;
  resourceName?: string;
  resourceNo?: string;
  resourceAbstract?: string;
  resourceFormat?: string;
  regionNodeName?: string;
  bizNodeName?: string;
  nodeIdentityId?: string;
  resourceOwner?: string;
  identityId?: string;
  /** 登记来源：1 连接器，2 业务节点 */
  registerSource?: string;
  industryName?: string;
  industry?: string;
  personalInformation?: number | string;
  dataSource?: string;
  contacter?: string;
  contactInformation?: string;
  registerTime?: string;
  changeTime?: string;
  /** 登记状态：0 审批中 / 1 已登记 / 2 已注销 */
  registerStatus?: string;
  registerStatusName?: string | number;
}

/** 饼图项 PieVo */
export interface ChartNameValueVO {
  /** 分类名称 */
  name: string;
  /** 统计数值 */
  value: number;
}

/**
 * 柱状图项 BarVo
 * 资源格式等接口返回：axisXLabel / axisXTime / axisYValue
 */
export interface ResourceBarItemVO {
  /** X 轴分类标签（图例名称：电子文件、图形图像等） */
  axisXLabel?: string;
  /** X 轴坐标刻度（时间） */
  axisXTime?: string;
  /** Y 轴指标数值 */
  axisYValue?: number;
}

/** 折线坐标点 LinePointVo */
export interface LinePointVO {
  /** X 轴：月份/时间 */
  axisXLabel?: string;
  /** Y 轴数值 */
  axisYValue?: number;
}

/** 折线系列 LineSeriesVo */
export interface LineSeriesVO {
  /** 曲线名称：新增/更新/注销 */
  seriesName?: string;
  /** 坐标点集合 */
  data?: LinePointVO[];
}

/** 折线图 LineVO */
export interface LineChartVO {
  /** 图表标题 */
  title?: string;
  /** X 轴刻度集合 */
  xAxisData?: string[];
  /** 多条曲线系列 */
  seriesList?: LineSeriesVO[];
}

/** 多系列数据（柱状图/折线图单条系列） */
export interface ChartSeriesVO {
  /** 系列名称 */
  name: string;
  /** 各时间点数值 */
  data: number[];
}

/** 轴类图表（柱状/折线）——图表组件消费结构 */
export interface DataResourceAxisChartVO {
  /** 横轴分类标签 */
  categories: string[];
  /** 多系列数据 */
  series: ChartSeriesVO[];
}
