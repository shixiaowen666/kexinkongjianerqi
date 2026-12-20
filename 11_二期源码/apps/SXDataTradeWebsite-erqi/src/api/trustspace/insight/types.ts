/**
 * 标题：      api/trustspace/insight/types.ts
 * 功能：      需求洞察契约（与后端 insight/domain/vo、bo 一致）
 * 当前版本：   2.0
 * 创建信息：   AI研发(W7) 2026-12-12
 */
export type InsightPeriod = 'TODAY' | '7D' | '30D' | '90D' | 'YEAR' | 'CUSTOM';

export interface TsInsightQuery {
  period?: InsightPeriod;
  start?: string;
  end?: string;
  industryCode?: string;
  demandType?: string;
  spaceId?: number | string;
  productId?: number | string;
  top?: number;
}

export interface TsInsightItemVo {
  code: string;
  name: string;
  count: number;
  amount?: number | null;
  prevCount?: number | null;
  ratio?: number | null;
  share?: number | null;
  rank?: number;
  extra?: string | null;
  /** 类型分布：该类型转化商机数 / 转化率 % */
  convertedOpps?: number | null;
  convertRate?: number | null;
}

export interface TsInsightSeries {
  name: string;
  key: string;
  data: number[];
}

export interface TsInsightTrendVo {
  period: string;
  periodStart: string;
  periodEnd: string;
  granularity: 'DAY' | 'WEEK' | 'MONTH' | 'TOTAL';
  x: string[];
  series: TsInsightSeries[];
}

export interface TsInsightSummaryVo {
  period: string;
  periodStart: string;
  periodEnd: string;
  totalDemands: number;
  prevDemands: number;
  ratio?: number | null;
  totalExpectedValue: number;
  /** 转化商机数（商机 demand_id 关联周期内需求）/ 转化率 % */
  convertedOpps?: number;
  convertRate?: number | null;
  unclaimed: number;
  following: number;
  hotIndustryCode?: string | null;
  hotIndustryName?: string | null;
  hotTypeCode?: string | null;
  hotTypeName?: string | null;
  gapIndustryName?: string | null;
  gapValue?: number | null;
  conclusions: string[];
  suggestions: string[];
}

export type GapLevel = 'SHORT' | 'BALANCED' | 'SURPLUS';

export interface TsInsightGapVo {
  industryCode: string;
  industryName: string;
  color: string;
  demandCount: number;
  shelfProductCount: number;
  shelfResourceCount: number;
  gap: number;
  level: GapLevel;
}

// ---------------------------------------------------------------- P12 / P13 业绩分析（/trustspace/perf/**）
export type PerfPeriod = 'THIS_MONTH' | 'THIS_QUARTER' | 'YEAR' | '30D' | '90D' | 'CUSTOM';
export type PerfDim = 'INDUSTRY' | 'REGION' | 'STAGE' | 'OWNER';

export interface TsPerfQuery {
  period?: PerfPeriod;
  start?: string;
  end?: string;
  dim?: PerfDim;
  deptId?: number | string;
  limit?: number;
}

export interface TsPerfRowVo {
  rank?: number;
  dimValue?: string;
  dimName?: string;
  /** U-10/E-11：OWNER 维度所属团队（sys_dept.dept_name） */
  deptName?: string;
  color?: string | null;
  memberCount: number;
  clueCount: number;
  oppCount: number;
  wonCount: number;
  /** U-09：期内线索中已转商机条数（转化率分子） */
  convertedClueCount?: number;
  /** U-09：赢单 > 商机 的异常标记 */
  abnormal?: boolean;
  lostCount: number;
  oppAmount: number;
  signAmount: number;
  prevSignAmount: number;
  ratio?: number | null;
  convertRate?: number | null;
  winRate?: number | null;
  avgCycleDays?: number | null;
  perCapita?: number | null;
  targetAmount?: number | null;
  attainRate?: number | null;
  projectCount: number;
}

export interface TsPerfBoardVo {
  scope: 'ALL' | 'DEPT' | 'SELF';
  scopeName: string;
  period: string;
  periodStart: string;
  periodEnd: string;
  total: TsPerfRowVo;
  funnel: { name: string; value: number; percent: number; amount?: number }[];
  dim: PerfDim;
  rows: TsPerfRowVo[];
  trend: { label: string; oppCount: number; wonCount: number; signAmount: number }[];
  cross: Record<string, any>[];
  targetAmount?: number | null;
}

// ---------------------------------------------------------------- P16 项目统计（/trustspace/project/stat/**）
export type ProjectStatDim = 'INDUSTRY' | 'REGION' | 'PARTNER' | 'TIME';
export interface TsProjectStatQuery {
  period?: 'YEAR' | 'THIS_QUARTER' | 'THIS_MONTH' | '90D' | 'CUSTOM';
  start?: string;
  end?: string;
  dim?: ProjectStatDim;
  dimValue?: string;
  riskType?: 'DELAYED' | 'RISK' | 'ALL' | 'ALL_RISK';
  statusList?: string[];
  keyword?: string;
  limit?: number;
}
export interface TsProjectStatOverviewVo {
  scope: string;
  scopeName: string;
  period: string;
  periodStart: string;
  periodEnd: string;
  projectCount: number;
  signAmount: number;
  prevProjectCount: number;
  prevSignAmount: number;
  activeCount: number;
  deliveredCount: number;
  onTimeCount: number;
  onTimeRate?: number | null;
  partnerShare?: number | null;
  partnerProjectCount: number;
  delayedCount: number;
  riskCount: number;
  healthyRate?: number | null;
  statusDist: { status: string; name: string; count: number; amount: number }[];
  onTimeTrend: { label: string; total: number; onTime: number; rate?: number | null }[];
  delayRule: string;
}
export interface TsProjectStatDrillVo {
  rank: number;
  dimValue: string;
  dimName: string;
  color?: string | null;
  projectCount: number;
  signAmount: number;
  activeCount: number;
  deliveredCount: number;
  onTimeCount: number;
  onTimeRate?: number | null;
  delayedCount: number;
  riskCount: number;
  percent?: number | null;
}
export interface TsProjectStatRowVo {
  projectId: number | string;
  projectNo: string;
  projectName: string;
  customerName: string;
  orderNo?: string;
  industryCode?: string;
  industryName?: string;
  regionCity?: string;
  signAmount: number;
  projectStatus: string;
  projectStatusName?: string;
  progress: number;
  planStartDate?: string;
  planEndDate?: string;
  actualEndDate?: string | null;
  overdueDays?: number | null;
  delayed: boolean;
  risk: boolean;
  riskDesc?: string | null;
  ownerUserId?: number | string;
  ownerName?: string;
  ownerDeptName?: string;
  milestoneText?: string;
  milestoneTotal?: number;
  milestoneDone?: number;
}
