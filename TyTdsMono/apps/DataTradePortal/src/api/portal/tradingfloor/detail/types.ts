import type { InfoItem } from '../order/types';
import type { Review } from '../types';

export interface MetricItem {
  label: string;
  value: string;
  icon: string;
}

// 入参/出参字段
export interface ProductDetailField {
  fieldNameEn: string;
  fieldNameZh: string;
  fieldDesc: string;
  paramType: string;
  fieldType: string;
}

// 字段配置表
export interface ProductDetailFieldConfig {
  fieldNameEn: string;
  allowNull: boolean;
  exampleData: string;
  securityProcessingRule: string;
  securityProcessingStrategyConfig: string;
  sceneFieldRule: string;
}

// 查询数据产品详情接口返回 data
export interface ProductDetailData {
  id: number;
  no: string;
  name: string;
  desc: string;
  dataProvider: string;
  dataProviderType: string;
  dataProviderIdentifier: string;
  dataProviderLogo: string;
  tags: string[];
  /** 产品类型名称 */
  productTypeName?: string;
  /** 行业分类名称 */
  industryName?: string;
  /** 产品图片 OSS 地址（兼容旧字段） */
  productImgOssIdFileUrl?: string;
  /** 产品图片列表（取首条 fileUrl 作为封面） */
  productImgOssIdList?: Array<{
    ossId?: string | number;
    fileName?: string;
    fileUrl?: string;
  }>;
  /** 产品上架附件/封面 OSS ID */
  listingOssIds?: string | number;
  /** 产品上架附件/封面文件名 */
  listingOssIdsFileName?: string | null;
  /** 产品上架附件/封面文件地址 */
  listingOssIdsFileUrl?: string | null;
  /** 产品上架附件/封面文件列表 */
  listingOssIdsList?: Array<{
    ossId?: string | number;
    fileName?: string;
    fileUrl?: string;
  }>;
  type: string;
  updateFrequencyDesc: string;
  dataSize: string;
  dataQuality: string;
  price: number;
  pricingWay: number;
  pricingUnit: string;
  /** 体验状态（可体验：1） */
  experienceStatus?: string | number | boolean;
  /** 体验价格 */
  experiencePrice?: string | number;
  identifier: string;
  industry: string;
  usageLimit: string;
  dataType: string;
  coverageStartTime: string;
  coverageEndTime: string;
  region: string;
  source: string;
  personalInformation: string;
  authorize: string;
  sourceCategory: string;
  deliveryMode: string;
  deliveryMethod?: string;
  /** 交付方式说明文件 */
  deliveryMethodDescriptionFileOssId?: string | number;
  deliveryMethodDescriptionFileOssIdFileName?: string;
  deliveryMethodDescriptionFileOssIdFileUrl?: string;
  sampleUrl: string;
  sampleFileOssId?: string | number;
  sampleFileOssIdFileName?: string;
  sampleFileOssIdFileUrl?: string;
  legalComplianceUrl: string;
  legalComplianceFileOssId?: string | number;
  legalComplianceFileOssIdFileName?: string;
  legalComplianceFileOssIdFileUrl?: string;
  dataSourceUrl: string;
  dataSourceFileOssId?: string | number;
  dataSourceFileOssIdFileName?: string;
  dataSourceFileOssIdFileUrl?: string;
  securityLevel: string;
  securityLevelFileOssId?: string | number;
  securityLevelFileOssIdFileName?: string;
  securityLevelFileOssIdFileUrl?: string;
  selfCheckUrl: string;
  dataQualityUrl: string;
  dataQualityFileOssId?: string | number;
  dataQualityFileOssIdFileName?: string;
  dataQualityFileOssIdFileUrl?: string;
  other: string;
  sellCount: number;
  isAdded: boolean;
  isCollected: boolean;
  listTime: string;
  updateTime: string;
  resourceName?: string;
  resourceIdentifier?: string;
  resourceDataSubject?: string;
  resourceDataScale?: string;
  resourceUpdateFrequency?: string;
  resourcePaymentMethod?: string;
  dataSubject?: string;
  dataSizeUnit: string;
  dataProviderId: string;
  /** 登记证书 ossId */
  certificateOssId?: string | number;
  certificateOssIdFileName?: string;
  certificateOssIdFileUrl: string;
}

// 详情页展示模型（接口数据映射后）
export interface ProductDetailView {
  id: number;
  name: string;
  qualified: boolean;
  company: string;
  companyId: string;
  companyLogo?: string;
  desc: string;
  tags: string[];
  metrics: MetricItem[];
  priceAmount?: number;
  priceUnit?: string;
  priceText?: string;
  isAdded: boolean;
  isCollected: boolean;
  sellCount: number;
  basicInfo: InfoItem[][];
  statements: InfoItem[][];
  reviews: Review[];
  dataProvider?: string;
  dataProviderType?: string;
  dataProviderIdentifier?: string;
  resourceName?: string;
  resourceIdentifier?: string;
  resourceDataSubject?: string;
  resourceDataScale?: string;
  resourceUpdateFrequency?: string;
  resourcePaymentMethod?: string;
  pricingWay?: number | string;
  pricingUnit?: string;
  price?: number | string;
  deliveryMethodDescriptionFileOssIdFileName?: string;
  updateFrequency?: string;
  deliveryMethod?: string;
  dataSize?: string;
  dataSubject?: string;
}
