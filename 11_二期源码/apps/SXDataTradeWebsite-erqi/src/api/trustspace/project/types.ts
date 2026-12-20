/**
 * 标题：      api/trustspace/project/types.ts
 * 功能：      P14 项目管理类型（与后端 TsProjectVo / Bo / QueryBo / MilestoneBo / WeeklyBo / MinutesBo / DeliverableBo / RiskBo / AcceptBo / TerminateBo 一致）
 * 当前版本：   2.0
 * 创建信息：   AI研发 2026-12-12
 */
import type { AuditFields, PageQuery } from '../types';

export type ProjectStatus = 'PENDING' | 'IN_PROGRESS' | 'DELAYED' | 'DELIVERED' | 'CLOSED' | 'TERMINATED';
export type AcceptanceStatus = 'PENDING' | 'PASS' | 'REJECT' | 'CLOSING' | 'CLOSED';
export type DeliverableType = 'DELIVERABLE' | 'ACCEPTANCE' | 'CLOSE';
export type ProjectQuick = 'MINE' | 'DEPT' | 'OVERDUE' | 'ACCEPTING' | '';

export const PROJECT_STATUS = { PENDING: 'PENDING', IN_PROGRESS: 'IN_PROGRESS', DELAYED: 'DELAYED', DELIVERED: 'DELIVERED', CLOSED: 'CLOSED', TERMINATED: 'TERMINATED' } as const;
export const ACCEPTANCE_STATUS = { PENDING: 'PENDING', PASS: 'PASS', REJECT: 'REJECT', CLOSING: 'CLOSING', CLOSED: 'CLOSED' } as const;
/** 只读态 */
export const isProjectReadonly = (s?: string) => s === PROJECT_STATUS.CLOSED || s === PROJECT_STATUS.TERMINATED;

export interface TsProjectMemberVo {
  id: number | string;
  projectId: number | string;
  userId: number | string;
  userName?: string;
  roleName?: string;
}

export interface TsProjectMilestoneVo {
  milestoneId: number | string;
  projectId: number | string;
  milestoneName: string;
  planDate: string;
  ownerUserId?: number | string;
  ownerName?: string;
  doneFlag: '0' | '1';
  doneDate?: string;
  sortNo?: number;
  overdue?: boolean;
}

export interface TsProjectWeeklyVo {
  weeklyId: number | string;
  projectId: number | string;
  yearWeek: string;
  progress: number;
  doneContent: string;
  nextPlan?: string;
  riskIssue?: string;
  reportUserId?: number | string;
  reportUserName?: string;
  reportTime: string;
}

export interface TsProjectDeliverableVo {
  deliverableId: number | string;
  projectId: number | string;
  deliverableType: DeliverableType;
  title: string;
  ossId?: number | string;
  description?: string;
  uploadUserId?: number | string;
  uploadUserName?: string;
  uploadTime: string;
  version?: number;
  fileName?: string;
  url?: string;
}

export interface TsProjectMinutesVo {
  minutesId: number | string;
  projectId: number | string;
  title: string;
  content: string;
  attendees?: string;
  meetingTime: string;
  recordUserId?: number | string;
  recordUserName?: string;
  createTime?: string;
}

export interface TsProjectAcceptanceVo {
  acceptanceId: number | string;
  projectId: number | string;
  acceptanceType: 'ACCEPT' | 'CLOSE';
  initiateUserId?: number | string;
  initiateUserName?: string;
  initiateTime: string;
  result?: 'PASS' | 'REJECT' | null;
  opinion?: string;
  confirmUserId?: number | string;
  confirmUserName?: string;
  confirmTime?: string;
}

export interface TsProjectVo extends AuditFields {
  projectId: number | string;
  projectNo: string;
  projectName: string;
  opportunityId?: number | string;
  opportunityNo?: string;
  orderId: number | string;
  orderNo: string;
  customerName: string;
  signAmount: number;
  ownerUserId: number | string;
  ownerName?: string;
  ownerDeptId?: number | string;
  ownerDeptName?: string;
  planStartDate: string;
  planEndDate: string;
  actualEndDate?: string;
  deliveryContent: string;
  projectStatus: ProjectStatus;
  progress: number;
  riskFlag: '0' | '1';
  riskDesc?: string;
  milestoneTotal: number;
  milestoneDone: number;
  acceptanceStatus?: AcceptanceStatus;
  closeDesc?: string;
  closeTime?: string;
  remainDays?: number;
  overdue?: boolean;
  canEdit: boolean;
  canConfirm: boolean;
  currentYearWeek?: string;
  members?: TsProjectMemberVo[];
  milestones?: TsProjectMilestoneVo[];
  weeklies?: TsProjectWeeklyVo[];
  deliverables?: TsProjectDeliverableVo[];
  minutes?: TsProjectMinutesVo[];
  acceptances?: TsProjectAcceptanceVo[];
}

export interface TsProjectQuery extends PageQuery {
  keyword?: string;
  statusList?: string[];
  ownerUserId?: number | string;
  planEndFrom?: string;
  planEndTo?: string;
  riskOnly?: boolean;
  quick?: ProjectQuick;
}

export interface TsProjectBo {
  projectId?: number | string;
  projectName: string;
  opportunityId?: number | string;
  orderNo?: string;
  customerName: string;
  signAmount?: number;
  ownerUserId?: number | string;
  planStartDate?: string;
  planEndDate?: string;
  deliveryContent: string;
  memberUserIds?: (number | string)[];
}

export interface TsProjectMilestoneBo {
  milestoneId?: number | string;
  projectId: number | string;
  milestoneName: string;
  planDate?: string;
  ownerUserId?: number | string;
  doneFlag?: '0' | '1' | '';
  sortNo?: number;
}

export interface TsProjectWeeklyBo {
  projectId: number | string;
  yearWeek?: string;
  progress?: number;
  doneContent: string;
  nextPlan?: string;
  riskIssue?: string;
}

export interface TsProjectMinutesBo {
  projectId: number | string;
  title: string;
  content: string;
  attendees?: string;
  meetingTime?: string;
}

export interface TsProjectDeliverableBo {
  projectId: number | string;
  deliverableType?: DeliverableType;
  title: string;
  ossId?: number | string;
  description?: string;
}

export interface TsProjectRiskBo {
  projectId: number | string;
  flag: boolean;
  riskDesc?: string;
}

export interface TsProjectAcceptBo {
  projectId: number | string;
  result?: 'PASS' | 'REJECT';
  opinion?: string;
  ossIds?: (number | string)[];
}

export interface TsProjectTerminateBo {
  projectId: number | string;
  reason: string;
}

/** 超期扫描结果 */
export interface TsProjectOverdueScanVo {
  scanned: number;
  marked: number;
  notified: number;
  markedProjectNos: string[];
}
