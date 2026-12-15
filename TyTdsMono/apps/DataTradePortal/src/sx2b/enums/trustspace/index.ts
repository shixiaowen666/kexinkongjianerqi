/**
 * 标题：      enums/trustspace/index.ts
 * 功能：      二期前端枚举（与后端 org.dromara.trustspace.common.enums 及 05_dict.sql 一一对应）
 * 说明：      状态值一律使用此处常量，禁止在页面内自造字符串；展示文案优先走字典（useDict），此处 label 为兜底。
 * 当前版本：   2.0
 * 创建信息：   AI研发 2026-12-11
 */

export interface IndustryMeta {
  code: string;
  name: string;
  short: string;
  color: string;
  /** 门户路径段（小写） */
  slug: string;
}

/** 7 个固定行业（与 IndustryEnum 一致） */
export const INDUSTRIES: IndustryMeta[] = [
  { code: 'FIN', name: '金融', short: '金融', color: '#2F54EB', slug: 'fin' },
  { code: 'CUL', name: '文旅', short: '文旅', color: '#13C2C2', slug: 'cul' },
  { code: 'MED', name: '医疗健康', short: '医疗', color: '#52C41A', slug: 'med' },
  { code: 'IND', name: '工业能源', short: '工业', color: '#FA8C16', slug: 'ind' },
  { code: 'GEO', name: '地理时空', short: '地理', color: '#722ED1', slug: 'geo' },
  { code: 'MET', name: '气象', short: '气象', color: '#1890FF', slug: 'met' },
  { code: 'LOG', name: '物流运输', short: '物流', color: '#EB2F96', slug: 'log' }
];
export const industryOf = (code?: string) => INDUSTRIES.find((i) => i.code === code);
export const industryBySlug = (slug?: string) => INDUSTRIES.find((i) => i.slug === (slug || '').toLowerCase());

export const SpaceStatus = { DRAFT: 'DRAFT', PENDING: 'PENDING', EFFECTIVE: 'EFFECTIVE', DISABLED: 'DISABLED' } as const;
export type SpaceStatus = (typeof SpaceStatus)[keyof typeof SpaceStatus];

export const SpaceApplyStatus = { DRAFT: 'DRAFT', PENDING: 'PENDING', APPROVED: 'APPROVED', REJECTED: 'REJECTED', WITHDRAWN: 'WITHDRAWN' } as const;
export type SpaceApplyStatus = (typeof SpaceApplyStatus)[keyof typeof SpaceApplyStatus];

export const ApproveStatus = { UNSUBMITTED: 'UNSUBMITTED', PENDING: 'PENDING', APPROVED: 'APPROVED', REJECTED: 'REJECTED' } as const;

export const TodoStatus = { PENDING: 'PENDING', DONE: 'DONE', CANCELED: 'CANCELED' } as const;

export const StatPeriod = { DAY: 'DAY', WEEK: 'WEEK', MONTH: 'MONTH', QUARTER: 'QUARTER', YEAR: 'YEAR' } as const;

/** 状态 → status-pill 语义色（@trustspace/styles/status-pill.scss） */
export type PillTone = 'normal' | 'abnormal' | 'processing' | 'canceled' | 'pending';
export const STATUS_PILL: Record<string, PillTone> = {
  // 空间
  DRAFT: 'canceled',
  PENDING: 'pending',
  EFFECTIVE: 'processing',
  DISABLED: 'abnormal',
  // 申请 / 审批
  UNSUBMITTED: 'canceled',
  APPROVED: 'processing',
  REJECTED: 'abnormal',
  WITHDRAWN: 'canceled',
  // 上架
  ON: 'processing',
  OFF: 'canceled',
  AUDITING: 'pending',
  EXPIRED: 'abnormal',
  // 任务
  PENDING_ACCEPT: 'pending',
  IN_PROGRESS: 'normal',
  PENDING_ACCEPTANCE: 'pending',
  DONE: 'processing',
  OVERDUE: 'abnormal',
  // 需求 / 线索 / 商机 / 项目
  UNCLAIMED: 'pending',
  FOLLOWING: 'normal',
  CLOSED: 'canceled',
  CONVERTED: 'processing',
  INVALID: 'abnormal',
  WON: 'processing',
  LOST: 'abnormal',
  DELAYED: 'abnormal',
  DELIVERED: 'processing',
  TERMINATED: 'canceled',
  // 伙伴
  ACTIVE: 'processing',
  PAUSED: 'pending',
  VALID: 'processing',
  EXPIRING: 'pending',
  // 报表
  QUEUED: 'canceled',
  RUNNING: 'normal',
  SUCCESS: 'processing',
  FAILED: 'abnormal'
};
export const pillClass = (status?: string) => ['status-pill', `status-pill--${STATUS_PILL[status || ''] || 'canceled'}`];

/** 待办类型 → 中文标签（ts_todo.todo_type；工作台 / TodoList 共用，阶段 C 架构师上收） */
export const TODO_TYPE_LABEL: Record<string, string> = {
  SPACE_APPLY: '空间创建', SHELF_APPLY: '上下架审批', DEMAND_SHELF: '需求上架', PARTNER_APPLY: '入驻审核',
  TASK_ACCEPT: '任务受理', TASK_ACCEPTANCE: '任务验收', TASK: '任务协同', CLUE_FOLLOW: '线索跟进', DEMAND_CLAIM: '需求认领',
  PROJECT_RISK: '项目风险', MESSAGE: '消息', REPORT: '报告'
};
export const todoTypeLabel = (t?: string) => TODO_TYPE_LABEL[t || ''] || t || '待办';
