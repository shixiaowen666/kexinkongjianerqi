/**
 * 标题：      dispute/types.ts
 * 功能：      数据资源公示（异议）相关类型
 * 说明：      字段对齐 Apifox「基础支撑模块平台 / 数据相关接口 / 数据资源公示」
 *            DataResourcePublicityVo / 查询分页接口；状态文案使用字典 data_resource_publicity_status
 *            异议处理状态使用字典 data_resource_publicity_objection_status
 *            所有 ID 字段使用 string，避免大整型精度丢失
 */
import { selectDictLabel } from '@/utils/ruoyi';

/** 审批进度节点 WorkflowProgressNode */
export interface WorkflowProgressNode {
  /** 节点名称 */
  nodeName?: string;
  /** 节点编码 */
  nodeCode?: string;
  /** 展示状态：done / processing / pending */
  status?: string;
  /** 展示状态中文 */
  statusText?: string;
  /** 完成/处理时间 */
  finishTime?: string;
  /** 审批人用户ID */
  approver?: string;
  /** 审批人展示文案 */
  approverText?: string;
  /** 审批意见 */
  message?: string;
  /** 是否业务自定义节点 */
  customNode?: boolean;
}

/** 资源审批及公示处理进度 WorkflowProgressResult */
export interface WorkflowProgressResult {
  instanceId?: string;
  /** 流程/业务整体状态 */
  flowStatus?: string;
  /** 流程/业务整体状态中文 */
  flowText?: string;
  nodes?: WorkflowProgressNode[];
}

/** 数据资源公示异议视图对象 DataResourcePublicityObjectionVo */
export interface ResourcePublicityObjectionVO {
  /** 主键ID */
  objectionId?: string;
  /** 公示ID */
  publicityId?: string;
  /** 异议提出人用户ID */
  objectorUserId?: string;
  /** 异议提出人/组织名称 */
  objectorName?: string;
  /** 联系电话 */
  contactPhone?: string;
  /** 异议内容 */
  objectionContent?: string;
  /** 最终处理意见 */
  handleOpinion?: string;
  /** 处理状态：字典 data_resource_publicity_objection_status（0待处理/1已审定有效/2已审定无效/3已撤回） */
  handleStatus?: string;
  /** 异议提交时间 */
  submitTime?: string;
  /** 处理时间 */
  handleTime?: string;
}

/** 公示证书 OSS 文件 */
export interface ResourcePublicityCertificateOssVO {
  ossId?: string;
  fileName?: string;
  fileUrl?: string;
}

/** 数据资源公示视图对象 DataResourcePublicityVo */
export interface ResourcePublicityVO {
  /** 异议ID */
  objectionId?: string;
  /** 主键ID */
  publicityId?: string;
  /** 公示编号 */
  publicityNo?: string;
  /** 公示类型 */
  publicityType?: string;
  /** 资源ID */
  resourceId?: string;
  acctCertId?: string;
  /** 公示开始时间 */
  publicityStartAt?: string;
  /** 公示结束时间 */
  publicityEndAt?: string;
  /** 当前暂停开始时间 */
  pauseStartedAt?: string;
  /** 累计暂停秒数 */
  totalPausedSeconds?: number;
  /** 公示天数 */
  publicityDays?: number;
  /** 发布时间 */
  publishAt?: string;
  /** 公示状态：0-公示中, 1-异议处理中, 2-已作废, 3-已颁证 */
  status?: string | number;
  /** 待处理数 */
  unhandledCount?: number;
  /** 异议数 */
  objectionCount?: number;
  /** 是否允许提前结束公示 0-否 1-是 */
  allowEarlyEnd?: number;
  /** 是否可结束公示（操作列「结束公示」显隐，仅 true 展示） */
  canEndPublicity?: boolean;
  /** 资源唯一标识 */
  resourceNo?: string;
  /** 资源名称 */
  resourceName?: string;
  /** 资源持有人 */
  resourceOwner?: string;
  /** 证书编号 */
  certificateNo?: string;
  /** 颁证日期 */
  certificateIssueTime?: string;
  /** 证书有效期截止日期 */
  certificateExpireTime?: string;
  /** 证书状态：VALID-有效、EXPIRED-已过期、CANCELED-已注销 */
  certificateStatus?: string;
  /** 证书PDF文件OSS ID（旧字段，兼容） */
  certificateOssId?: string;
  /** 证书文件列表 */
  certificateOssIdList?: ResourcePublicityCertificateOssVO[];
  /** 公示作废处理说明 */
  invalidOpinion?: string;
  /** 公示作废时间 */
  invalidTime?: string;
  /** 公示作废操作人ID */
  invalidOperatorId?: string;
  /** 公示作废操作人名称 */
  invalidOperatorName?: string;
  /** 资源审批及公示处理进度 */
  progress?: WorkflowProgressResult;
  /** 公示异议记录 */
  objectionList?: ResourcePublicityObjectionVO[];
}

