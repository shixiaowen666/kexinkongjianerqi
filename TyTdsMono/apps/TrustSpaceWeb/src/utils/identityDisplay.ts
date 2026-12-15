/**
 * 标题：      identityDisplay.ts
 * 功能：      身份管理列表展示映射
 * 说明：      集中维护用户信息管理和用户认证管理列表的固定编码转换
 * 当前版本：  1.0
 * 开发信息：  Created by 李杰 2026-09-10
 */

/**
 * 账号状态展示已改用字典 account_status（0 正常 / 1 禁用 / 2 注销），
 * 原本地选项/查询映射/文案映射已移除；如后端仍返回中文文案，可在页面侧做码值归一。
 */
export const SUBJECT_CATEGORY_OPTIONS = ['个人', '企业'] as const;
export const AGENT_OPTIONS = ['是', '否'] as const;
export const APPROVE_TYPE_OPTIONS = ['注册', '更新', '注销'] as const;

export const ACCOUNT_STATUS_QUERY_MAP: Record<string, string> = {
  正常: '0',
  禁用: '1',
  注销: '2'
};

export const SUBJECT_CATEGORY_QUERY_MAP: Record<string, string> = {
  个人: '0',
  企业: '1'
};

export const AGENT_QUERY_MAP: Record<string, string> = {
  是: '1',
  否: '0'
};

export const APPROVE_TYPE_QUERY_MAP: Record<string, string> = {
  注册: '0',
  更新: '1',
  注销: '2'
};

const SUBJECT_CATEGORY_LABEL_MAP: Record<string, string> = {
  '0': '个人',
  '1': '企业',
  个人: '个人',
  企业: '企业'
};

const AGENT_LABEL_MAP: Record<string, string> = {
  '0': '否',
  '1': '是',
  是: '是',
  否: '否'
};

const APPROVE_TYPE_LABEL_MAP: Record<string, string> = {
  '0': '注册',
  '1': '更新',
  '2': '注销',
  注册: '注册',
  更新: '更新',
  注销: '注销'
};

const getMappedLabel = (value: unknown, map: Record<string, string>) => {
  const key = String(value ?? '');
  if (!key) return '无';
  return map[key] || '无';
};

export const getSubjectCategoryLabel = (value: unknown) => getMappedLabel(value, SUBJECT_CATEGORY_LABEL_MAP);

export const getAgentLabel = (value: unknown) => getMappedLabel(value, AGENT_LABEL_MAP);

export const getApproveTypeLabel = (value: unknown) => getMappedLabel(value, APPROVE_TYPE_LABEL_MAP);
