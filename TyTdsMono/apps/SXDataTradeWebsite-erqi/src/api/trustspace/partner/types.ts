/**
 * 标题：      api/trustspace/partner/types.ts
 * 功能：      生态伙伴（入驻申请 / 资质 / 伙伴档案 / 分级流水 / 合作记录）类型契约
 * 说明：      与后端 org.dromara.trustspace.partner.domain.{vo,bo} 字段一致（camelCase）。
 * 当前版本：   2.0
 * 创建信息：   AI研发(W3) 2026-12-11
 */
import type { ApproveLogVo, AttachmentVo, AuditFields, PageQuery } from '../types';

export type PartnerAuditStatus = 'UNSUBMITTED' | 'PENDING' | 'APPROVED' | 'REJECTED';
export type PartnerLevel = 'STRATEGIC' | 'CORE' | 'NORMAL';
export type CoopStatus = 'ACTIVE' | 'PAUSED' | 'TERMINATED';
export type QualStatus = 'VALID' | 'EXPIRING' | 'EXPIRED';
export type PartnerRole = 'SELLER' | 'SERVICE_PROVIDER' | 'BUYER';
export type JoinChannel = 'INVEST' | 'REFERRAL' | 'SELF';
export type QualType = 'LICENSE' | 'CERT' | 'OTHER';

export interface TsPartnerQualificationVo {
  qualId?: number | string;
  applyId?: number | string;
  partnerId?: number | string;
  qualType: QualType;
  qualName: string;
  certNo?: string;
  issuer?: string;
  validFrom?: string;
  validUntil?: string;
  ossId?: number | string;
  status?: QualStatus;
  createTime?: string;
  fileName?: string;
  url?: string;
}

export interface TsPartnerQualificationBo {
  qualId?: number | string;
  qualType: QualType;
  qualName: string;
  certNo?: string;
  issuer?: string;
  validFrom?: string;
  validUntil?: string;
  ossId?: number | string;
}

export interface TsPartnerApplyVo extends AuditFields {
  applyId: number | string;
  applyNo: string;
  spaceId: number | string;
  spaceName?: string;
  subjectId?: number | string;
  subjectName: string;
  creditCode: string;
  subjectType: string;
  applyRole: PartnerRole;
  openedRoles?: string;
  industryCodes: string;
  industryNames?: string;
  registerCapital?: number;
  establishDate?: string;
  legalPerson?: string;
  contactName?: string;
  contactPhone?: string;
  contactEmail?: string;
  registerAddress?: string;
  businessScope?: string;
  capabilityDesc?: string;
  joinChannel: JoinChannel;
  recommenderId?: number | string;
  recommenderName?: string;
  recommendDeptId?: number | string;
  joinDesc?: string;
  auditStatus: PartnerAuditStatus;
  auditUserId?: number | string;
  auditUserName?: string;
  auditTime?: string;
  rejectReason?: string;
  partnerId?: number | string;
  partnerNo?: string;
  applyTime?: string;
  applyUserId?: number | string;
  qualCount?: number;
  qualifications?: TsPartnerQualificationVo[];
  attachments?: AttachmentVo[];
  logs?: ApproveLogVo[];
  canEdit?: boolean;
}

export interface TsPartnerApplyQuery extends PageQuery {
  keyword?: string;
  spaceId?: number | string;
  joinChannels?: string[];
  auditStatusList?: string[];
  applyRoles?: string[];
  subjectTypes?: string[];
  applyTimeFrom?: string;
  applyTimeTo?: string;
  mineOnly?: boolean;
}

export interface TsPartnerApplyBo {
  applyId?: number | string;
  spaceId?: number | string;
  subjectId?: number | string;
  subjectName: string;
  creditCode: string;
  subjectType: string;
  applyRole: PartnerRole | '';
  industryCodes: string;
  registerCapital?: number;
  establishDate?: string;
  legalPerson: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  registerAddress?: string;
  businessScope?: string;
  capabilityDesc?: string;
  joinChannel: JoinChannel | '';
  recommenderId?: number | string;
  recommenderName?: string;
  joinDesc?: string;
  qualifications: TsPartnerQualificationBo[];
  attachmentOssIds?: (number | string)[];
}

export interface TsPartnerAuditBo {
  applyId: number | string;
  opinion?: string;
  accountUserId?: number | string;
  partnerLevel?: PartnerLevel;
  managerUserId?: number | string;
}

