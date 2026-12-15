/**
 * 标题：      analysis/cockpit/components/chartTheme.ts
 * 功能：      ECharts 主题取色：全部从 CSS 变量读取（--el-color-primary 及 light-3/5/7 派生、success/warning/danger、边框 / 文字色），页面内不写死色值
 * 说明：      供 P21 / P22 / P23 / P13 图表 option 复用；StatChart.vue 在 setOption 前注入 palette 与 textStyle（字号 12）。
 * 当前版本：   3.0
 * 创建信息：   AI研发（W6） 2026-12-13（阶段 2 UI 改版）
 */
export const cssVar = (name: string, fallback = ''): string => {
  if (typeof window === 'undefined') return fallback;
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
};

/** 主色 + 派生 + 语义色，顺序即系列默认配色 */
export const chartPalette = (): string[] => [
  cssVar('--el-color-primary'),
  cssVar('--el-color-success'),
  cssVar('--el-color-warning'),
  cssVar('--el-color-danger'),
  cssVar('--el-color-primary-light-3'),
  cssVar('--el-color-primary-light-5'),
  cssVar('--el-color-success-light-3'),
  cssVar('--el-color-warning-light-3'),
  cssVar('--el-color-danger-light-3'),
  cssVar('--el-color-info')
];

export const chartColors = () => ({
  primary: cssVar('--el-color-primary'),
  primaryL3: cssVar('--el-color-primary-light-3'),
  primaryL5: cssVar('--el-color-primary-light-5'),
  primaryL7: cssVar('--el-color-primary-light-7'),
  primaryL9: cssVar('--el-color-primary-light-9'),
  success: cssVar('--el-color-success'),
  warning: cssVar('--el-color-warning'),
  danger: cssVar('--el-color-danger'),
  info: cssVar('--el-color-info'),
  border: cssVar('--el-border-color-lighter'),
  borderBase: cssVar('--el-border-color'),
  text: cssVar('--el-text-color-primary'),
  textRegular: cssVar('--el-text-color-regular'),
  textSecondary: cssVar('--el-text-color-secondary'),
  placeholder: cssVar('--el-text-color-placeholder')
});

/** 类目 / 数值轴通用样式（网格线 border-lighter、文字 12 号次要色） */
export const axisStyle = () => {
  const c = chartColors();
  return {
    axisLine: { lineStyle: { color: c.border } },
    axisTick: { show: false },
    axisLabel: { color: c.textSecondary, fontSize: 12 },
    splitLine: { lineStyle: { color: c.border } }
  };
};

/** 根级默认：palette + 12 号字 + tooltip 文本色 */
export const baseOption = () => {
  const c = chartColors();
  return {
    color: chartPalette(),
    textStyle: { fontSize: 12, color: c.textRegular },
    legend: { textStyle: { color: c.textRegular, fontSize: 12 }, itemWidth: 10, itemHeight: 10 },
    tooltip: { textStyle: { fontSize: 12 } }
  };
};

/** 金额轴标签：≥1 万显示「N万」 */
export const wanFormatter = (v: number) => (Math.abs(v) >= 10000 ? `${(v / 10000).toFixed(0)}万` : String(v));
