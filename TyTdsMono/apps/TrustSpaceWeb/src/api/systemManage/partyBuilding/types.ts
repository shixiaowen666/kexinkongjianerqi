/**
 * 文件名：     types.ts
 * 功能：       党建中心API类型定义
 * 说明：       定义党建中心相关的查询参数、视图对象和表单类型
 * 当前版本：   1.0
 * 创建信息：   Created by 李杰 on 2026-07-03
 * 修改记录：
 * 修改人：      李杰
 *   - 2026-07-03：创建党建中心类型定义文件
 */

/**
 * 党建中心查询参数类型
 */
export interface PartyBuildingQuery extends PageQuery {
  /** 党建中心主键 */
  buildingId?: number;
  /** 党建标题 */
  buildingTitle?: string;
  /** 党建名称 */
  buildingName?: string;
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
 * 党建中心视图对象类型
 */
export interface PartyBuildingVO {
  /** 党建中心主键 */
  buildingId: number;
  /** 党建标题 */
  buildingTitle: string;
  /** 党建名称 */
  buildingName: string;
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
 * 党建中心表单类型
 */
export interface PartyBuildingForm {
  /** 党建中心主键（编辑时必传） */
  buildingId?: number;
  /** 党建标题 */
  buildingTitle: string;
  /** 党建名称 */
  buildingName: string;
  /** Logo图片地址 */
  logoUrl: string;
  /** 跳转链接 */
  jumpUrl?: string;
  /** 排序号 */
  sortOrder?: number;
  /** 状态：0-禁用，1-启用 */
  status?: string;
}
