/**
 * 标题：      ProgressSteps/types.ts
 * 功能：      横向流程步骤条类型与字典 listClass 映射（el-steps 二次封装）
 * 说明：      用字典 dictValue 查项，节点样式仅由 listClass 决定
 * 当前版本：   2.3
 * 开发信息：   Created by 郭旭东 2026-07-25
 * 修改记录：
 *   - 2026-07-28：拆分为 dict / enum 两种样式展示方式
 *   - 2026-07-30：仅按字典 listClass 映射节点样式
 *   - 2026-07-30：删除 enum 模式，只保留字典方式
 *   - 2026-09-16：termination 强制灰底叉号（listClass=info + elStatus=error）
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
  /** 时间文案 */
  time?: string;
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
 * 流程码强制 listClass（覆盖字典误配）
 * termination=已终止 → 灰底
 */
const STATUS_LIST_CLASS_OVERRIDE: Record<string, DictListClass> = {
  termination: 'info'
};

/**
 * 流程码强制 el-step status
 * termination 仍用 error 以保留叉号图标，颜色由 listClass=info 控制为灰
 */
const STATUS_EL_STATUS_OVERRIDE: Record<string, ElStepStatus> = {
  termination: 'error'
};

/** 规范化 listClass */
export const normalizeListClass = (listClass?: string | null): DictListClass => {
  const value = String(listClass ?? 'default').toLowerCase() || 'default';
  if (value in LIST_CLASS_TO_STEP_STATUS) return value as DictListClass;
  return 'default';
};

/** 用 dictValue 查字典项，再按 listClass 映射步骤色 */
export const resolveByDictValue = (status?: string | null, dictOptions: DictDataOption[] = []): ElStepStatus => {
  const code = String(status ?? '').toLowerCase();
  if (code && STATUS_EL_STATUS_OVERRIDE[code]) {
    return STATUS_EL_STATUS_OVERRIDE[code];
  }
  const listClass = resolveListClassByDictValue(status, dictOptions);
  return LIST_CLASS_TO_STEP_STATUS[listClass] ?? 'wait';
};

/** 用 dictValue 查字典项，返回 listClass（用于节点样式 class） */
export const resolveListClassByDictValue = (status?: string | null, dictOptions: DictDataOption[] = []): DictListClass => {
  const code = String(status ?? '');
  if (!code) return 'default';

  const override = STATUS_LIST_CLASS_OVERRIDE[code.toLowerCase()];
  if (override) return override;

  const hit = dictOptions.find((item) => String(item?.value) === code);
  if (!hit) return 'default';

  return normalizeListClass(hit.elTagType);
};
