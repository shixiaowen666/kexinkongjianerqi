/**
 * 标题：      api/trustspace/demand/types.ts
 * 功能：      需求域（P02 需求库 / P03 需求超市 / 匹配 / 转线索）类型契约
 * 说明：      与后端 org.dromara.trustspace.demand.domain.{vo,bo} 字段一致（camelCase）。
 * 当前版本：   2.0
 * 创建信息：   AI研发（W4） 2026-12-11
 */
import type { AttachmentVo, AuditFields, PageQuery } from '../types';

export type DemandStatus = 'DRAFT' | 'UNCLAIMED' | 'FOLLOWING' | 'CLOSED';
export type DemandSource = 'PORTAL' | 'STAFF' | 'PHASE1';
export type DemandType = 'PURCHASE' | 'PROCESS' | 'CONSULT' | 'INTEGRATE' | 'OTHER';
export type Urgency = 'URGENT' | 'HIGH' | 'MEDIUM' | 'LOW';
export type FollowType = 'PHONE' | 'VISIT' | 'WECHAT' | 'EMAIL' | 'MEETING' | 'CONSULT' | 'SYSTEM';
export type MatchObjType = 'PRODUCT' | 'SOLUTION' | 'PARTNER';
export type MarketTab = 'UNCLAIMED' | 'CLAIMED' | 'MINE';

export interface TsDemandFollowVo {
  followId: number | string;
  demandId: number | string;
  followType: FollowType;
  followTypeName?: string;
  content: string;
  nextTime?: string;
  followUserId?: number | string;
  followUserName?: string;
  followTime: string;
}

export interface TsDemandClaimVo {
  claimId: number | string;
  demandId: number | string;
  claimDeptId?: number | string;
  claimDeptName?: string;
  claimUserId?: number | string;
  claimUserName?: string;
  claimTime: string;
  releaseTime?: string;
  releaseReason?: string;
}

/** 关联方案（W3 方案库「引用方案到需求」写入 ts_solution_ref；只读） */
export interface TsDemandRefSolutionVo {
  refId: number | string;
  solutionId: number | string;
  solutionNo?: string;
  solutionName?: string;
  industryCode?: string;
  industryName?: string;
  sceneSummary?: string;
  publishStatus?: string;
  ownerName?: string;
  refUserId?: number | string;
  refUserName?: string;
  refTime: string;
}

export interface TsMatchResultVo {
  objType: MatchObjType;
  objId: number | string;
  objName: string;
  subTitle?: string;
  score: number;
  reasons: string[];
  /** PHASE1 一期产品 / SPACE 空间方案 / PARTNER 生态伙伴 */
  source?: string;
}

export interface TsMatchLogVo {
  logId: number | string;
  demandId: number | string;
  matchType?: string;
  resultCount?: number;
  matchUserId?: number | string;
  matchUserName?: string;
  matchTime: string;
  results?: TsMatchResultVo[];
}

export interface TsDemandVo extends AuditFields {
  demandId: number | string;
  demandNo: string;
  spaceId?: number | string;
  demandSource: DemandSource;
  phase1Id?: number | string;
  demandName: string;
  proposerType?: 'PARTNER' | 'CUSTOMER';
  proposerId?: number | string;
  proposerName: string;
  industryCode: string;
  industryName?: string;
  demandType: DemandType;
  urgency: Urgency;
  expectedValue?: number;
  budgetMin?: number;
  budgetMax?: number;
  description: string;
  expectedDate?: string;
  ownerDeptId?: number | string;
  ownerDeptName?: string;
  marketFlag?: '0' | '1';
  demandStatus: DemandStatus;
  claimDeptId?: number | string;
  claimDeptName?: string;
  claimUserId?: number | string;
  claimUserName?: string;
  claimTime?: string;
  followCount?: number;
  lastFollowTime?: string;
  clueId?: number | string;
  clueNo?: string;
  tags?: string;
  contactName?: string;
  /** 脱敏；明文经 getDemandContact 留痕获取 */
  contactPhone?: string;
  publishUserId?: number | string;
  publishTime?: string;
  closeReason?: string;
  shelfId?: number | string;
  shelfStatus?: 'AUDITING' | 'ON' | 'OFF' | 'EXPIRED';
  shelfAuditStatus?: 'PENDING' | 'APPROVED' | 'REJECTED';
  shelfAuditRemark?: string;
  canEdit?: boolean;
  canClaim?: boolean;
  canRelease?: boolean;
  canFollow?: boolean;
  canPublish?: boolean;
  canWithdrawPublish?: boolean;
  canClose?: boolean;
  canToClue?: boolean;
  follows?: TsDemandFollowVo[];
  claims?: TsDemandClaimVo[];
  refSolutions?: TsDemandRefSolutionVo[];
  lastMatch?: TsMatchLogVo | null;
  attachments?: AttachmentVo[];
}

export interface TsDemandQuery extends PageQuery {
  keyword?: string;
  spaceId?: number | string;
  industryCodes?: string[] | string;
  demandStatusList?: string[] | string;
  demandTypes?: string[] | string;
  urgencyList?: string[] | string;
  demandSources?: string[] | string;
  marketFlag?: '0' | '1' | '';
  mineOnly?: boolean;
  ownerDeptId?: number | string;
  claimUserId?: number | string;
  createTimeFrom?: string;
  createTimeTo?: string;
  tab?: MarketTab;
  /** F-17：true 只看已转为线索的需求（需求库「已转化」页签）；默认排除已转化。需求超市忽略 */
  converted?: boolean;
}

export interface TsDemandBo {
  demandId?: number | string;
  spaceId?: number | string;
  demandName: string;
  proposerType?: 'PARTNER' | 'CUSTOMER';
  proposerId?: number | string;
  proposerName: string;
  industryCode: string;
  demandType: DemandType | '';
  urgency?: Urgency;
  expectedValue?: number;
  budgetMin?: number;
  budgetMax?: number;
  description: string;
  expectedDate?: string;
  ownerDeptId?: number | string;
  tags?: string;
  contactName?: string;
  contactPhone?: string;
  attachmentOssIds?: (number | string)[];
  saveAsDraft?: boolean;
}

export interface TsDemandFollowBo {
  demandId: number | string;
  followType: FollowType | '';
  content: string;
  nextTime?: string;
}

export interface TsDemandActionBo {
  demandId: number | string;
  reason?: string;
}

export interface TsDemandPublishBo {
  demandId: number | string;
  spaceId?: number | string;
  validUntil?: string;
  shelfDesc?: string;
  sortNo?: number;
}

export interface TsDemandToClueBo {
  demandId: number | string;
  clueName?: string;
  contactName?: string;
  contactTitle?: string;
  contactPhone?: string;
  clueLevel?: 'A' | 'B' | 'C' | '';
  budget?: number;
  expectedDealDate?: string;
  intention?: string;
  ownerUserId?: number | string;
}

export type DemandStats = Record<'total' | DemandStatus | 'market' | 'toClue', number>;
