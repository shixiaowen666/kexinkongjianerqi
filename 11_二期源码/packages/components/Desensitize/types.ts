/**
 * Info
 * 功能：Desensitize 组件类型定义
 * 版本：v1.0.0
 * 创建人：沈鑫
 * 修改记录：
 * 2026-10-13 新增手机号/身份证号脱敏相关类型
 */

/** 数据类型 */
export type DesensitizeType = 'phone' | 'idCard'

/** 展示场景
 * - list：列表展示，始终脱敏，不显示切换按钮
 * - detail：详情展示，默认脱敏，右侧带图标可切换明文/脱敏
 */
export type DesensitizeScene = 'list' | 'detail'

export interface DesensitizeProps {
  /** 原始字符串（手机号 / 身份证号等） */
  value?: string | null
  /** 数据类型，决定脱敏规则 */
  type: DesensitizeType
  /** 展示场景，默认 detail（详情场景带切换按钮） */
  scene?: DesensitizeScene
  /** 详情场景下初始是否已展示明文，默认 false（脱敏态） */
  defaultVisible?: boolean
  /** 空值占位文本 */
  emptyText?: string
  /** 切换图标尺寸（像素），默认 16 */
  iconSize?: number
}
