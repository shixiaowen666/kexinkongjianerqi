/**
 * 标题：         types.ts
 * 功能：         新闻中心类型定义
 * 说明：         定义新闻中心相关的 TypeScript 接口和类型
 * 当前版本：     1.0
 * 创建信息：     Created by 李杰 on 2026-07-03
 */

/**
 * 新闻中心查询参数类型
 */
export interface NewsCenterQuery extends PageQuery {
  /** 新闻标题 */
  centerTitle?: string;
  /** 新闻名称 */
  centerName?: string;
  /** 状态：0-禁用，1-启用 */
  status?: string;
  /** Logo图片地址 */
  logoUrl?: string;
  /** 跳转链接 */
  jumpUrl?: string;
  /** 排序号 */
  sortOrder?: number;
}

/**
 * 新闻中心视图对象类型
 */
export interface NewsCenterVO extends BaseEntity {
  /** 新闻中心主键 */
  centerId: number;
  /** 新闻标题 */
  centerTitle: string;
  /** 新闻名称 */
  centerName: string;
  /** Logo图片地址 */
  logoUrl: string;
  /** 跳转链接 */
  jumpUrl: string;
  /** 排序号 */
  sortOrder: number;
  /** 状态：0-禁用，1-启用 */
  status: string;
}

/**
 * 新闻中心表单类型
 */
export interface NewsCenterForm {
  /** 新闻中心主键（编辑时必填） */
  centerId?: number;
  /** 新闻标题（必填） */
  centerTitle: string;
  /** 新闻名称（必填） */
  centerName: string;
  /** Logo图片地址 */
  logoUrl?: string;
  /** 跳转链接 */
  jumpUrl?: string;
  /** 排序号 */
  sortOrder?: number;
  /** 状态：0-禁用，1-启用 */
  status?: string;
}
