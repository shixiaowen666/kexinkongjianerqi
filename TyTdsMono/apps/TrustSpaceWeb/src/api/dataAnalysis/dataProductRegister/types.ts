/**
 * 标题：      api/dataAnalysis/dataProductRegister/types.ts
 * 功能：      数据产品登记分析 类型定义
 * 说明：      对接 POST /basic-support/analysis/product/**
 * 当前版本：  2.2
 * 创建信息：  Created by 郭旭东 on 2026-08-04
 * 修改记录：
 * 修改人：        郭旭东
 * 修改时间：      2026-08-07
 * 修改内容：      按蓝湖稿补充产品格式/登记趋势月季年维度
 * 修改人：        郭旭东
 * 修改时间：      2026-08-12
 * 修改内容：      移除 mock 聚合结构，对齐 pie/bar/line 真实 VO（AnalysisBo/BarVo/LineVO）
 * 修改人：        郭旭东
 * 修改时间：      2026-08-12
 * 修改内容：      补充来源分布详情 page/export 相关类型（DataProductBaseBo/Vo）
 * 修改人：        郭旭东
 * 修改时间：      2026-08-12
 * 修改内容：      详情筛选对齐蓝湖：行业侧栏 industryIds、产品类型、上架状态 listStatus
 */

/**
 * 分析查询入参 AnalysisBo
 * 看板图表 POST 请求体
 */
export interface DataProductAnalysisQuery {
  /** 时间粒度标签（后端 AnalysisBo.timeGranularityTag） */
  timeGranularityTag?: string;
  /** 周期-起始时间 */
  startDate?: string;
  /** 周期-结束时间 */
  endDate?: string;
}

/**
 * 详情列表筛选（对齐 DataProductBaseBo 常用查询字段）
 * POST /analysis/product/page|export body
 */
export interface DataProductRegisterFilterQuery {
  /** 数据产品名称 */
  productName?: string;
  /** 数据产品标识码 */
  prodNo?: string;
  /** 产品类型 */
  productType?: string;
  /** 产品持有方 */
  holderName?: string;
  /** 行业分类 ID 列表（侧栏多选） */
  industryIds?: string[];
  /** 行业分类编码列表 */
  industryCodeList?: string[];
  /** 上架状态 */
  listStatus?: string;
  /** 提交开始时间 */
  beginSubmitTime?: string;
  /** 提交结束时间 */
  endSubmitTime?: string;
}

/**
 * 详情分页查询入参
 * POST /analysis/product/page：pageNum/pageSize 走 query，筛选走 body
 */
export interface DataProductRegisterPageQuery extends PageQuery, DataProductRegisterFilterQuery {}

/** 详情列表页表单查询（含日期区间等展示字段） */
export interface DataProductRegisterFormQuery extends DataProductRegisterPageQuery {
  /** 提交时间区间（仅前端展示，提交时拆为 beginSubmitTime/endSubmitTime） */
  submitTimeRange?: string[] | null;
}

/** 详情列表项 DataProductBaseVo */
export interface DataProductRegisterVO {
  /** 产品 ID */
  prodId?: number | string;
  /** 数据产品名称 */
  productName?: string;
  /** 数据产品标识码 */
  prodNo?: string;
  /** 产品类型 */
  productType?: string;
  /** 行业分类 ID / 编码 */
  industry?: string;
  industryId?: string;
  /** 行业分类名称 */
  industryCategoryName?: string;
  /** 产品持有方 */
  holderName?: string;
  /** 持有方标识码 */
  holderIdentifier?: string;
  /** 上架状态：0 未上架 / 1 待审核 / 2 已审核 / 3 已驳回 / 4 已撤回 */
  listStatus?: string | number;
  /** 登记来源 */
  registerSource?: string;
  /** 登记状态 */
  registerStatus?: string;
  /** 首次登记时间 */
  registerTime?: string;
  /** 提交时间 */
  submitTime?: string;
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
 * 产品格式等接口返回：axisXLabel / axisXTime / axisYValue
 */
export interface ProductBarItemVO {
  /** X 轴分类标签（图例名称：数据集、数据接口等） */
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
export interface DataProductAxisChartVO {
  /** 横轴分类标签 */
  categories: string[];
  /** 多系列数据 */
  series: ChartSeriesVO[];
}
