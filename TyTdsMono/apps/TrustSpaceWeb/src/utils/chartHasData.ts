/**
 * 标题：      chartHasData.ts
 * 功能：      数据分析图表是否有可绘制数据的判定
 * 说明：      列表为空，或返回值全部为 0 时视为无数据（展示 ChartEmpty）
 * 开发信息：  Created by 郭旭东 on 2026-09-11
 */

/** 折线 / 分组柱等轴类图：需有分类，且至少存在一个大于 0 的点 */
export const hasAxisChartData = (data?: {
  categories?: string[];
  series?: Array<{ data?: Array<number | string> }>;
}): boolean => {
  const categories = data?.categories || [];
  if (!categories.length) {
    return false;
  }
  const series = data?.series || [];
  return series.some((item) => (item.data || []).some((value) => Number(value) > 0));
};

/** 名称-数值类图（饼/环/横向条）：至少一项 value > 0 */
export const hasNameValueChartData = (list?: Array<{ value?: number | string }>): boolean => {
  return (list || []).some((item) => Number(item.value) > 0);
};
