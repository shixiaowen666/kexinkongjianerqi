/**
 * 标题：      logManage/archive/manage/constants.ts
 * 功能：      归档管理页面常量
 * 说明：      状态枚举与弹窗标题；任务范围/归档目标走数据字典
 * 当前版本：  1.6
 * 创建信息：  Created by 杨一良 on 2026-08-03
 * 修改记录：
 * 修改人：    杨一良
 *   - 2026-08-13：概览卡片配置改由页面接入图标，移除 ARCHIVE_SUMMARY_CARDS
 *   - 2026-08-14：状态对齐 LogArchiveStatusEnum
 *   - 2026-08-14：任务范围 clean_log_type、归档目标 archive_target 改用字典
 *   - 2026-08-15：补充重新归档弹窗标题
 *   - 2026-08-20：补充可下载状态判断
 *   - 2026-08-21：归档目标字典 value：oss / disk
 *   - 2026-09-09：状态 tone 对齐全局状态颜色规范（含 inactive）
 *   - 2026-11-13：任务状态展示改用字典 archive_task_status，移除本地状态选项/文案/色阶，保留码值归一与逻辑判断
 
 * 修改人：        沈鑫
 *   -  2026-12-08：从基础支撑平台复制日志管理模块至数据交易平台；接口网关前缀适配为 /data-trade，并按目标平台规范格式化及补充 lint 兼容注释（功能逻辑保持一致）；从数据交易平台复刻至产权登记系统（接口前缀沿用 /data-trade）
*/

/** 任务范围字典（归档范围 archiveScope，与清理策略适用范围同源） */
export const CLEAN_LOG_TYPE_DICT = 'clean_log_type';

/** 归档目标字典：archive_target */
export const ARCHIVE_TARGET_DICT = 'archive_target';

/** 归档目标字典 value（对象存储 / 本地存储） */
export const ARCHIVE_TARGET_VALUE = {
  oss: 'oss',
  disk: 'disk'
} as const;

/** 字典选项 */
export type DictOptionItem = { label: string; value: string | number };

/** 压缩方式（无独立字典） */
export const COMPRESS_TYPE_OPTIONS = [
  { label: 'gzip', value: 'gzip' },
  { label: 'zip', value: 'zip' },
  { label: '不压缩', value: 'none' }
] as const;

/** 归档任务状态字典（archive_task_status：0 待归档/1 进行中/2 已归档/3 已恢复/4 已过期/5 归档失败/6 已取消） */
export const ARCHIVE_STATUS_DICT = 'archive_task_status';

/** 中文状态别名（部分接口描述直接返回中文），仅用于码值归一与逻辑判断 */
const ARCHIVE_STATUS_ALIAS: Record<string, string> = {
  待归档: '0',
  进行中: '1',
  运行中: '1',
  已完成: '2',
  已归档: '2',
  已恢复: '3',
  已过期: '4',
  归档失败: '5',
  失败: '5',
  已取消: '6'
};

/** 恢复模式（接口仅支持按 archiveId 恢复，模式仅前端确认展示） */
export const RESTORE_MODE_OPTIONS = [
  { label: '整批恢复', value: 'full', desc: '恢复该归档任务的全部日志' },
  { label: '按需恢复', value: 'demand', desc: '仅恢复指定时间范围或关键词的日志' }
] as const;

/** 弹窗标题 */
export const ARCHIVE_DIALOG_TITLES = {
  create: '新增归档任务',
  retry: '重新归档',
  detail: '归档任务详情',
  restore: '恢复'
} as const;

/** 状态码归一：部分接口描述直接返回中文，统一转成字典码值（archive_task_status） */
export const normalizeArchiveStatus = (value?: string | number | null) => {
  if (value == null || value === '') return '';
  const text = String(value).trim();
  if (ARCHIVE_STATUS_ALIAS[text]) return ARCHIVE_STATUS_ALIAS[text];
  return text;
};

/**
 * 任务范围 / 归档范围文案
 * @param value archiveScope
 * @param dict 字典 clean_log_type
 */
export const getArchiveScopeText = (value?: string | null, dict: DictOptionItem[] = []) => {
  if (value == null || value === '') return '无';
  const raw = String(value);
  const hit = dict.find((item) => String(item.value) === raw || String(item.label) === raw);
  return hit?.label || raw;
};

/**
 * 归档目标文案
 * @param value archiveTarget
 * @param dict 字典 archive_target
 */
export const getArchiveTargetText = (value?: string | null, dict: DictOptionItem[] = []) => {
  if (value == null || value === '') return '无';
  const raw = String(value);
  const hit = dict.find((item) => String(item.value) === raw || String(item.label) === raw);
  return hit?.label || raw;
};

/**
 * 是否对象存储目标
 * 优先按 archive_target 字典 value（oss）；value 未知时用 label「对象存储」兜底
 */
export const isOssArchiveTarget = (value?: string | null, dict: DictOptionItem[] = []) => {
  if (value == null || value === '') return false;
  const raw = String(value).trim();
  if (raw.toLowerCase() === ARCHIVE_TARGET_VALUE.oss) return true;

  const hit = dict.find((item) => String(item.value) === raw || String(item.label) === raw);
  if (!hit) return false;
  if (String(hit.value).toLowerCase() === ARCHIVE_TARGET_VALUE.oss) return true;
  return String(hit.label).includes('对象存储');
};

/** 压缩方式文案 */
export const getCompressTypeText = (value?: string | null) => {
  if (value == null || value === '') return '无';
  const hit = COMPRESS_TYPE_OPTIONS.find((item) => item.value === value);
  return hit?.label || value;
};

/** 是否进行中（不可恢复） */
export const isArchiveRunning = (value?: string | number | null) => normalizeArchiveStatus(value) === '1';

/** 是否归档失败（可重新归档） */
export const isArchiveFailed = (value?: string | number | null) => normalizeArchiveStatus(value) === '5';

/** 是否可下载归档文件（已归档 / 已恢复） */
export const isArchiveDownloadable = (value?: string | number | null) => {
  const code = normalizeArchiveStatus(value);
  return code === '2' || code === '3';
};

/** 容量展示 */
export const formatArchiveSize = (value?: number | string | null, unit = 'GB') => {
  if (value == null || value === '') return '无';
  const num = Number(value);
  if (Number.isNaN(num)) return String(value);
  return `${num}${unit}`;
};
