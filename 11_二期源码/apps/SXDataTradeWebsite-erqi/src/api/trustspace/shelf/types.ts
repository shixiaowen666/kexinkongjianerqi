/**
 * 标题：      api/trustspace/shelf/types.ts
 * 功能：      上架模块契约（上下架申请 / 在架对象 / 候选检索 / 需求上架审核），与后端 shelf/domain/{bo,vo} 一致
 * 说明：      状态值：auditStatus PENDING|APPROVED|REJECTED|WITHDRAWN；shelfStatus ON|OFF|AUDITING|EXPIRED；applyType ON|OFF；objType RESOURCE|PRODUCT
 * 当前版本：   2.0
 * 创建信息：   AI研发（W1） 2026-12-12
 */
import type { ApproveLogVo, PageQuery, AttachmentVo } from '../types';

export type ShelfObjType = 'RESOURCE' | 'PRODUCT';
export type ShelfApplyType = 'ON' | 'OFF';
export type ShelfAuditStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'WITHDRAWN';
export type ShelfStatus = 'ON' | 'OFF' | 'AUDITING' | 'EXPIRED';

// ---------------------------------------------------------------- 上下架申请
/** U-03/E-14 下架弹窗提交载荷（资源 / 产品 / 需求共用） */
export interface TsShelfOffPayload {
  /** 字典 ts_off_reason */
  reasonCode?: string;
  /** yyyy-MM-dd HH:mm:ss，仅资源 / 产品下架申请使用 */
  planOffTime?: string;
  /** 补充说明 ≤300 字 */
  reason?: string;
}

export interface TsShelfApplyVo {
  applyId: number | string;
  applyNo: string;
  spaceId: number | string;
  objType: ShelfObjType;
  objId: number | string;
  objCode?: string;
  objName: string;
  objCategory?: string;
  sourceDept?: string;
  subjectId?: number | string;
  subjectName?: string;
  productVersion?: string;
  applyType: ShelfApplyType;
  shelfDesc?: string;
  /** U-03/E-14 下架原因（字典 ts_off_reason） */
  reasonCode?: string;
  /** U-03/E-14 计划下架时间 */
  planOffTime?: string;
  applicantId?: number | string;
  applicantName?: string;
  /** 已掩码 */
  applicantPhone?: string;
  auditStatus: ShelfAuditStatus;
  auditUserId?: number | string;
  auditUserName?: string;
  auditTime?: string;
  auditRemark?: string;
  applyTime?: string;
  createTime?: string;
}

export interface TsShelfApplyDetailVo extends TsShelfApplyVo {
  logs?: ApproveLogVo[];
  /** 证明材料（biz=SHELF_APPLY / field=PROOF） */
  attachments?: AttachmentVo[];
  /** P1ResourceDTO / P1ProductDTO 原文 */
  objSnapshot?: Record<string, any> | null;
  canAudit?: boolean;
  canWithdraw?: boolean;
}

export interface TsShelfApplyQuery extends PageQuery {
  spaceId?: number | string;
  objType?: ShelfObjType;
  applyType?: ShelfApplyType;
  auditStatusList?: ShelfAuditStatus[];
  keyword?: string;
  subjectId?: number | string;
  mineOnly?: boolean;
  applyFrom?: string;
  applyTo?: string;
}

export interface TsShelfSubmitBo {
  spaceId?: number | string;
  objType: ShelfObjType;
  objIds: (number | string)[];
  applyType: ShelfApplyType;
  shelfDesc?: string;
  /** 证明材料 ossId（≤5，pdf/jpg/png；批量提交时每张申请各绑定一份） */
  ossIds?: (number | string)[];
}

export interface TsShelfAuditBo {
  applyId?: number | string;
  applyIds?: (number | string)[];
  remark?: string;
}

// ---------------------------------------------------------------- 在架对象
export interface TsShelfItemVo {
  itemId: number | string;
  spaceId: number | string;
  objType: ShelfObjType;
  objId: number | string;
  objCode?: string;
  objName: string;
  subjectId?: number | string;
  subjectName?: string;
  productVersion?: string;
  shelfDesc?: string;
  shelfStatus: ShelfStatus;
  shelfTime?: string;
  offTime?: string;
  shelfUserId?: number | string;
  shelfUserName?: string;
  lastApplyId?: number | string;
  /** R7 F-5：最近一次申请摘要（后端列表回填）—— 行内「审核」/ 批量审批判断 lastAuditStatus === 'PENDING' */
  lastApplyNo?: string;
  lastApplyType?: 'ON' | 'OFF' | string;
  lastAuditStatus?: string;
  lastApplicantName?: string;
  createTime?: string;
}

export interface TsShelfItemDetailVo extends TsShelfItemVo {
  lastApply?: TsShelfApplyVo | null;
  logs?: ApproveLogVo[];
  objSnapshot?: Record<string, any> | null;
  canOff?: boolean;
}

export interface TsShelfItemQuery extends PageQuery {
  spaceId?: number | string;
  objType?: ShelfObjType;
  shelfStatusList?: ShelfStatus[];
  keyword?: string;
  subjectId?: number | string;
  shelfFrom?: string;
  shelfTo?: string;
}

// ---------------------------------------------------------------- 候选对象（经一期 Gateway）
export interface TsShelfCandidateVo {
  objId: number | string;
  objCode?: string;
  objName: string;
  objType: ShelfObjType;
  category?: string;
  sourceDept?: string;
  subjectId?: number | string;
  subjectName?: string;
  version?: string;
  updateTime?: string;
  /** null 未上架 / ON / OFF / AUDITING */
  spaceShelfStatus?: ShelfStatus | null;
  selectable?: boolean;
  /** F-4（架构师 C.5 后端回填）：候选所属 = 目标空间（行业映射） */
  industryCode?: string;
  spaceId?: number | string;
  spaceName?: string;
}

export interface TsShelfCandidateQuery extends PageQuery {
  spaceId?: number | string;
  keyword?: string;
  industryCode?: string;
  subjectId?: number | string;
  selectableOnly?: boolean;
}

// ---------------------------------------------------------------- 需求超市上架审核
export interface TsDemandShelfVo {
  shelfId: number | string;
  spaceId: number | string;
  demandId: number | string;
  demandNo?: string;
  demandName?: string;
  industryCode?: string;
  proposerName?: string;
  urgency?: string;
  demandStatus?: string;
  sortNo?: number;
  validUntil?: string;
  shelfDesc?: string;
  auditStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
  auditUserId?: number | string;
  auditTime?: string;
  auditRemark?: string;
  shelfStatus: ShelfStatus;
  publishTime?: string;
  offTime?: string;
  /** U-03/E-14 下架原因（字典 ts_off_reason） */
  offReasonCode?: string;
  /** U-03/E-14 下架补充说明 */
  offRemark?: string;
  createBy?: number | string;
  createTime?: string;
}

export interface TsDemandShelfQuery extends PageQuery {
  spaceId?: number | string;
  auditStatusList?: string[];
  shelfStatusList?: ShelfStatus[];
  keyword?: string;
}

export interface TsDemandShelfAuditBo {
  shelfId: number | string;
  remark?: string;
}
