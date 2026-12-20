/**
 * 标题：      api/trustspace/clue/types.ts
 * 功能：      P10 线索管理类型（与后端 TsClueVo / TsClueBo / TsClueQueryBo / TsClueFollowBo / TsClueConvertBo 一致）
 * 当前版本：   2.0
 * 创建信息：   AI研发 2026-12-12
 */
import type { AuditFields, PageQuery } from '../types';

export type ClueStatus = 'PENDING' | 'FOLLOWING' | 'CONVERTED' | 'INVALID';
export type ClueSource = 'PARTNER' | 'WEBSITE' | 'EXPO' | 'PHONE' | 'REFERRAL' | 'OTHER';
export type OverdueLevel = 'NONE' | 'WARN' | 'DANGER';
export type ClueQuick = 'MINE' | 'DEPT' | 'OVERDUE' | '';

export interface TsClueFollowVo {
  followId: number | string;
  clueId: number | string;
  followType: string;
  content: string;
  nextFollowTime?: string;
  followUserId?: number | string;
  followUserName?: string;
  followTime: string;
}

export interface TsClueVo extends AuditFields {
  clueId: number | string;
  clueNo: string;
  clueName: string;
  customerName: string;
  clueSource: ClueSource;
  referrerPartnerId?: number | string;
  referrerPartnerName?: string;
  industryCode: string;
  industryName?: string;
  contactName: string;
  contactTitle?: string;
  /** 列表脱敏；详情 plain=true 为完整 */
  contactPhone: string;
  intention: string;
  budget?: number;
  expectedDealDate?: string;
  ownerUserId: number | string;
  ownerName?: string;
  ownerDeptId?: number | string;
  ownerDeptName?: string;
  clueLevel: 'A' | 'B' | 'C';
  clueStatus: ClueStatus;
  followCount: number;
  lastFollowTime?: string;
  nextFollowTime?: string;
  demandId?: number | string;
  opportunityId?: number | string;
  opportunityNo?: string;
  invalidReason?: string;
  idleDays: number;
  overdueLevel: OverdueLevel;
  canEdit: boolean;
  follows?: TsClueFollowVo[];
}

export interface TsClueQuery extends PageQuery {
  keyword?: string;
  industryCodes?: string[];
  statusList?: string[];
  sourceList?: string[];
  levelList?: string[];
  ownerUserId?: number | string;
  createTimeFrom?: string;
  createTimeTo?: string;
  quick?: ClueQuick;
  /** F-16：默认列表排除已转化（CONVERTED）；为 true 或 statusList 显式含 CONVERTED 时返回 */
  includeConverted?: boolean;
}

export interface TsClueBo {
  clueId?: number | string;
  clueName: string;
  customerName: string;
  clueSource: ClueSource | '';
  referrerPartnerId?: number | string;
  referrerPartnerName?: string;
  industryCode: string;
  contactName: string;
  contactTitle?: string;
  contactPhone: string;
  intention: string;
  budget?: number;
  expectedDealDate?: string;
  ownerUserId?: number | string;
  clueLevel: 'A' | 'B' | 'C';
  nextFollowTime?: string;
  demandId?: number | string;
}

export interface TsClueFollowBo {
  clueId: number | string;
  followType: string;
  content: string;
  nextFollowTime?: string;
  clueLevel?: 'A' | 'B' | 'C' | '';
}

export interface TsClueConvertBo {
  clueId: number | string;
  opportunityName?: string;
  expectedAmount?: number;
  expectedSignDate?: string;
  competitors?: string;
  decisionMaker?: string;
  decisionTitle?: string;
  productIds?: (number | string)[];
  memberUserIds?: (number | string)[];
}

export interface TsClueInvalidBo {
  clueId: number | string;
  invalidReason: string;
}

/** 推荐伙伴选项（来源 W3 ts_partner，只读） */
export interface PartnerOption {
  partnerId: number | string;
  partnerName: string;
}

/** 线索状态常量（与字典 ts_clue_status 一致；公共 enums/trustspace 仅含 pill 映射，此处为本包状态值） */
export const CLUE_STATUS = { PENDING: 'PENDING', FOLLOWING: 'FOLLOWING', CONVERTED: 'CONVERTED', INVALID: 'INVALID' } as const;
