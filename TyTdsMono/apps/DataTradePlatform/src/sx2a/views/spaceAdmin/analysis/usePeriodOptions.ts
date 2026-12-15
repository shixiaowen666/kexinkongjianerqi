/**
 * 标题：      views/spaceAdmin/analysis/usePeriodOptions.ts
 * 功能：      经营分析三页共用的周期选项：从字典 ts_stat_period 取标签（value 与后端 PeriodRange / StatPeriodEnum 一致），按页面白名单过滤并保持统一顺序
 * 说明：      字典未加载时回退内置标签，保证首屏可渲染；页面只需传入允许的 period 子集。
 * 当前版本：   2.0
 * 创建信息：   AI研发（W6） 2026-12-12
 */
import { PERIOD_ORDER, type StatPeriod } from '@sx2a/api/trustspace/stat/types';
import { useDict as sx2aUseDict } from '@sx2a/utils/dict';

const FALLBACK: Record<StatPeriod, string> = {
  TODAY: '今日', '7D': '近 7 天', '30D': '近 30 天', '90D': '近 90 天',
  THIS_WEEK: '本周', THIS_MONTH: '本月', THIS_QUARTER: '本季', YEAR: '本年', CUSTOM: '自定义'
};

export const usePeriodOptions = (allowed: StatPeriod[]) => {
  const { proxy } = getCurrentInstance() as ComponentInternalInstance;
  const { ts_stat_period } = toRefs<any>(sx2aUseDict('ts_stat_period'));
  return computed<{ value: StatPeriod; label: string }[]>(() => {
    const dict: { value: string; label: string }[] = ts_stat_period?.value || [];
    return PERIOD_ORDER.filter((p) => allowed.includes(p)).map((p) => ({ value: p, label: dict.find((d) => d.value === p)?.label || FALLBACK[p] }));
  });
};
