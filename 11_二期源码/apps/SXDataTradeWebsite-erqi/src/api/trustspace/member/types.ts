/**
 * 标题：      api/trustspace/member/types.ts
 * 功能：      子空间成员 / 运营中心概览 / 门户咨询意向契约，与后端 space/domain/{bo,vo}（TsSpaceMemberBo/Vo、TsOpCenterOverviewVo、TsSpaceConsultVo）一致
 * 当前版本：   2.0
 * 创建信息：   AI研发（W1） 2026-12-12
 */
import type { TsSpaceTemplateVo, TsSpaceVo } from '../space/types';

export type MemberRole = 'SPACE_ADMIN' | 'OPERATOR' | 'VIEWER';

export interface TsSpaceMemberVo {
  memberId: number | string;
  spaceId: number | string;
  userId: number | string;
  userName?: string;
  /** 已掩码 */
  phone?: string;
  deptId?: number | string;
  deptName?: string;
  memberRole: MemberRole;
  /** 0 正常 / 1 停用 */
  status: '0' | '1';
  joinTime?: string;
  remark?: string;
  /** 空间负责人（不可停用 / 移除） */
  owner?: boolean;
}

export interface TsSpaceMemberBo {
  spaceId?: number | string;
  userId: number | string;
  memberRole: MemberRole;
  remark?: string;
}

export interface TsOpCenterOverviewVo {
  space: TsSpaceVo;
  template?: TsSpaceTemplateVo | null;
  memberCount: number;
  resourceCount: number;
  productCount: number;
  partnerCount: number;
  demandCount: number;
  pendingShelfCount: number;
  pendingTodoCount: number;
}

// ---------------------------------------------------------------- 门户咨询 / 订购意向（R5 台账 W2-R4-6；只读 W2 的 ts_portal_consult）
export type ConsultType = 'CONSULT' | 'ORDER';
export type ConsultStatus = 'PENDING' | 'REPLIED' | 'CLOSED';

export interface TsSpaceConsultVo {
  consultId: number | string;
  spaceId: number | string;
  /** PRODUCT / DEMAND / RESOURCE / PARTNER */
  objType: string;
  objId: number | string;
  objName?: string;
  consultType: ConsultType;
  consultUserId?: number | string;
  /** 已脱敏 */
  consultName?: string;
  /** 已脱敏 */
  consultPhone?: string;
  content: string;
  replyContent?: string;
  replyTime?: string;
  status: ConsultStatus;
  createTime?: string;
}

export interface TsSpaceConsultQuery {
  spaceId?: number | string;
  consultType?: ConsultType | '';
  status?: ConsultStatus | '';
  objType?: string;
  keyword?: string;
}
