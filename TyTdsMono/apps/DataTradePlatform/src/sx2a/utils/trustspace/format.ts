/**
 * 标题：      utils/trustspace/format.ts
 * 功能：      二期展示格式化：金额（千分位 + 万元换算）/ 环比 / 时间 / 数量缩写
 * 当前版本：   2.1
 * 创建信息：   AI研发 2026-12-11
 * 修改记录：
 *   - 2026-12-14 v2.1 R8-B：新增 fmtUser（姓名（部门）部门为空不出括号，UA-67）、fmtMoney（千分位不换算万，UA-73）、fmtDateTimeShort（UA-58）
 */
import { parseTime } from '@sx2a/utils/ruoyi';

/** 金额：≥1 万显示「x.xx 万」，否则千分位两位小数 */
export const fmtAmount = (v?: number | string | null): string => {
  const n = Number(v ?? 0);
  if (!isFinite(n)) return '0.00';
  if (Math.abs(n) >= 10000) return `${(n / 10000).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} 万`;
  return n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

/** 价格：面议 / 具体金额 + 单位 */
export const fmtPrice = (priceType?: string, price?: number | null, unit?: string): string => {
  if (priceType === 'NEGOTIABLE' || price === null || price === undefined) return '面议';
  return `¥${Number(price).toLocaleString('zh-CN', { maximumFractionDigits: 2 })}${unit ? ' / ' + unit : ''}`;
};

export const ratioClass = (r?: number | null) => (r === null || r === undefined || r === 0 ? 'ratio-flat' : r > 0 ? 'ratio-up' : 'ratio-down');
export const ratioText = (r?: number | null) => (r === null || r === undefined ? '—' : `${r > 0 ? '↑' : r < 0 ? '↓' : ''}${Math.abs(r).toFixed(1)}%`);

export const fmtTime = (t?: string | Date | null, pattern = '{y}-{m}-{d} {h}:{i}'): string => (t ? (parseTime(t, pattern) as string) : '—');
export const fmtDate = (t?: string | Date | null): string => fmtTime(t, '{y}-{m}-{d}');

/** 1234 → 1.2k，12345 → 1.2w */
export const fmtCount = (n?: number | null): string => {
  const v = Number(n ?? 0);
  if (v >= 10000) return `${(v / 10000).toFixed(1)}w`;
  if (v >= 1000) return `${(v / 1000).toFixed(1)}k`;
  return String(v);
};

/** 截断文本 */
export const ellipsis = (s?: string | null, n = 80): string => (!s ? '' : s.length > n ? s.slice(0, n) + '…' : s);

/**
 * 人员显示：「姓名（部门）」；部门为空时只显示姓名（不再出现「李明（）」）。
 * 两个都空 → '—'
 */
export const fmtUser = (name?: string | null, dept?: string | null): string => {
  const n = (name ?? '').trim();
  const d = (dept ?? '').trim();
  if (!n && !d) return '—';
  if (!d) return n;
  if (!n) return d;
  return `${n}（${d}）`;
};

/** 金额：千分位 + 固定两位小数，不做万元换算（表单回显 / 合同金额用） */
export const fmtMoney = (v?: number | string | null, digits = 2): string => {
  if (v === null || v === undefined || v === '') return '—';
  const n = Number(v);
  if (!isFinite(n)) return String(v);
  return n.toLocaleString('zh-CN', { minimumFractionDigits: digits, maximumFractionDigits: digits });
};

/** 日期时间：秒为 00 时省略秒、时分为 00:00 时只显示日期（避免「2026-12-13 00:00:00」） */
export const fmtDateTimeShort = (t?: string | Date | null): string => {
  if (!t) return '—';
  const full = parseTime(t, '{y}-{m}-{d} {h}:{i}:{s}') as string;
  if (!full) return '—';
  if (full.endsWith(' 00:00:00')) return full.slice(0, 10);
  if (full.endsWith(':00')) return full.slice(0, 16);
  return full;
};
