/**
 * 标题：      api/trustspace/knowledge/types.ts
 * 功能：      知识体系支撑（P07 / P08 / P09）类型契约
 * 说明：      与后端 org.dromara.trustspace.knowledge.domain.{vo,bo} 字段一致。
 * 当前版本：   2.0
 * 创建信息：   AI研发（W4） 2026-12-12
 */
import type { AttachmentVo, AuditFields, PageQuery } from '../types';

export type KnowledgeColumn = 'INDUSTRY' | 'CASE' | 'WIKI' | 'GUIDE' | 'SUPPORT' | 'NEWS' | 'TRAINING' | 'POLICY' | 'MARKETING';
export type KnowledgePublishStatus = 'DRAFT' | 'PUBLISHED';

export interface TsKnowledgeTreeVo {
  columnCode: KnowledgeColumn;
  columnName: string;
  sortNo: number;
  publishedCount: number;
  draftCount: number;
  topCount: number;
}

export interface TsKnowledgeVo extends AuditFields {
  knowledgeId: number | string;
  columnCode: KnowledgeColumn;
  columnName?: string;
  title: string;
  summary?: string;
  /** 列表不返回；详情返回富文本 HTML */
  content?: string;
  source?: string;
  effectiveDate?: string;
  tags?: string;
  topFlag: '0' | '1';
  attachmentCount?: number;
  readCount?: number;
  publishStatus: KnowledgePublishStatus;
  canEdit?: boolean;
  attachments?: AttachmentVo[];
}

export interface TsKnowledgeQuery extends PageQuery {
  keyword?: string;
  columnCode?: KnowledgeColumn | '';
  publishStatusList?: string[] | string;
  topFlag?: '0' | '1' | '';
  mineOnly?: boolean;
}

export interface TsKnowledgeBo {
  knowledgeId?: number | string;
  columnCode: KnowledgeColumn | '';
  title: string;
  summary?: string;
  content: string;
  source?: string;
  effectiveDate?: string;
  tags?: string;
  saveAsDraft?: boolean;
  attachmentOssIds?: (number | string)[];
}
