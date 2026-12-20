/**
 * 标题：      api/trustspace/report/types.ts
 * 功能：      报告中心契约（与后端 report/domain/vo、bo 一致）
 * 说明：      任务状态 QUEUED / RUNNING / SUCCESS / FAILED（字典 ts_report_task_status）；模板 DAILY / WEEKLY / MONTHLY / QUARTERLY / TOPIC。
 * 当前版本：   2.0
 * 创建信息：   AI研发(W7) 2026-12-12
 */
import type { PageQuery } from '../types';

export type ReportTemplateCode = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'QUARTERLY' | 'TOPIC';
export type ReportTaskStatus = 'QUEUED' | 'RUNNING' | 'SUCCESS' | 'FAILED';
export type ReportSpaceScope = 'ALL' | 'SPACE';

export interface ReportSectionMeta {
  code: string;
  title: string;
  desc?: string;
}

export interface TsReportTemplateVo {
  templateCode: ReportTemplateCode;
  templateName: string;
  periodFormat: string;
  periodExample: string;
  sections: ReportSectionMeta[];
  defaultSections: string[];
}

export interface TsReportTaskVo {
  taskId: number | string;
  taskNo: string;
  templateCode: ReportTemplateCode;
  templateName?: string;
  periodValue: string;
  spaceScope: ReportSpaceScope;
  spaceId?: number | string | null;
  spaceName?: string;
  sections: string;
  sectionList?: string[];
  exportFormat: string;
  reportTitle: string;
  notifyUserIds?: string | null;
  taskStatus: ReportTaskStatus;
  progress: number;
  failReason?: string | null;
  retryCount: number;
  reportId?: number | string | null;
  startTime?: string | null;
  endTime?: string | null;
  createBy?: number | string;
  createByName?: string;
  createTime?: string;
  updateTime?: string;
  canRetry?: boolean;
  canCancel?: boolean;
  costSeconds?: number | null;
}

export interface TsReportTaskQuery extends PageQuery {
  keyword?: string;
  templateCodes?: string[];
  statusList?: string[];
  spaceScope?: string;
  spaceId?: number | string;
  createTimeFrom?: string;
  createTimeTo?: string;
  mineOnly?: boolean;
}

export interface TsReportTaskBo {
  templateCode: ReportTemplateCode | '';
  periodValue: string;
  spaceScope: ReportSpaceScope;
  spaceId?: number | string | null;
  sections: string[];
  exportFormat?: string;
  reportTitle?: string;
  notifyUserIds?: Array<number | string>;
}

export interface ReportStructureItem {
  code: string;
  title: string;
  sectionId?: number | string;
}

export interface TsReportVo {
  reportId: number | string;
  taskId: number | string;
  taskNo?: string;
  reportTitle: string;
  templateCode: ReportTemplateCode;
  templateName?: string;
  periodValue: string;
  spaceScope: ReportSpaceScope;
  spaceId?: number | string | null;
  spaceName?: string;
  exportFormat: string;
  ossId?: number | string | null;
  fileSize?: number | null;
  pageCount?: number | null;
  structure?: ReportStructureItem[];
  generateUserId?: number | string;
  generateUserName?: string;
  generateTime?: string;
  fileReady?: boolean;
}

export interface TsReportSectionVo {
  sectionId: number | string;
  reportId: number | string;
  sectionCode: string;
  title: string;
  sortNo: number;
  contentHtml?: string | null;
  /** 简化图表配置 JSON：{type:'line'|'bar',x[],series[{name,data[]}]} / {type:'pie',data[{name,value}]} */
  chartJson?: string | null;
  metricsJson?: string | null;
}

export interface TsReportDownloadVo {
  url: string;
  expireAt: string;
  fileName?: string;
  fileSize?: number | null;
}
