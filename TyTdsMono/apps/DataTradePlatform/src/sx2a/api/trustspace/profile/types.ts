/**
 * 标题：      api/trustspace/profile/types.ts
 * 功能：      客户需求画像契约（与后端 profile/domain/vo、bo 一致）
 * 说明：      profile_tag HIGH_POTENTIAL / STABLE / CHURN_RISK；activity_level HIGH / MEDIUM / LOW。
 * 当前版本：   2.0
 * 创建信息：   AI研发(W7) 2026-12-12
 */
import type { PageQuery } from '../types';

export type ProfileTag = 'HIGH_POTENTIAL' | 'STABLE' | 'CHURN_RISK';
export type ActivityLevel = 'HIGH' | 'MEDIUM' | 'LOW';

export interface ProfileContact {
  name?: string;
  title?: string;
  phone?: string;
}

export interface TsCustomerProfileVo {
  profileId: number | string;
  customerName: string;
  subjectId?: number | string | null;
  partnerId?: number | string | null;
  industryCode?: string | null;
  industryName?: string;
  companyScale?: string | null;
  typePreference?: string | null;
  typePreferenceList?: string[];
  budgetRange?: string | null;
  activityLevel?: ActivityLevel | null;
  profileTag?: ProfileTag | null;
  demandCount: number;
  demandAmount: number;
  dealCount: number;
  dealAmount: number;
  lastTouchTime?: string | null;
  lastTouchDesc?: string | null;
  contacts?: ProfileContact[];
  refreshTime?: string | null;
  idleDays?: number | null;
  tagReason?: string;
  recentDemands?: Record<string, any>[];
  recentOpportunities?: Record<string, any>[];
  recentFollows?: Record<string, any>[];
}

export interface TsCustomerProfileQuery extends PageQuery {
  keyword?: string;
  industryCodes?: string[];
  profileTags?: string[];
  activityLevels?: string[];
  budgetRange?: string;
  companyScale?: string;
  minDemandCount?: number;
  minDealCount?: number;
}

export interface TsCustomerProfileRefreshVo {
  total: number;
  inserted: number;
  updated: number;
  highPotential: number;
  stable: number;
  churnRisk: number;
  refreshTime: string;
  costMs: number;
}