export interface TsPartnerCoopLogVo {
  logId: number | string;
  partnerId: number | string;
  logType: string;
  refType?: string;
  refId?: number | string;
  title?: string;
  score?: number;
  amount?: number;
  result?: string;
  content?: string;
  operatorId?: number | string;
  operatorName?: string;
  logTime: string;
}

export interface TsPartnerLevelLogVo {
  logId: number | string;
  partnerId: number | string;
  fromLevel?: PartnerLevel;
  toLevel: PartnerLevel;
  reason?: string;
  operatorId?: number | string;
  operatorName?: string;
  operateTime: string;
}

export interface TsPartnerVo extends AuditFields {
  partnerId: number | string;
  partnerNo: string;
  spaceId: number | string;
  spaceName?: string;
  subjectId?: number | string;
  partnerName: string;
  displayName?: string;
  creditCode?: string;
  subjectType: string;
  roles?: string;
  industryCodes?: string;
  industryNames?: string;
  capabilityTags?: string;
  partnerLevel: PartnerLevel;
  coopStatus: CoopStatus;
  coopStartDate?: string;
  lastCoopTime?: string;
  managerUserId?: number | string;
  managerName?: string;
  legalPerson?: string;
  contactName?: string;
  contactPhone?: string;
  contactEmail?: string;
  registerAddress?: string;
  regionCity?: string;
  registerCapital?: number;
  establishDate?: string;
  businessScope?: string;
  capabilityDesc?: string;
  intro?: string;
  logoOssId?: number | string;
  ratingScore?: number;
  qualStatus?: QualStatus;
  qualExpireDate?: string;
  accountUserId?: number | string;
  accountUserName?: string;
  remark?: string;
  qualifications?: TsPartnerQualificationVo[];
  coopLogs?: TsPartnerCoopLogVo[];
  levelLogs?: TsPartnerLevelLogVo[];
}

export interface TsPartnerQuery extends PageQuery {
  keyword?: string;
  spaceId?: number | string;
  partnerLevels?: string[];
  coopStatusList?: string[];
  subjectTypes?: string[];
  qualStatusList?: string[];
  role?: string;
  capabilityTag?: string;
  managerUserId?: number | string;
  expiringOnly?: boolean;
}

export interface TsPartnerBo {
  partnerId: number | string;
  displayName?: string;
  capabilityTags?: string;
  managerUserId?: number | string;
  managerName?: string;
  legalPerson?: string;
  contactName?: string;
  contactPhone?: string;
  contactEmail?: string;
  registerAddress?: string;
  regionCity?: string;
  registerCapital?: number;
  establishDate?: string;
  businessScope?: string;
  capabilityDesc?: string;
  intro?: string;
  logoOssId?: number | string;
  remark?: string;
}

export interface TsPartnerContactVo {
  partnerId: number | string;
  creditCode?: string;
  legalPerson?: string;
  contactName?: string;
  contactPhone?: string;
  contactEmail?: string;
}

export interface TsPartnerLevelBo {
  toLevel: PartnerLevel;
  reason: string;
}

export interface TsPartnerStatusBo {
  coopStatus: CoopStatus;
  reason: string;
}

export interface TsPartnerCoopLogBo {
  logType: 'RATING' | 'CONTRIBUTION';
  title: string;
  score?: number;
  amount?: number;
  result?: string;
  content?: string;
}

/** 一期订单（经 Phase1OrderGateway，字段与 P1OrderDTO 一致） */
export interface P1OrderVo {
  orderId: number | string;
  orderNo: string;
  spaceId?: number | string;
  productId?: number | string;
  productName?: string;
  sellerSubject?: number | string;
  buyerSubject?: number | string;
  buyerName?: string;
  amount?: number;
  orderStatus?: string;
  regionCity?: string;
  industryCode?: string;
  orderTime?: string;
  payTime?: string;
  finishTime?: string;
}

export interface TsPartnerContributionVo {
  partnerId: number | string;
  subjectId?: number | string;
  orderCount: number;
  orderAmount: number;
  recentOrderCount: number;
  recentOrderAmount: number;
  recentOrders: P1OrderVo[];
  manualContribution: number;
  ratingCount: number;
  ratingScore?: number;
  taskAccepted: number;
  taskTotal: number;
}
