/**
 * 标题：      hooks/trustspace/index.ts
 * 功能：      二期公共组合式函数入口
 * 说明：      usePageList（列表页：查询/分页/排序/刷新）、useSpaceTheme（按行业主题色派生 CSS 变量）、useConfirmAction（确认 + 执行 + 提示）
 * 当前版本：   2.0
 * 创建信息：   AI研发 2026-12-11
 */
export { usePageList } from './usePageList';
export { useSpaceTheme, themeVars } from './useSpaceTheme';
export { useConfirmAction } from './useConfirmAction';
