/**
 * 标题：         types.ts
 * 功能：         TimeRangeText 时间范围展示组件的类型定义
 * 说明：         导出 TimeRangeTextProps，供组件与调用方共同引用
 * 当前版本：     1.0
 * 创建人：       沈鑫
 * 创建信息：     Created on 2026-11-09
 * 修改记录：
 * 修改人：       沈鑫
 *   -  2026-11-09：创建：TimeRangeText 组件入参类型定义
 */

/** TimeRangeText 组件入参定义 */
export interface TimeRangeTextProps {
  /** 开始时间，支持 YYYY-MM-DD 或带时分秒的完整时间；非日期文案（如"长期"）原样展示 */
  start?: string;
  /** 结束时间，规则同 start；仅 end 有值时展示单侧日期（"有效期至"类场景） */
  end?: string;
  /** start 与 end 均为空时的占位文案，默认 '-' */
  placeholder?: string;
}
