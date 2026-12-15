/**
 * 标题：      api/trustspace/stat/types.ts
 * 功能：      经营分析（P21/P22/P23）契约，与后端 trustspace/stat/domain/vo、bo 字段一一对应
 * 说明：      数值字段后端为 BigDecimal/Long，经 Jackson 可能序列化为字符串，前端统一用 Number() 转换。
 * 当前版本：   2.0
 * 创建信息：   AI研发（W6） 2026-12-12
 */
export type StatPeriod = 'TODAY' | '7D' | '30D' | '90D' | 'THIS_WEEK' | 'THIS_MONTH' | 'THIS_QUARTER' | 'YEAR' | 'CUSTOM';
export type StatSortBy = 'AMOUNT' | 'COUNT' | 'MOM';
export type StatCompare = 'MOM' | 'YOY';
export type StatGranularity = 'DAY' | 'WEEK' | 'MONTH';
export type StatDim = 'INDUSTRY' | 'REGION' | 'TYPE' | 'TIME';
export type StatGrowthDim = 'INDUSTRY' | 'REGION' | 'PARTNER' | 'PRODUCT';
export type StatTopType = 'PRODUCT' | 'PARTNER';
export type StatTopic = 'TRADE' | 'DEMAND' | 'PARTNER' | 'PRODUCT';
export type StatMetricKey = 'orderCount' | 'orderAmount' | 'activeUsers' | 'newDemands' | 'newPartners' | 'newSolutions' | 'visitCount' | 'openOpportunities';
export type StatTargetMetric = 'order_count' | 'order_amount' | 'active_users' | 'new_demands' | 'new_partners' | 'new_solutions' | 'visit_count';
export type StatTargetPeriodType = 'MONTH' | 'QUARTER' | 'YEAR';

/** 通用查询参数（TsStatQueryBo） */
export interface StatQuery {
  /** 0 / 省略 = 全部空间（仅管理员） */
  spaceId?: number | string;
  period?: StatPeriod;
  start?: string;
  end?: string;
  granularity?: StatGranularity;
  dim?: StatDim | StatGrowthDim;
  type?: StatTopType;
  limit?: number;
  topic?: StatTopic;
  metric?: StatMetricKey | StatTargetMetric;
  compare?: StatCompare;
  /** topic 排名排序：AMOUNT（默认）/ COUNT / MOM */
  sortBy?: StatSortBy;
}

export interface TsStatMetricVo {
  key: StatMetricKey;
  label: string;
  value: number | string;
  prevValue?: number | string | null;
  /** 环比 %，上期为 0 时 null */
  ratio?: number | string | null;
  unit: 'COUNT' | 'AMOUNT' | 'PERCENT';
  route?: string | null;
  perms?: string | null;
}

export interface TsStatOverviewVo {
  spaceId: number | string;
  spaceName?: string;
  industryCode?: string;
  themeColor?: string;
  period: StatPeriod;
  compare: StatCompare;
  periodStart: string;
  periodEnd: string;
  prevStart: string;
  prevEnd: string;
  lastStatDate?: string | null;
  spaceCount?: number;
  metrics: TsStatMetricVo[];
}

export interface TsStatTrendPointVo {
  date: string;
  label: string;
  orderCount: number | string;
  orderAmount: number | string;
  activeUsers: number | string;
  newDemands: number | string;
  newPartners: number | string;
  newSolutions: number | string;
  visitCount: number | string;
}

export interface TsStatDistributionVo {
  dimValue: string;
  dimName?: string;
  color?: string | null;
  spaceId?: number | string | null;
  orderCount: number | string;
  orderAmount: number | string;
  demandCount: number | string;
  partnerCount: number | string;
  percent?: number | string | null;
}

export interface TsStatTopItemVo {
  rank: number;
  objId: string;
  objName: string;
  spaceName?: string;
  spaceId?: number | string | null;
  industryCode?: string | null;
  orderCount: number | string;
  orderAmount: number | string;
  demandCount: number | string;
  partnerCount: number | string;
  percent?: number | string | null;
  cumPercent?: number | string | null;
  /** sortBy=MOM 时：上期主指标值 / 环比增幅 % */
  prevValue?: number | string | null;
  momRate?: number | string | null;
}

