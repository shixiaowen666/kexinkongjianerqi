/**
 * 标题：      api/trustspace/space/types.ts
 * 功能：      行业空间管理（子空间 / 创建申请 / 模板 / 门户配置 / 成员）类型契约
 * 说明：      与后端 org.dromara.trustspace.space.domain.{vo,bo} 字段一致。
 * 当前版本：   2.0
 * 创建信息：   AI研发 2026-12-11
 */
import type { AuditFields, ApproveLogVo, AttachmentVo, PageQuery, TimeRangeQuery } from '../types';
import type { SpaceApplyStatus, SpaceStatus } from '@sx2a/enums/trustspace';

export interface TsSpaceVo extends AuditFields {
  spaceId: number | string;
  spaceName: string;
  spaceCode: string;
  industryCode: string;
  industryName?: string;
  templateCode?: string;
  portalUrl?: string;
  ownerUserId?: number | string;
  ownerName?: string;
  ownerPhone?: string;
  operatorSubject?: string;
  intro?: string;
  positioning?: string;
  mainSources?: string;
  themeColor?: string;
  status: SpaceStatus;
  approveStatus?: string;
  approveRemark?: string;
  progressPortal?: '0' | '1';
  progressCenter?: '0' | '1';
  progressShelf?: '0' | '1';
  /** 已开通项数 0–3（后端 TsSpaceVo.progressCount） */
  progressCount?: number;
  effectiveTime?: string;
  disableTime?: string;
  sortNo?: number;
  remark?: string;
  /** 统计（列表展示） */
  memberCount?: number;
  shelfResourceCount?: number;
  shelfProductCount?: number;
  partnerCount?: number;
}

export interface TsSpaceQuery extends PageQuery, TimeRangeQuery {
  keyword?: string;
  industryCodes?: string[] | string;
  statusList?: string[] | string;
  approveStatus?: string;
  createTimeFrom?: string;
  createTimeTo?: string;
  mineOnly?: boolean;
}

export interface TsSpaceTemplateVo {
  templateId: number | string;
  templateCode: string;
  industryCode: string;
  industryName: string;
  themeColor: string;
  defaultTitle: string;
  defaultColumns?: string;
  industryTags?: string;
  previewUrl?: string;
  sortNo?: number;
  status?: string;
}

export interface TsSpaceApplyVo extends AuditFields {
  applyId: number | string;
  applyNo: string;
  spaceId?: number | string;
  spaceName: string;
  spaceCode: string;
  industryCode: string;
  industryName?: string;
  templateCode?: string;
  operatorSubject?: string;
  ownerUserId?: number | string;
  ownerName?: string;
  ownerPhone?: string;
  plannedOpenDate?: string;
  positioning?: string;
  intro?: string;
  portalTitle?: string;
  themeColor?: string;
  applyStatus: SpaceApplyStatus;
  /** 1 提交 / 2 审核 / 3 开通门户 / 4 开通运营中心 */
  currentStep?: number;
  auditUserId?: number | string;
  auditUserName?: string;
  auditTime?: string;
  auditRemark?: string;
  submitTime?: string;
  attachments?: AttachmentVo[];
  logs?: ApproveLogVo[];
  canWithdraw?: boolean;
  canEdit?: boolean;
  canAudit?: boolean;
}

export interface TsSpaceApplyBo {
  applyId?: number | string;
  spaceName: string;
  spaceCode: string;
  industryCode: string;
  templateCode?: string;
  operatorSubject?: string;
  ownerUserId?: number | string;
  ownerName?: string;
  ownerPhone?: string;
  plannedOpenDate?: string;
  positioning?: string;
  intro?: string;
  portalTitle?: string;
  themeColor?: string;
  /** 附件 ossId 列表（运营方案等） */
  attachmentOssIds?: Array<number | string>;
}

export interface TsSpaceApplyQuery extends PageQuery {
  keyword?: string;
  industryCodes?: string[] | string;
  applyStatusList?: string[] | string;
  applyTimeFrom?: string;
  applyTimeTo?: string;
  mineOnly?: boolean;
}

export interface TsSpaceAuditBo {
  applyId: number | string;
  opinion?: string;
}

export interface TsSpacePortalColumn {
  code: string;
  name: string;
  sort: number;
  enabled?: boolean;
}

export interface TsSpacePortalConfigVo extends AuditFields {
  configId: number | string;
  spaceId: number | string;
  portalTitle: string;
  logoOssId?: number | string;
  logoUrl?: string;
  themeColor?: string;
  slogan?: string;
  intro?: string;
  columnsJson?: string;
  columns?: TsSpacePortalColumn[];
  publishTime?: string;
  banners?: TsSpacePortalBannerVo[];
}

export interface TsSpacePortalBannerVo {
  bannerId?: number | string;
  spaceId?: number | string;
  ossId: number | string;
  url?: string;
  title?: string;
  linkUrl?: string;
  sortNo?: number;
}

export interface TsSpaceMemberVo {
  memberId: number | string;
  spaceId: number | string;
  userId: number | string;
  userName: string;
  phone?: string;
  deptId?: number | string;
  deptName?: string;
  memberRole: 'SPACE_ADMIN' | 'OPERATOR' | 'VIEWER';
  status: '0' | '1';
  joinTime?: string;
  remark?: string;
}
