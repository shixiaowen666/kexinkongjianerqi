/**
 * 标题：      api/trustspace/portalConfig/types.ts
 * 功能：      子空间门户配置契约（P04），与后端 space/domain/{bo/TsPortalConfigBo, vo/TsPortalConfigVo} 一致
 * 说明：      columnsJson 为栏目 JSON 字符串 [{code,name,sort,enabled?}]；前端解析为 PortalColumn[] 编辑后再序列化。
 * 当前版本：   2.0
 * 创建信息：   AI研发（W1） 2026-12-12
 */

export interface PortalColumn {
  code: string;
  name: string;
  sort: number;
  /** 缺省视为开启 */
  enabled?: boolean;
}

export interface TsPortalBannerVo {
  bannerId?: number | string;
  ossId: number | string;
  url?: string;
  title?: string;
  linkUrl?: string;
  sortNo?: number;
}

export interface TsPortalRecommendVo {
  partnerId: number | string;
  partnerName?: string;
  displayName?: string;
  logoOssId?: number | string;
  partnerLevel?: string;
  sortNo?: number;
}

export interface TsPortalConfigVo {
  configId?: number | string;
  spaceId: number | string;
  spaceName?: string;
  spaceCode?: string;
  industryCode?: string;
  spaceStatus?: string;
  portalUrl?: string;
  portalTitle?: string;
  logoOssId?: number | string;
  logoUrl?: string;
  themeColor?: string;
  slogan?: string;
  intro?: string;
  columnsJson?: string;
  publishTime?: string;
  updateTime?: string;
  /** 空间已生效才可编辑 */
  editable?: boolean;
  banners: TsPortalBannerVo[];
  recommends: TsPortalRecommendVo[];
  /** E-10：推荐产品 / 推荐方案 */
  recommendProducts?: TsPortalRecommendObjVo[];
  recommendSolutions?: TsPortalRecommendObjVo[];
}

/** E-10：推荐对象（PRODUCT 一期产品 / SOLUTION 场景方案） */
export interface TsPortalRecommendObjVo {
  objType: 'PRODUCT' | 'SOLUTION';
  objId: number | string;
  objName?: string;
  subName?: string;
  sortNo?: number;
  valid?: boolean;
}

export interface TsPortalBannerItem {
  ossId: number | string;
  title?: string;
  linkUrl?: string;
}

export interface TsPortalConfigBo {
  portalTitle: string;
  logoOssId?: number | string;
  themeColor?: string;
  slogan?: string;
  intro?: string;
  columnsJson?: string;
  banners?: TsPortalBannerItem[];
  recommendPartnerIds?: (number | string)[];
  /** E-10 */
  recommendProductIds?: (number | string)[];
  recommendSolutionIds?: (number | string)[];
}
