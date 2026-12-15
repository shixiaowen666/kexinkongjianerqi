/**
 * 交付统计分析查询参数
 */
export interface DeliveryStatisticsQuery {
  /** 开始时间 */
  startTime?: string;
  /** 结束时间 */
  endTime?: string;
  /** 交付状态 */
  deliveryStatus?: string;
  /** 订单状态 */
  orderStatus?: number;
}

/**
 * 交付订单分页查询参数
 */
export interface DeliveryOrderQuery extends DeliveryStatisticsQuery {
  /** 分页大小 */
  pageSize: number;
  /** 当前页数 */
  pageNum: number;
  /** 排序列 */
  orderByColumn?: string;
  /** 排序方向：desc 或 asc */
  isAsc?: string;
}

/**
 * 交付统计概览
 */
export interface DeliveryOverviewVO {
  /** 周期总交付订单数 */
  totalDeliveryOrder?: number;
  /** 交付成功订单数 */
  successOrderCount?: number;
  /** 交付成功率 */
  successRate?: number;
  /** 平均交付耗时（秒） */
  avgCostSeconds?: number;
  /** 异常/失败订单数 */
  failOrderCount?: number;
}

/**
 * 交付订单趋势
 */
export interface DeliveryTrendVO {
  /** 日期 yyyy-MM-dd */
  date?: string;
  /** 当日总订单 */
  totalCount?: number;
  /** 当日成功订单 */
  successCount?: number;
  /** 当日成功率 */
  successRate?: number;
}

/**
 * 交付失败原因分布
 */
export interface DeliveryPieVO {
  /** 状态名称 */
  name?: string;
  /** 数量 */
  value?: number;
}

/**
 * 交付统计分析大盘
 */
export interface DeliveryStatisticsVO {
  /** 概览（总订单/成功率/耗时/失败数） */
  overview?: DeliveryOverviewVO;
  /** 交付订单数量趋势分析 */
  trendList?: DeliveryTrendVO[];
  /** 交付失败原因分布 */
  failReasonList?: DeliveryPieVO[];
}

/**
 * 交易统计分析查询参数
 */
export interface TradeStatisticsQuery {
  /** 查询开始时间 */
  beginTime?: string;
  /** 自定义查询结束时间 */
  endTime?: string;
  /** 交付方式：01-文件，02-数据流，03-API */
  deliveryMethod?: string;
}

/** 交易趋势图数据项 */
export interface TradeChartItemVO {
  /** 日期，格式 MM-dd */
  date?: string;
  /** 当前周期数值 */
  value?: number;
  /** 环比，单位 % */
  ringRatio?: number;
}

/** 交付方式金额对比项 */
export interface TradeCompareVO {
  /** 交付方式编码或名称 */
  deliverType?: string;
  /** 交易金额 */
  tradeAmount?: number;
  /** 平台分成 */
  divideAmount?: number;
}

/** 热门产品调用量项 */
export interface TradeProductTopVO {
  /** 排名 */
  sortNo?: number;
  /** 数据产品名称 */
  productName?: string;
  /** 数据产品标识 */
  productId?: string;
  /** 交付方式编码或名称 */
  deliverType?: string;
  /** 周期调用总量 */
  callCount?: number;
}

/** 交易统计分析大盘 */
export interface TradeStatisticsVO {
  /** 周期总调用次数 */
  totalCallCount?: number;
  /** 周期总调用流量，单位 MB */
  totalFlowMb?: number;
  /** 周期总交易金额 */
  totalTradeAmount?: number;
  /** 平台分成总金额 */
  platformDivideAmount?: number;
  /** 调用次数及环比趋势 */
  callCountChartList?: TradeChartItemVO[];
  /** 调用流量及环比趋势 */
  flowChartList?: TradeChartItemVO[];
  /** 交易金额趋势 */
  tradeAmountChartList?: TradeChartItemVO[];
  /** 按交付方式的金额对比 */
  compareList?: TradeCompareVO[];
  /** 热门产品调用量排行 */
  productTopList?: TradeProductTopVO[];
}

/**
 * 交付订单分页项
 */
