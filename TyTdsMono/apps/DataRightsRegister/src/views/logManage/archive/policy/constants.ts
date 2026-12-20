/**
 * 标题：      logManage/archive/policy/constants.ts
 * 功能：      清理策略页面常量
 * 说明：      Tab、筛选项与弹窗标题；logType/executeType/weekDay 走数据字典
 * 当前版本：  1.4
 * 创建信息：  Created by 杨一良 on 2026-08-03
 * 修改记录：
 * 修改人：    杨一良
 *   -  2026-08-05：补充页面说明文案
 *   -  2026-08-13：联调对齐 logType/executeType/status 等接口枚举
 *   -  2026-08-13：适用范围/执行类型/周几改用数据字典
 *   -  2026-08-15：补充 sys_common_status；移除本地执行结果文案
 *   -  2026-09-23：状态开关值统一成字符串，避免进页误改
 
 * 修改人：        沈鑫
 *   -  2026-12-08：从基础支撑平台复制日志管理模块至数据交易平台；接口网关前缀适配为 /data-trade，并按目标平台规范格式化及补充 lint 兼容注释（功能逻辑保持一致）；从数据交易平台复刻至产权登记系统（接口前缀沿用 /data-trade）
*/

import type { CleanupPolicyVo } from '@/api/logManage/archive/policy/types';

/** 适用范围字典：clean_log_type */
export const CLEAN_LOG_TYPE_DICT = 'clean_log_type';

/** 执行类型字典：log_clean_execute_type */
export const LOG_CLEAN_EXECUTE_TYPE_DICT = 'log_clean_execute_type';

/** 周几字典：week_day */
export const WEEK_DAY_DICT = 'week_day';

/** 通用成功失败字典：sys_common_status（0 成功 / 1 失败） */
export const SYS_COMMON_STATUS_DICT = 'sys_common_status';

/** 字典选项 */
export type DictOptionItem = { label: string; value: string | number };

/** 页面 Tab */
export const POLICY_PAGE_TABS = [
  { label: '清理策略', value: 'policy' },
  { label: '清理执行记录', value: 'record' }
] as const;

/** 各 Tab 下方说明小字 */
export const POLICY_PAGE_DESC_MAP = {
  record: ' 配置日志自动清理策略，支持按保留期限、存储限额等条件自动删除过期日志，节约存储成本',
  policy: '配置日志自动清理策略，支持按保留期限、存储限额等条件自动删除过期日志，节约存储成本'
} as const;

/** 清理条件类型：0 保留期限 / 1 存储限额（无独立字典） */
export const CONDITION_TYPE_OPTIONS = [
  { label: '按保留期限', value: '0' },
  { label: '按存储限额', value: '1' }
] as const;

/** 弹窗标题 */
export const POLICY_DIALOG_TITLES = {
  create: '新建策略',
  edit: '编辑策略',
  detail: '策略详情'
} as const;

/** 周几下拉：字典 value 转为 number，对齐表单 weekDay */
export const buildWeekDayOptions = (dict: DictOptionItem[] = []) => dict.map((item) => ({ label: item.label, value: Number(item.value) }));

/**
 * 适用范围展示
 * @param logType 日志类型编码
 * @param dict 字典 clean_log_type
 */
export const getLogTypeLabel = (logType?: string, dict: DictOptionItem[] = []) => {
  if (logType == null || logType === '') return '无';
  const raw = String(logType);
  const hit = dict.find((item) => String(item.value) === raw || String(item.label) === raw);
  return hit?.label || raw;
};

export const getConditionTypeLabel = (type?: string) => {
  const hit = CONDITION_TYPE_OPTIONS.find((item) => item.value === String(type));
  return hit?.label || '无';
};

/**
 * 执行方式展示
 * @param type 执行类型编码
 * @param dict 字典 log_clean_execute_type
 */
export const getExecuteTypeLabel = (type?: string, dict: DictOptionItem[] = []) => {
  if (type == null || type === '') return '无';
  const raw = String(type);
  const hit = dict.find((item) => String(item.value).toUpperCase() === raw.toUpperCase() || String(item.label) === raw);
  return hit?.label || raw;
};

/**
 * 周几展示
 * @param weekDay 周几
 * @param dict 字典 week_day
 */
export const getWeekDayLabel = (weekDay?: number | string, dict: DictOptionItem[] = []) => {
  if (weekDay == null || weekDay === '') return '';
  const raw = String(weekDay);
  const hit = dict.find((item) => String(item.value) === raw || Number(item.value) === Number(weekDay));
  return hit?.label || raw;
};

/** 保留期限/限额展示 */
export const getConfigValueText = (row: Pick<CleanupPolicyVo, 'cleanConditionType' | 'configValue'>) => {
  if (row.configValue == null) return '无';
  return String(row.cleanConditionType) === '1' ? `${row.configValue}%` : `${row.configValue}天`;
};

/** 状态展示统一走字典 policy_status（0 已启用 / 1 已停用），el-switch 绑定值不变 */

/** 开关绑定值：必须与 active-value="0" / inactive-value="1" 严格相等 */
export const normalizePolicyStatus = (status?: string | number | null): '0' | '1' => (String(status) === '1' ? '1' : '0');
