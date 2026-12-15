/**
 * 标题：      types.ts
 * 功能：      统计分析类型定义
 * 说明：      定义统计查询参数、统计数据及接口响应类型
 * 当前版本：   1.0
 * 开发信息：   Created by anran 2026-08-08
 */

/**
 * 统计分析查询参数
 * @author anran
 * @date 2026-08-08
 */
export interface StatisticsQuery {
  /** 开始时间 yyyy-MM-dd */
  startDate?: string;
  /** 结束时间 yyyy-MM-dd */
  endDate?: string;
}

/**
 * 名称数值统计项
 * @author anran
 * @date 2026-08-08
 */
export interface NameValueItem extends Record<string, string | number | undefined> {
  /** 名称 */
  name?: string;
  /** 数值 */
  value?: number;
}

/**
 * 产品分析数商排行项
 * @author anran
 * @date 2026-08-08
 */
export interface ProductMerchantRankItem extends Record<string, string | number | undefined> {
  /** 数商名称 */
  merchantName?: string;
  /** 产品登记数量 */
  productCount?: number;
}

/**
 * 产品分析统计数据
 * @author anran
 * @date 2026-08-08
 */
export interface ProductStatisticsVo {
  /** 产品总量 */
  productTotal?: number;
  /** 产品类别数（去重后的产品类型数量） */
  productCategoryCount?: number;
  /** 覆盖行业数 */
  industryCount?: number;
  /** 参与数商数量 */
  merchantCount?: number;
  /** 行业产品数量分布 */
  industryDistribution?: NameValueItem[];
  /** 区域产品数量分布 */
  regionDistribution?: NameValueItem[];
  /** 数商产品登记排行 Top10 */
  merchantRankList?: ProductMerchantRankItem[];
  /** 产品类型分布 */
  productTypeDistribution?: NameValueItem[];
}

/**
 * 交易分析数商排行项
 * @author anran
 * @date 2026-08-08
 */
export interface TradeMerchantRankItem extends Record<string, string | number | undefined> {
  /** 数商名称 */
  merchantName?: string;
  /** 交易次数 */
  tradeCount?: number;
}

/**
 * 交易趋势项
 * @author anran
 * @date 2026-08-08
 */
export interface TrendItem extends Record<string, string | number | undefined> {
  /** 月份 */
  month?: string;
  /** 交易次数 */
  count?: number;
}

/**
 * 交易分析统计数据
 * @author anran
 * @date 2026-08-08
 */
export interface TradeStatisticsVo {
  /** 交易订单总数 */
  orderTotal?: number;
  /** 交易总额（元） */
  totalAmount?: number;
  /** 交易产品数（去重） */
  tradeProductCount?: number;
  /** 交易数商数（去重） */
  tradeMerchantCount?: number;
  /** 行业交易次数分布 */
  industryDistribution?: NameValueItem[];
  /** 区域交易次数分布 */
  regionDistribution?: NameValueItem[];
  /** 交易排行 Top10 */
  tradeRankList?: TradeMerchantRankItem[];
  /** 月度交易趋势 */
  monthlyTrend?: TrendItem[];
}

/**
 * 数商登记或交易排行项
 * @author anran
 * @date 2026-08-08
 */
export interface MerchantRankItem extends Record<string, string | number | undefined> {
  /** 数商名称 */
  merchantName?: string;
  /** 数量 */
  productCount?: number;
}

/**
 * 数商综合排行项
 * @author anran
 * @date 2026-08-08
 */
export interface MerchantComprehensiveRankItem extends Record<string, string | number | undefined> {
  /** 数商名称 */
  merchantName?: string;
  /** 登记产品数 */
  registerCount?: number;
  /** 交易产品数 */
  tradeCount?: number;
  /** 活跃度 */
  activityScore?: string;
}

/**
 * 数商分析统计数据
 * @author anran
 * @date 2026-08-08
 */
export interface MerchantStatisticsVo {
  /** 入驻数商（已认证） */
  merchantCount?: number;
  /** 登记产品总数 */
  productTotal?: number;
  /** 交易产品总数（去重产品） */
  tradeProductCount?: number;
  /** 活跃数商（有交易的数商数） */
  activeMerchantCount?: number;
  /** 数商登记产品 Top10 */
  merchantRegisterRankList?: MerchantRankItem[];
  /** 数商交易产品 Top10 */
  merchantTradeRankList?: MerchantRankItem[];
  /** 数商类型分布 */
  merchantTypeDistribution?: NameValueItem[];
  /** 数商综合排行 */
  merchantComprehensiveRankList?: MerchantComprehensiveRankItem[];
}

/**
 * 产品分析统计接口响应
 * @author anran
 * @date 2026-08-08
 */
export interface ProductStatisticsResponse {
  /** 消息状态码 */
  code?: number;
  /** 消息内容 */
  msg?: string;
  /** 产品分析统计数据 */
  data?: ProductStatisticsVo;
}

/**
 * 交易分析统计接口响应
 * @author anran
 * @date 2026-08-08
 */
export interface TradeStatisticsResponse {
  /** 消息状态码 */
  code?: number;
  /** 消息内容 */
  msg?: string;
  /** 交易分析统计数据 */
  data?: TradeStatisticsVo;
}

/**
 * 数商分析统计接口响应
 * @author anran
 * @date 2026-08-08
 */
export interface MerchantStatisticsResponse {
  /** 消息状态码 */
  code?: number;
  /** 消息内容 */
  msg?: string;
  /** 数商分析统计数据 */
  data?: MerchantStatisticsVo;
}
