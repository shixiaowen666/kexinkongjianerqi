/**
 * 标题：         types.ts
 * 功能：         交易大厅 API 类型定义
 * 说明：         产品/资源详情、列表、评价等接口的参数与返回类型
 * 当前版本：     1.0
 * 创建信息：     Created on 未知
 * 修改记录：
 * 修改人：       沈鑫
 *   -  2026-12-16：创建：文件信息块；ResourceDetailData 补充登记证书字段 certificateOssId / certificateOssIdFileName / certificateOssIdFileUrl
 */
// 查询产品评价列表入参
export interface CommentQuery {
  pageNum?: number;
  pageSize?: number;
  productId?: number | string;
}

// 查询产品评价列表返回参数
export interface CommentItem {
  avatar: string | null;
  commentTime: string;
  content: string;
  grade: number;
  gradeDesc: string;
  id: string;
  userId: number;
  userName: string;
}

// 查询产品评价列表返回参数
export interface Review {
  id: string | number;
  userName: string;
  date: string;
  rating: number;
  content: string;
  avatar: string;
}

// 查询数据产品列表返回参数
export interface ProductItem {
  productId: string;
  dataProvider: string;
  price: string;
  pricingUnit: string;
  productDesc: string;
  pricingWay: string;
  priceText: string;
  productName: string;
  sellCount: number;
  /** 产品封面 / Logo */
  productLogo?: string;
  cover?: string;
  /** 产品图片 OSS 地址（兼容旧字段） */
  productImgOssIdFileUrl?: string;
  /** 产品图片列表（取首条 fileUrl 作为封面） */
  productImgOssIdList?: Array<{
    ossId?: string | number;
    fileName?: string;
    fileUrl?: string;
  }>;
  /** 产品类型（字典值或名称） */
  productType?: string;
  productTypeName?: string;
  /** 行业分类名称 */
  industryName?: string;
  industry?: string;
  /** 体验状态（可体验：1 / true） */
  experienceStatus?: string | number | boolean;
  /** 是否已加入购物车 */
  isAdded?: boolean;
  /** 购物车项 ID（取消购物车时优先使用） */
  cartId?: string | number;
  /** 是否推荐/背书（0否 1是） */
  isEndorse?: string | number | boolean;
}

// 查询数据资源列表返回参数
export interface ResourceItem {
  dataProvider: string;
  dataProviderIdentifier: string;
  resourceId: number;
  resourceName: string;
  resourceDesc: string;
  isCollected: boolean;
}

// 数据资源信息项字段
export interface ResourceInfoField {
  name: string;
  type: string;
}

// 查询数据资源详情返回参数
export interface ResourceDetailData {
  id: number;
  name: string;
  desc: string;
  dataProvider: string;
  dataProviderType: string;
  dataProviderIdentifier: string;
  contact: string;
  contactInfo: string;
  dataProviderLogo: string;
  dataProviderLogoFileUrl: string;
  dataProviderHomepage: string;
  identifier: string;
  digest: string;
  industry: string;
  source: string;
  registerSource: string;
  personalInformation: string;
  submitTime: string;
  resourceFormat: string;
  dataFormat: string;
  items: ResourceInfoField[];
  dataProviderId: string;
  /** 登记证书 OSS 文件 ID（优先鉴权下载） */
  certificateOssId?: string | number;
  /** 登记证书文件名 */
  certificateOssIdFileName?: string;
  /** 登记证书在线预览地址 */
  certificateOssIdFileUrl?: string;
}

export interface FilterOptionItem {
  name: string;
  code: number;
}

export interface ProductFilterOptionGroup {
  title: string;
  items: FilterOptionItem[];
}

export interface IndustryCategoryItem {
  id: string | number;
  code: string;
  name: string;
  parentId: string | number | null;
  children?: IndustryCategoryItem[];
}
