/**
 * 标题：      utils/trustspace/format.ts
 * 功能：      二期展示格式化：金额（千分位 + 万元换算）/ 环比 / 时间 / 数量缩写
 * 当前版本：   2.0
 * 创建信息：   AI研发 2026-12-11
 */
import { parseTime } from '@/utils/ruoyi';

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