/** 查询数据资源公示分页列表参数（对齐 /resource-publicity/page） */
export interface ResourcePublicityQuery {
  createDept?: string;
  createBy?: string;
  createTime?: string;
  updateBy?: string;
  updateTime?: string;
  objectionId?: string;
  publicityId?: string;
  publicityNo?: string;
  publicityType?: string;
  resourceId?: string;
  acctCertId?: string;
  publicityStartAt?: string;
  publicityEndAt?: string;
  pauseStartedAt?: string;
  totalPausedSeconds?: number;
  publicityDays?: number;
  publishAt?: string;
  /** 公示状态：0-公示中, 1-异议处理中, 2-已作废, 3-已颁证 */
  status?: string;
  /** 公示状态集合 */
  statusList?: string[];
  unhandledCount?: number;
  objectionCount?: number;
  allowEarlyEnd?: number;
  resourceNo?: string;
  resourceName?: string;
  resourceOwner?: string;
  /** 是否需要公示 0-不需要 1-需要 */
  isPublish?: number;
  /** 审批流ID */
  recordId?: string;
  pageSize?: number;
  pageNum?: number;
  orderByColumn?: string;
  isAsc?: string;
}

/** TableDataInfoDataResourcePublicityVo */
export interface ResourcePublicityListResult {
  total: number;
  rows: ResourcePublicityVO[];
  code?: number;
  msg?: string;
}

/** 查询数据资源公示异议分页列表参数（对齐 /resource-publicity/objection/page） */
export interface ResourcePublicityObjectionQuery {
  createDept?: string;
  createBy?: string;
  createTime?: string;
  updateBy?: string;
  updateTime?: string;
  objectionId?: string;
  publicityId?: string;
  objectorUserId?: string;
  objectorName?: string;
  contactPhone?: string;
  objectionContent?: string;
  handleOpinion?: string;
  handleStatus?: string;
  handleTime?: string;
  pageSize?: number;
  pageNum?: number;
  orderByColumn?: string;
  isAsc?: string;
}

/** TableDataInfoDataResourcePublicityObjectionVo */
export interface ResourcePublicityObjectionListResult {
  total: number;
  rows: ResourcePublicityObjectionVO[];
  code?: number;
  msg?: string;
}

/** 批量处理异议 DataResourcePublicityHandleBo */
export interface ResourcePublicityHandleBo {
  /** 异议ID列表 */
  objectionIds: string[];
  /** 处理结果状态：字典 data_resource_publicity_objection_status（1-审定为有效，2-审定为无效） */
  handleStatus: string;
  /** 处理说明 */
  handleOpinion: string;
}

/** 新增数据资源公示异议 DataResourcePublicityObjectionBoAddGroup */
export interface ResourcePublicityObjectionSaveBo {
  publicityId: string;
  objectionContent: string;
  objectorUserId?: string;
  objectorName?: string;
  contactPhone?: string;
  handleOpinion?: string;
  handleStatus?: string;
  handleTime?: string;
  objectionId?: string;
}

/**
 * 异议状态展示文案：使用字典 data_resource_publicity_objection_status 的 dictLabel
 * 0 待处理 / 1 已审定（有效）/ 2 已审定（无效）/ 3 已撤回
 */
export const formatObjectionStatusText = (dictOptions: any, handleStatus?: string | null): string => {
  if (handleStatus == null || handleStatus === '') {
    return '-';
  }
  return selectDictLabel(dictOptions, String(handleStatus)) || String(handleStatus);
};

/** 是否可处理：字典值 0-待处理 */
export const canProcessObjection = (handleStatus?: string | null): boolean => {
  return String(handleStatus ?? '') === '0';
};

