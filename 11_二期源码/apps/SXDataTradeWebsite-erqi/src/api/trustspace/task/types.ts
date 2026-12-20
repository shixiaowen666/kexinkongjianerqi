/**
 * 标题：      api/trustspace/task/types.ts
 * 功能：      任务协同（P20 / 伙伴侧我的任务）类型定义
 * 说明：      与后端 task/domain/vo、bo 字段一致；状态字典 ts_task_status / ts_task_type / ts_priority / ts_deliverable_status。
 * 当前版本：   2.0
 * 创建信息：   AI研发(W3) 2026-12-12
 */
import type { AttachmentVo, PageQuery } from '../types';

export type TaskStatus = 'PENDING_ACCEPT' | 'IN_PROGRESS' | 'PENDING_ACCEPTANCE' | 'DONE' | 'REJECTED' | 'OVERDUE';
export type ReceiverStatus = 'PENDING_ACCEPT' | 'IN_PROGRESS' | 'SUBMITTED' | 'DONE' | 'REJECTED' | 'TRANSFERRED';
export type DeliverableStatus = 'SUBMITTED' | 'ACCEPTED' | 'REJECTED';
export type TaskAction = 'accept' | 'progress' | 'deliver' | 'transfer' | 'assign' | 'acceptance' | 'reject';

export interface TsTaskReceiverVo {
  id: number;
  taskId: number;
  receiverType: 'PARTNER' | 'STAFF';
  receiverId: number;
  receiverName?: string;
  partnerId?: number;
  partnerName?: string;
  status: ReceiverStatus;
  acceptTime?: string;
  submitTime?: string;
  finishTime?: string;
  transferredFrom?: number;
  /** Q-7 受理人自填进度 0–100 */
  progress?: number;
  progressTime?: string;
}

export interface TsTaskDeliverableVo {
  deliverableId: number;
  taskId: number;
  receiverId: number;
  receiverName?: string;
  ossId: number;
  fileName: string;
  fileSize?: number;
  versionNo: number;
  status: DeliverableStatus;
  rejectReason?: string;
  uploadTime?: string;
  reviewTime?: string;
  url?: string;
}

export interface TsTaskLogVo {
  logId: number;
  taskId: number;
  action: string;
  content?: string;
  operatorId?: number;
  operatorName?: string;
  operateTime: string;
}

export interface TsTaskVo {
  taskId: number;
  taskNo: string;
  spaceId?: number;
  spaceName?: string;
  /** 空间编码（小写即门户 slug） */
  spaceCode?: string;
  title: string;
  taskType: string;
  refType?: string;
  refId?: number;
  refName?: string;
  description?: string;
  priority: string;
  deadline?: string;
  assignerId?: number;
  assignerName?: string;
  taskStatus: TaskStatus;
  finishTime?: string;
  createTime?: string;
  updateTime?: string;
  receiverNames?: string;
  overdue?: boolean;
  /** Q-7：任务进度 0–100（活跃受理人均值） */
  progress?: number;
  daysLeft?: number;
  myReceiver?: TsTaskReceiverVo;
  actions?: TaskAction[];
  deliverableCount?: number;
  receivers?: TsTaskReceiverVo[];
  deliverables?: TsTaskDeliverableVo[];
  logs?: TsTaskLogVo[];
  /** 分派时上传的任务附件（含 url 供预览） */
  attachments?: AttachmentVo[];
}

export interface TsTaskQuery extends PageQuery {
  keyword?: string;
  spaceId?: number;
  taskTypes?: string[];
  taskStatusList?: string[];
  priorities?: string[];
  partnerId?: number;
  receiverId?: number;
  overdueOnly?: boolean;
  deadlineFrom?: string;
  deadlineTo?: string;
  mineOnly?: boolean;
}

export interface TsTaskReceiverBo {
  receiverType: 'PARTNER' | 'STAFF';
  partnerId?: number;
  receiverId?: number;
}

export interface TsTaskBo {
  spaceId?: number;
  title: string;
  taskType: string;
  refType?: string;
  refId?: number;
  refName?: string;
  description?: string;
  priority: string;
  deadline?: string;
  receivers: TsTaskReceiverBo[];
  attachmentOssIds?: number[];
}

export interface TsTaskActionBo {
  taskId: number;
  receivers?: TsTaskReceiverBo[];
  fromReceiverId?: number;
  ossIds?: number[];
  deliverableIds?: number[];
  opinion?: string;
  score?: number;
  /** Q-7：进度填报 0–100 */
  progress?: number;
}

/** 逾期扫描结果 */
export interface TsTaskOverdueScanVo {
  scanned: number;
  marked: number;
  notified: number;
  skipped: number;
  notifiedTaskNos: string[];
}
