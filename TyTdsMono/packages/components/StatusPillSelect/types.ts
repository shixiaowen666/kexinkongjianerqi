/**
 * 标题：      StatusPillSelect/types.ts
 * 功能：      字典「样式属性」下拉公共组件类型定义
 * 说明：      选项与 @trustspace/styles/status-pill.scss 的状态标签公共类一一对应
 * 当前版本：   1.0
 * 创建人：     沈鑫
 * 创建信息：   Created by 沈鑫 on 2026-11-26
 */
export interface StatusPillSelectProps {
  /** 选中值：字典 cssClass（如 "status-pill status-pill--normal"），允许手输自定义类名 */
  modelValue?: string;
  /** 占位提示文案 */
  placeholder?: string;
}
