/**
 * 标题：         formatter.ts
 * 功能：         TrustSpaceWeb 通用展示格式化工具
 * 说明：         空值/是否/字典/数据规模等纯展示工具；时间范围类格式化已废弃（统一改用公共组件 TimeRangeText）
 * 当前版本：     1.1
 * 修改记录：
 * 修改人：       沈鑫
 *   -  2026-11-09：删除无人引用的 formatCoverTime（覆盖时间范围展示统一改用公共组件 TimeRangeText）
 */
import { getDictLabel } from '@/utils/dict';

/** 单元格值为空时统一展示"无" */
export const emptyFormatter = (_row: any, _column: any, value: any) => {
  return value === null || value === undefined || value === '' ? '无' : value;
};

/** 空值统一展示"无" */
export const displayText = (value?: string | number | null) => {
  if (value == null || value === '') return '无';
  return String(value);
};

/** 是否类字段格式化：空值展示"无"，其余展示是/否 */
export const formatYesNo = (value?: string | number | null) => {
  if (value == null || value === '') return '无';
  return value == '0' || value === '否' ? '否' : '是';
};

/** 字典字段格式化：值或标签为空时统一展示"无" */
export const formatDictText = (value: string | number | null | undefined, options?: { value: string; label: string }[]) => {
  if (value == null || value === '') return '无';
  const label = getDictLabel(value, options);
  return label === '-' || label === '' ? '无' : label;
};

/** 关联数据集格式化：数组用顿号拼接，空值展示"无" */
export const formatRelatedData = (value?: string | string[]) => {
  if (Array.isArray(value)) {
    return value.length ? value.join('、') : '无';
  }
  return displayText(value);
};

/** 数据规模格式化：数值 + 字典单位 */
export const formatDataScale = (scale?: string | number | null, unit?: string | number | null, unitOptions?: { value: string; label: string }[]) => {
  const hasScale = scale != null && scale !== '';
  const hasUnit = unit != null;
  if (!hasScale && !hasUnit) return '无';
  let unitText = '';
  if (hasUnit) {
    const label = getDictLabel(unit, unitOptions);
    unitText = label && label !== '-' ? label : String(unit);
  }
  return `${hasScale ? String(scale) : ''}${unitText}`.trim() || '无';
};
