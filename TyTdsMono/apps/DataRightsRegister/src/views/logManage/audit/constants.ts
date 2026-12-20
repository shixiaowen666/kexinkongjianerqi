/**
 * 标题：      logManage/audit/constants.ts
 * 功能：      日志审计页面常量
 * 说明：      Tab、筛选项与弹窗标题；操作类型/结果走数据字典
 * 当前版本：  1.3
 * 创建信息：  Created by 杨一良 on 2026-08-03
 * 修改记录：
 * 修改人：        杨一良
 *   -  2026-08-14：操作类型/结果对齐业务类型与操作状态枚举
 *   -  2026-08-15：操作类型/结果改用 sys_oper_type、sys_common_status 字典
 *   -  2026-09-09：补充操作结果圆点样式 tone / 文案
 * 修改人：        沈鑫
 *   -  2026-11-13：操作结果展示改用 dict-tag，移除本地 tone/文案函数（保留 isOperateFailed 供逻辑判断）
 
 * 修改人：        沈鑫
 *   -  2026-12-08：从基础支撑平台复制日志管理模块至数据交易平台；接口网关前缀适配为 /data-trade，并按目标平台规范格式化及补充 lint 兼容注释（功能逻辑保持一致）；从数据交易平台复刻至产权登记系统（接口前缀沿用 /data-trade）
*/

/** 操作类型字典：sys_oper_type */
export const SYS_OPER_TYPE_DICT = 'sys_oper_type';

/** 通用成功失败字典：sys_common_status（0 成功 / 1 失败） */
export const SYS_COMMON_STATUS_DICT = 'sys_common_status';

/** 字典选项 */
export type DictOptionItem = { label: string; value: string | number };

/** 页面 Tab */
export const AUDIT_PAGE_TABS = [
  { label: '日志审计', value: 'audit' },
  { label: '操作追溯', value: 'trace' }
] as const;

/** 追溯维度 */
export const TRACE_DIMENSION_OPTIONS = [
  { label: '账号', value: 'account' },
  { label: 'IP', value: 'ip' }
] as const;

/** 弹窗标题 */
export const AUDIT_DIALOG_TITLES = {
  detail: '审计日志详情'
} as const;

/** 是否失败/异常（status：0 成功 / 1 失败） */
export const isOperateFailed = (value?: number | string | null) => Number(value) === 1;

/** 操作结果展示统一走字典 sys_common_status（dict-tag），原 tone/文案函数已移除 */
