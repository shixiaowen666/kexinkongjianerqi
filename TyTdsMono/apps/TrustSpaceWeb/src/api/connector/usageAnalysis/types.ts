/**
 * 标题：      api/connector/usageAnalysis/types.ts
 * 功能：      连接器使用分析 类型定义
 * 说明：      基础支撑平台-连接器管理-连接器使用分析
 * 当前版本：  1.6
 * 创建信息：  Created by 曹奇虎 on 2026-08-07
 * 修改记录：
 * 修改人：        曹奇虎
 *   - 2026-08-07：新增概览指标、使用趋势、连接器明细类型定义
 *   - 2026-08-07：新增统计周期查询参数（快捷周期 / 自定义起止时间）
 *   - 2026-08-07：概览指标对齐后端 ConnectorUsageSummaryVo（三张卡片 + 环比字段）
 *   - 2026-08-07：使用趋势对齐后端 ConnectorUsageTrendPointVo（按时间点返回三类业务量）
 *   - 2026-08-07：明细分页对齐后端 ConnectorUsageDetailQueryBo / ConnectorUsageDetailVo
 *   - 2026-08-10：快捷周期调整为 MONTH / QUARTER / YEAR
 *   - 2026-08-10：概览指标新增平均交付耗时 avgDeliveryLatency
 */

/** 指标趋势：UP 上升 / DOWN 下降 / FLAT 持平 */
export type UsageSummaryTrend = 'UP' | 'DOWN' | 'FLAT';

/** 变化类型：COUNT 绝对数 / PERCENT 变化率 */
export type UsageSummaryDeltaType = 'COUNT' | 'PERCENT';

/** 快捷统计周期：MONTH 近一月 / QUARTER 近一季 / YEAR 近一年，均从当前时刻往前推 */
export type UsageAnalysisPeriodType = 'MONTH' | 'QUARTER' | 'YEAR';

/**
 * 概览与趋势的统计周期查询参数（ConnectorUsageAnalysisQueryBo）
 * periodType 与 startTime/endTime 二选一，自定义起止时间优先
 */
export interface ConnectorUsageAnalysisQuery {
  /** 快捷周期，未传自定义起止时间时生效 */
  periodType?: UsageAnalysisPeriodType;
  /** 统计起始时间（含），格式 yyyy-MM-dd */
  startTime?: string;
  /** 统计结束时间（不含），格式 yyyy-MM-dd */
  endTime?: string;
}

/** 单张概览指标卡（ConnectorUsageSummaryCardVo） */
export interface ConnectorUsageSummaryCardVO {
  displayText?: string;
  /** 主指标值 */
  value?: number;
  /** 对比文案：较上日 / 较上周 / 较上月 / 较上期 */
  compareLabel?: string;
  /** 较上期变化量（绝对数，deltaType 为 COUNT 时使用），后端可能返回字符串 */
  delta?: number | string;
  /** 较上期变化率（如 -1.0000 表示 -100%，deltaType 为 PERCENT 时使用），后端可能返回字符串 */
  deltaRate?: number | string;
  /** 变化类型，决定取 delta 还是 deltaRate */
  deltaType?: UsageSummaryDeltaType;
  /** 趋势，决定箭头方向与配色 */
  trend?: UsageSummaryTrend;
}

/** 顶部概览指标集合（ConnectorUsageSummaryVo） */
export interface ConnectorUsageSummaryVO {
  /** 连接器总数 */
  connectorTotal?: ConnectorUsageSummaryCardVO;
  /** 数据产品数（连接器来源 + 已上架） */
  dataProductCount?: ConnectorUsageSummaryCardVO;
  /** 数据交付总次数 */
  deliveryTotal?: ConnectorUsageSummaryCardVO;
  /** 平均交付耗时（单位：毫秒） */
  avgDeliveryLatency?: ConnectorUsageSummaryCardVO;
}

/** 图表多系列数据结构 */
export interface UsageChartSeriesVO {
  /** 系列名称（图例展示，如 数据产品交付） */
  name: string;
  /** 与 months 一一对应的数值序列 */
  data: number[];
}

/** 使用趋势图数据：横轴月份 + 多条业务系列 */
export interface ConnectorUsageTrendVO {
  /** 横轴月份标签（如 1月、2月） */
  months: string[];
  /** 多条折线/柱状系列数据 */
  series: UsageChartSeriesVO[];
}

/**
 * 使用趋势按时间点数据（ConnectorUsageTrendPointVo）
 * 近一月/近一季/自定义为 yyyy-MM-dd；近一年为 yyyy-MM（按月）
 */
export interface ConnectorUsageTrendPointVO {
  /** 统计时间点 */
  date?: string;
  /** 数据产品交付次数 */
  productDeliveryCount?: number;
  /** 数据产品登记次数 */
  productRegisterCount?: number;
  /** 数据资源登记次数 */
  resourceRegisterCount?: number;
}

/** 使用趋势图展示形态：line 折线图 / bar 柱状图 */
export type UsageTrendChartType = 'line' | 'bar';

/** 连接器明细查询参数（ConnectorUsageDetailQueryBo + 分页），统计周期含义同概览 */
export interface ConnectorUsageDetailQuery extends PageQuery, ConnectorUsageAnalysisQuery {
  /** 连接器名称（模糊匹配） */
  connectorName?: string;
  /** 连接器类型（字典 connector_type） */
  connectorType?: number;
  /** 唯一标识编码 */
  identityId?: string;
  /** 接入主体名称（模糊匹配） */
  ownerIdentityName?: string;
  /** 排序列 */
  orderByColumn?: string;
  /** 排序方向：desc / asc */
  isAsc?: string;
}

/** 连接器明细列表项（ConnectorUsageDetailVo） */
export interface ConnectorUsageDetailVO {
  /** 连接器主键 */
  connectorId?: number;
  /** 连接器名称 */
  connectorName?: string;
  /** 接入主体名称 */
  ownerIdentityName?: string;
  /** 唯一标识编码 */
  identityId?: string;
  /** 连接器类型（字典 connector_type） */
  connectorType?: number;
  /** 连接器类型标签，后端已翻译 */
  connectorTypeLabel?: string;
  /** 周期内产品登记次数 */
  productRegisterCount?: number;
  /** 周期内产品交付次数 */
  productDeliveryCount?: number;
}

/** 概览指标接口返回体（对齐 RConnectorUsageSummaryVo） */
export interface ConnectorUsageSummaryResult {
  /** 业务状态码 */
  code?: number;
  /** 提示信息 */
  msg?: string;
  /** 概览指标数据 */
  data?: ConnectorUsageSummaryVO;
}
