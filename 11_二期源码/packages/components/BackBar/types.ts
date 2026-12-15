/**
 * 标题：      BackBar/types.ts
 * 功能：      详情页顶部返回栏公共组件类型定义
 * 说明：      只统一样式规格，点击行为由业务页面自行绑定
 * 当前版本：   1.0
 * 开发信息：   Created by yaolei 2026-11-16
 */

export interface BackBarProps {
  /** 返回栏文案；支持动态绑定（如 审批/详情 模式切换），默认「返回」 */
  title?: string
}