export interface DeliveryOrderPageVO {
  /** 订单 ID */
  orderId?: number;
  /** 买方用户 ID */
  buyerId?: string;
  /** 订单编号 */
  orderNo?: string;
  /** 数据产品名称 */
  productName?: string;
  /** 数据产品标识 */
  productId?: string;
  /** 买方名称 */
  buyerName?: string;
  /** 卖方企业名称 */
  sellerCompanyName?: string;
  /** 数字合约标识 */
  contractNo?: string;
  /** 订单总金额 */
  totalAmount?: number;
  /** 交付方式 */
  deliveryMethod?: string;
  /** 交付状态 */
  deliveryStatus?: string;
  /** 交付状态文本 */
  deliveryStatusText?: string;
  /** 订单状态 */
  orderStatus?: string;
  /** 订单状态文本 */
  orderStatusText?: string;
  /** 创建时间 */
  createTime?: string;
  /** 更新时间 */
  updateTime?: string;
  /** 耗时（秒） */
  costSeconds?: number;
}

/**
 * 交付订单分页响应
 */
export interface DeliveryOrderPageResult {
  /** 总记录数 */
  total?: number;
  /** 列表数据 */
  rows?: DeliveryOrderPageVO[];
  /** 消息状态码 */
  code?: number;
  /** 消息内容 */
  msg?: string;
  /** 待处理阶段数量 */
  pendingCount?: number;
  /** 交付中阶段数量 */
  deliveringCount?: number;
  /** 已交付阶段数量 */
  deliveredCount?: number;
  /** 失败阶段数量 */
  failedCount?: number;
  /** 阶段统计总数 */
  totalCount?: number;
}

/**
 * 预警统计查询参数
 */
export interface AlarmStatisticsQuery {
  /** 开始时间 */
  startTime?: string;
  /** 结束时间 */
  endTime?: string;
  /** 风险等级：高/中/低 */
  riskLevel?: string;
  /** 异常类型 */
  alarmType?: string;
}

/**
 * 预警明细分页查询参数
 */
export interface AlarmPageQuery extends AlarmStatisticsQuery {
  /** 分页大小 */
  pageSize: number;
  /** 当前页数 */
  pageNum: number;
  /** 排序列 */
  orderByColumn?: string;
  /** 排序方向：desc 或 asc */
  isAsc?: string;
}

/**
 * 预警概览
 */
export interface AlarmOverviewVO {
  /** 预警总数 */
  totalAlarm?: number;
  /** 高风险预警 */
  highAlarm?: number;
  /** 中风险预警 */
  mediumAlarm?: number;
  /** 低风险预警 */
  lowAlarm?: number;
  /** 高风险描述 */
  highDesc?: string;
  /** 中风险描述 */
  mediumDesc?: string;
  /** 低风险描述 */
  lowDesc?: string;
}

/**
 * 预警趋势
 */
export interface AlarmTrendVO {
  /** 日期 yyyy-MM-dd */
  date?: string;
  /** 高风险预警数量 */
  highCount?: number;
  /** 中风险预警数量 */
  mediumCount?: number;
  /** 低风险预警数量 */
  lowCount?: number;
}

/**
 * 预警明细
 */
export interface AlarmItemVO {
  /** 预警 ID */
  alarmId?: string;
  /** 异常类型 */
  alarmType?: string;
  /** 风险等级：高风险 / 中风险 / 低风险 */
  riskLevel?: string;
  /** 关联订单 */
  relateOrderNo?: string;
}

/**
 * 预警明细分页响应
 */
export interface AlarmPageResult {
  /** 总记录数 */
  total?: number;
  /** 列表数据 */
  rows?: AlarmItemVO[];
  /** 消息状态码 */
  code?: number;
  /** 消息内容 */
  msg?: string;
  /** 待处理阶段数量 */
  pendingCount?: number;
  /** 交付中阶段数量 */
  deliveringCount?: number;
  /** 已交付阶段数量 */
  deliveredCount?: number;
  /** 失败阶段数量 */
  failedCount?: number;
  /** 阶段统计总数 */
  totalCount?: number;
}
