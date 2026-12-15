/**
 * 文件名：     types.ts
 * 功能：       Banner管理API类型定义
 * 说明：       定义Banner管理相关的查询参数、视图对象和表单类型
 * 当前版本：   1.0
 * 创建信息：   Created by 李杰 on 2026-07-03
 * 修改记录：
 * 修改人：      李杰
 *   - 2026-07-03：创建Banner管理类型定义文件
 */

/**
 * Banner管理查询参数类型
 */
export interface BannerManageQuery extends PageQuery {
  /** Banner主键 */
  bannerId?: number;
  /** 标题 */
  title?: string;
  /** Logo图片地址 */
  logoUrl?: string;
  /** 跳转链接 */
  jumpUrl?: string;
  /** 排序号 */
  sortOrder?: number;
  /** 状态：0-禁用，1-启用 */
  status?: string;
}

/**
 * Banner管理视图对象类型
 */
export interface BannerManageVO {
  /** Banner主键 */
  bannerId: number;
  /** 标题 */
  title: string;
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
 * Banner管理表单类型
 */
export interface BannerManageForm {
  /** Banner主键（编辑时必传） */
  bannerId?: number;
  /** 标题 */
  title: string;
  /** Logo图片地址 */
  logoUrl: string;
  /** 跳转链接 */
  jumpUrl?: string;
  /** 排序号 */
  sortOrder?: number;
  /** 状态：0-禁用，1-启用 */
  status?: string;
}
