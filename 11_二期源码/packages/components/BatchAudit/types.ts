/*
 * 标题：      BatchAudit/types.ts
 * 功能：      批量审核（审批）通用组件类型定义
 * 说明：      各审核模块字段名不统一（审核单号 / 状态字段 / 业务字段），统一以宽松行对象 + 列配置承载
 * 当前版本：   1.1
 * 创建人：     沈鑫
 * 创建信息：   Created on 2026-10-23
 * 修改记录：
 * 修改人：     沈鑫
 *   -  2026-10-27：迁入 @trustspace/components 公共包供多端复用；补充文件头修改记录
 */

/** 批量审核行数据 */
export type BatchAuditRow = Record<string, any>;

/** 批量审核弹窗预览列配置 */
export interface BatchAuditColumn {
  /** 列标题 */
  label: string;
  /** 取值字段，formatter 存在时以 formatter 为准 */
  prop?: string;
  width?: number | string;
  minWidth?: number | string;
  align?: 'left' | 'center' | 'right';
  /** 是否超出省略，默认 true */
  showOverflowTooltip?: boolean;
  /** 单元格文案格式化，返回空值时统一展示「无」 */
  formatter?: (row: BatchAuditRow) => string;
}

/** 批量审核提交载荷 */
export interface BatchAuditSubmitPayload {
  /** 本次提交的记录（已移除弹窗内被删掉的行） */
  rows: BatchAuditRow[];
  /** 审批结果：agreeValue / rejectValue */
  result: string;
  /** 审批意见 */
  opinion: string;
  /** 是否公示（仅开启 showPublicity 且审核通过时返回） */
  isPublicity?: boolean;
  /** 公示天数（仅开启 showPublicity 且审核通过时返回） */
  publicityDays?: number;
}

/** 批量提交函数：由各页面注入，负责把通用 payload 映射为后端 Bo */
export type BatchAuditSubmitFn = (payload: BatchAuditSubmitPayload) => Promise<unknown>;

/** useBatchAudit 配置项 */
export interface UseBatchAuditOptions {
  /** 行唯一键，默认 id */
  rowKey?: string;
  /** 行是否可选：默认取 row.canAudit === true，即仅「审核中」的数据可选 */
  selectable?: (row: BatchAuditRow) => boolean;
  /** 批量提交函数：未提供时仅走前端流程（提示接口待接入） */
  submitFn?: BatchAuditSubmitFn;
  /** 提交成功后的回调，一般用于刷新列表 */
  onSuccess?: () => void;
  /** 未选中数据时的提示文案 */
  emptyMessage?: string;
}
