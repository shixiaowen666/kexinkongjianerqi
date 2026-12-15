/**
 * 标题：      handlerManagement/types.ts
 * 功能：      经办人管理 API 类型
 * 创建信息：   Created by 姚磊 on 2026-08-08
 */

/** 列表查询 */
export interface PersonCompanyAgentQuery {
  personName?: string;
  userName?: string;
  pageNum?: number;
  pageSize?: number;
}

/** 列表行 */
export interface PersonCompanyAgentVO {
  agentId?: number | string;
  personName?: string;
  /** 经办人标识 */
  identityId?: string;
  personPhone?: string;
  /** 菜单权限，逗号分隔，字典 dt_agent_menu_perms */
  menuPerms?: string;
  /** 数据权限，字典 dt_agent_menu_dataScope */
  dataScope?: string;
  updateTime?: string;
}

/** 分页结果 */
export interface PersonCompanyAgentListResult {
  total?: number;
  rows?: PersonCompanyAgentVO[];
}

/** 认证回填（按 identityId 查） */
export interface PersonAuthBriefVO {
  personIdentityId?: string;
  personName?: string;
  personPhone?: string;
}

/** 详情（编辑回显） */
export interface PersonCompanyAgentDetailVO {
  agentId?: number | string;
  personIdentityId?: string;
  /** 兼容：无 personIdentityId 时用此字段 */
  identityId?: string;
  personName?: string;
  personPhone?: string;
  menuPerms?: string;
  dataScope?: string;
}

/** 新增入参 */
export interface PersonCompanyAgentAddPayload {
  personIdentityId: string;
  personName?: string;
  personPhone?: string;
  /** 身份凭证 zip 的 ossId */
  personFileOssid: string;
  /** 菜单权限，英文逗号拼接 */
  menuPerms: string;
  dataScope: string;
}

/** 修改入参（仅菜单/数据权限） */
export interface PersonCompanyAgentUpdatePayload {
  agentId: number | string;
  menuPerms: string;
  dataScope: string;
}