export interface TsStatTopicVo {
  topic: StatTopic;
  dim: StatDim;
  period: StatPeriod;
  periodStart: string;
  periodEnd: string;
  primaryMetric: 'orderAmount' | 'orderCount' | 'demandCount' | 'partnerCount';
  sortBy: StatSortBy;
  totalCount: number | string;
  totalAmount: number | string;
  rows: TsStatTopItemVo[];
}

export interface TsStatStructureVo {
  dimValue: string;
  dimName?: string;
  current: number | string;
  compareValue: number | string;
  currentPercent?: number | string | null;
  comparePercent?: number | string | null;
  percentDelta?: number | string | null;
}

export interface TsStatGrowthVo {
  metric: StatMetricKey;
  metricLabel: string;
  compare: StatCompare;
  period: StatPeriod;
  periodStart: string;
  periodEnd: string;
  compareStart: string;
  compareEnd: string;
  current: number | string;
  compareValue: number | string;
  growthRate?: number | string | null;
  targetPeriodType?: StatTargetPeriodType;
  targetPeriodValue?: string;
  targetValue?: number | string | null;
  achieveRate?: number | string | null;
  curve: TsStatTrendPointVo[];
  compareCurve: TsStatTrendPointVo[];
  dim: StatGrowthDim;
  contributionMetric: 'orderCount' | 'orderAmount' | StatMetricKey;
  contribution: TsStatTopItemVo[];
  structure: TsStatStructureVo[];
}

export interface TsStatTargetVo {
  targetId: number | string;
  spaceId: number | string;
  spaceName?: string;
  periodType: StatTargetPeriodType;
  periodValue: string;
  metric: StatTargetMetric;
  targetValue: number | string;
  remark?: string | null;
  updateTime?: string;
}

export interface TsStatTargetBo {
  spaceId: number | string;
  periodType: StatTargetPeriodType;
  periodValue: string;
  metric: StatTargetMetric;
  targetValue: number;
  remark?: string;
}

export interface TsStatRebuildVo {
  statDate: string;
  dailyRows: number;
  dimRows: number;
  costMs: number;
}

/** 周期选择器统一选项：来自字典 ts_stat_period（value 与 PeriodRange 一致）；pages 为该页展示的子集 */
export const PERIOD_ORDER: StatPeriod[] = ['TODAY', '7D', '30D', '90D', 'THIS_WEEK', 'THIS_MONTH', 'THIS_QUARTER', 'YEAR', 'CUSTOM'];
export const COCKPIT_PERIODS: StatPeriod[] = ['TODAY', '7D', '30D', '90D', 'THIS_WEEK', 'THIS_MONTH', 'THIS_QUARTER', 'YEAR', 'CUSTOM'];
export const TOPIC_PERIODS: StatPeriod[] = ['30D', '90D', 'THIS_WEEK', 'THIS_MONTH', 'THIS_QUARTER', 'YEAR', 'CUSTOM'];
export const SCALE_PERIODS: StatPeriod[] = ['30D', '90D', 'THIS_MONTH', 'THIS_QUARTER', 'YEAR', 'CUSTOM'];

/** 指标键 ↔ 目标表 metric 映射 */
export const METRIC_OPTIONS: { key: StatMetricKey; target: StatTargetMetric; label: string; unit: 'COUNT' | 'AMOUNT' }[] = [
  { key: 'orderAmount', target: 'order_amount', label: '交易额', unit: 'AMOUNT' },
  { key: 'orderCount', target: 'order_count', label: '订单数', unit: 'COUNT' },
  { key: 'newPartners', target: 'new_partners', label: '新增伙伴', unit: 'COUNT' },
  { key: 'newDemands', target: 'new_demands', label: '新增需求', unit: 'COUNT' },
  { key: 'activeUsers', target: 'active_users', label: '活跃用户', unit: 'COUNT' },
  { key: 'newSolutions', target: 'new_solutions', label: '新增方案', unit: 'COUNT' },
  { key: 'visitCount', target: 'visit_count', label: '访问量', unit: 'COUNT' }
];
