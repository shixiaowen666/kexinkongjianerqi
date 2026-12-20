/**
 * 标题：      api/trustspace/opportunity/types.ts
 * 功能：      P11 商机管理类型（与后端 TsOpportunityVo / Bo / QueryBo / StageBo / WinBo / LoseBo / MemberBo / LinkOrderBo 一致）
 * 当前版本：   2.0
 * 创建信息：   AI研发 2026-12-12
 */
import type { AuditFields, PageQuery } from '../types';

export type OppStage = 'CONTACT' | 'CONFIRM' | 'QUOTE' | 'NEGOTIATE' | 'WON' | 'LOST';
export type LoseReason = 'PRICE' | 'MISMATCH' | 'BUDGET_CANCEL' | 'COMPETITOR' | 'OTHER';
export type OppQuick = 'MINE' | 'DEPT' | 'ASSIST' | '';

/** 阶段元信息（顺序即看板列顺序；默认赢率与后端 OppStage 一致） */
export interface OppStageMeta {
  code: OppStage;
  label: string;
  winRate: number;
  final: boolean;
}
export const OPP_STAGES: OppStageMeta[] = [
  { code: 'CONTACT', label: '初步接触', winRate: 20, final: false },
  { code: 'CONFIRM', label: '需求确认', winRate: 40, final: false },
  { code: 'QUOTE', label: '方案报价', winRate: 60, final: false },
  { code: 'NEGOTIATE', label: '商务谈判', winRate: 80, final: false },
  { code: 'WON', label: '赢单', winRate: 100, final: true },
  { code: 'LOST', label: '输单', winRate: 0, final: true }
];
export const oppStageOf = (code?: string) => OPP_STAGES.find((s) => s.code === code);

export interface TsOpportunityMemberVo {
  id: number | string;
  opportunityId: number | string;
  userId: number | string;
  userName?: string;
  memberRole: 'OWNER' | 'ASSIST';
}

export interface TsOpportunityStageLogVo {
  logId: number | string;
  opportunityId: number | string;
  fromStage?: OppStage | null;
  toStage: OppStage;
  amountBefore?: number | null;
  amountAfter?: number | null;
  description: string;
  operatorId?: number | string;
  operatorName?: string;
  operateTime: string;
}

export interface TsOpportunityVo extends AuditFields {
  opportunityId: number | string;
  opportunityNo: string;
  opportunityName: string;
  clueId?: number | string;
  clueNo?: string;
  demandId?: number | string;
  customerName: string;
  industryCode: string;
  industryName?: string;
  stage: OppStage;
  winRate: number;
  expectedAmount: number;
  weightedAmount?: number;
  expectedSignDate: string;
  competitors?: string;
  decisionMaker?: string;
  decisionTitle?: string;
  productIds?: string;
  ownerUserId: number | string;
  ownerName?: string;
  ownerDeptId?: number | string;
  ownerDeptName?: string;
  orderNo?: string;
  orderId?: number | string;
  loseReason?: LoseReason;
  loseDesc?: string;
  signAmount?: number;
  signDate?: string;
  lastPushTime?: string;
  projectId?: number | string;
  projectNo?: string;
  stageDays: number;
  canEdit: boolean;
  members?: TsOpportunityMemberVo[];
  stageLogs?: TsOpportunityStageLogVo[];
}

export interface TsOpportunityQuery extends PageQuery {
  keyword?: string;
  industryCodes?: string[];
  stageList?: string[];
  ownerUserId?: number | string;
  /** 区域（W7 P13 下钻口径：客户所属伙伴 region_city） */
  region?: string;
  expectedSignFrom?: string;
  expectedSignTo?: string;
  quick?: OppQuick;
  /** F-17：列表 / 看板默认排除已赢单（WON）；为 true 或 stageList 显式含 WON 时返回 */
  includeWon?: boolean;
}

export interface TsOpportunityBo {
  opportunityId?: number | string;
  opportunityName: string;
  clueId?: number | string;
  demandId?: number | string;
  customerName: string;
  industryCode: string;
  winRate?: number;
  expectedAmount?: number;
  expectedSignDate?: string;
  competitors?: string;
  decisionMaker?: string;
  decisionTitle?: string;
  productIdList?: (number | string)[];
  ownerUserId?: number | string;
  memberUserIds?: (number | string)[];
}

export interface TsOpportunityStageBo {
  opportunityId: number | string;
  toStage: OppStage;
  winRate?: number;
  expectedAmount?: number;
  description: string;
}

export interface TsOpportunityFollowBo {
  opportunityId: number | string;
  content: string;
}

export interface TsOpportunityMemberBo {
  opportunityId: number | string;
  memberUserIds: (number | string)[];
}

export interface TsOpportunityLinkOrderBo {
  opportunityId: number | string;
  orderNo: string;
}

export interface TsOpportunityWinBo {
  opportunityId: number | string;
  orderNo: string;
  signAmount?: number;
  signDate?: string;
  planStartDate?: string;
  planEndDate?: string;
  deliveryContent?: string;
  description?: string;
}

export interface TsOpportunityLoseBo {
  opportunityId: number | string;
  loseReason: LoseReason | '';
  loseDesc?: string;
}

/** 一期订单（P1OrderDTO 子集，经 Gateway） */
export interface P1OrderVo {
  orderId: number | string;
  orderNo: string;
  productName?: string;
  buyerName?: string;
  amount?: number;
  orderStatus?: string;
  orderTime?: string;
}
