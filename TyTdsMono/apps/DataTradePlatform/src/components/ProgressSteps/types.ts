/**
 * 标题：      ProgressSteps/types.ts
 * 功能：      横向流程步骤条类型与字典 listClass 映射（el-steps 二次封装）
 * 说明：      用字典 dictValue 查项，节点样式仅由 listClass 决定；
 *             字典未命中时回退常见审批状态别名（done/back/processing 等）。
 * 当前版本：   2.3
 * 开发信息：   Created by 郭旭东 2026-07-25
 * 修改记录：
 *   - 2026-07-28：拆分为 dict / enum 两种样式展示方式
 *   - 2026-07-30：仅按字典 listClass 映射节点样式
 *   - 2026-07-30：删除 enum 模式，只保留字典方式
 *   - 2026-07-30：对齐审批进度能力（statusText/message、状态别名回退）
 */

/** 默认状态字典类型 */
export const DEFAULT_PROGRESS_DICT_TYPE = 'wf_task_status';

/** 字典回显样式 listClass（与系统字典「回显样式」选项一致） */
export type DictListClass = 'default' | 'primary' | 'success' | 'info' | 'warning' | 'danger';

/** el-step 状态 */
export type ElStepStatus = 'success' | 'process' | 'wait' | 'error';

/** 步骤项 */
export interface ProgressStepItem {
  /** 步骤标题 */
  label: string;
  /** 时间文案（完成时间等） */
  time?: string;
  /** 状态文案（接口 statusText） */
  statusText?: string;
  /** 驳回/异常说明（超长时 hover 展示完整内容） */
  message?: string;
  /** 步骤状态码，对应字典 dictValue；样式取该字典项的 listClass */
  status?: string;
  /** 可选唯一标识 */
  key?: string | number;
}

/**
 * 字典 listClass → el-step status
 * default / info → 灰（wait）
 * primary → 蓝（process）
 * success → 绿（success）
 * warning → 橙（process + 自定义色）
 * danger → 红（error）
 */
export const LIST_CLASS_TO_STEP_STATUS: Record<string, ElStepStatus> = {
  success: 'success',
  primary: 'process',
  warning: 'process',
  danger: 'error',
  info: 'wait',
  default: 'wait'
};

/**
 * 字典未命中时的状态别名回退（兼容审批流常见 status）
 * finished/active/pending/rejected 来自前端映射；done/back/processing 来自接口
 */
export const STATUS_ALIAS_TO_LIST_CLASS: Record<string, DictListClass> = {
  done: 'success',
  finished: 'success',
  success: 'success',
  pass: 'success',
  passed: 'success',
  back: 'danger',
  rejected: 'danger',
  reject: 'danger',
  refuse: 'danger',
  refused: 'danger',
  error: 'danger',
  processing: 'primary',
  waiting: 'primary',
  active: 'primary',
  pending: 'default',
  wait: 'default'
};

/** 规范化 listClass */
export const normalizeListClass = (listClass?: string | null): DictListClass => {
  const value = String(listClass ?? 'default').toLowerCase() || 'default';
  if (value in LIST_CLASS_TO_STEP_STATUS) return value as DictListClass;
  return 'default';
};

/** 用 dictValue 查字典项，再按 listClass 映射步骤色 */
export const resolveByDictValue = (status?: string | null, dictOptions: DictDataOption[] = []): ElStepStatus => {
  const listClass = resolveListClassByDictValue(status, dictOptions);
  return LIST_CLASS_TO_STEP_STATUS[listClass] ?? 'wait';
};

/** 用 dictValue 查字典项，返回 listClass（用于节点样式 class） */
export const resolveListClassByDictValue = (status?: string | null, dictOptions: DictDataOption[] = []): DictListClass => {
  const code = String(status ?? '').trim();
  if (!code) return 'default';

  const hit = dictOptions.find((item) => String(item?.value) === code);
  if (hit) {
    return normalizeListClass(hit.elTagType);
  }

  const alias = STATUS_ALIAS_TO_LIST_CLASS[code.toLowerCase()];
  return alias ?? 'default';
};
