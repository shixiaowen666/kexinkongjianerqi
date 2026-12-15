/**
 * 标题：      types.ts
 * 功能：      生态管理-需求库类型定义
 * 说明：      列表查询、列表行及录入相关字段
 * 当前版本：   1.0
 * 创建信息：   Created by yaolei on 2026-12-07
 */

/** 需求库状态（字典 EcoDemandStatus） */
export type RequirementPoolStatus = string;

/** 紧急程度 */
export type RequirementUrgencyLevel = string;

/** 列表查询参数 */
export interface RequirementPoolListQuery {
  /** 需求名称（模糊查询） */
  demandName?: string;
  /** 行业，字典 dt_industry_type 的 value */
  industryType?: string;
  /** 紧急程度 */
  urgency?: string;
  /** 状态，字典 EcoDemandStatus 的 value */
  status?: string;
  pageNum: number;
  pageSize: number;
}

/** 列表行（字段以后端实际返回为准，未确认字段均为可选项） */
export interface RequirementPoolListItem {
  id: string;
  /** 需求名称 */
  demandName?: string;
  /** 行业，字典 dt_industry_type 的 value */
  industryType?: string;
  /** 紧急程度 */
  urgency?: RequirementUrgencyLevel;
  /** 状态，字典 EcoDemandStatus 的 value */
  status?: RequirementPoolStatus;
  /** 以下字段为设计稿列，接口返回字段名待后端确认 */
  requirementNo?: string;
  proposerName?: string;
  requirementType?: string;
  entryTime?: string;
  responsibleDept?: string;
  createTime?: string;
  remark?: string;
}

/** 分页列表响应 */
export interface RequirementPoolPageResult {
  rows: RequirementPoolListItem[];
  total: number;
}
