/**
 * 标题：      listingCatalog/types.ts
 * 功能：      产品上架目录相关类型
 * 说明：      查询参数、列表行与详情字段定义
 * 当前版本：   1.1
 * 开发信息：   Created by 黄斌斌 2026-08-11
 * 修改记录：
 *   2026-08-11  补充上架目录详情类型
 */

/** 上架目录查询表单 */
export interface ListingCatalogFormQuery {
  productName: string;
  prodNo: string;
  listingNodeName: string;
  pricingWay: string;
  pricingUnit: string;
  beginSubmitTime: string;
  endSubmitTime: string;
  pageNum: number;
  pageSize: number;
}

/** 上架目录列表请求参数 */
export interface ListingCatalogPageQuery {
  productName?: string;
  prodNo?: string;
  listingNodeName?: string;
  pricingWay?: string;
  pricingUnit?: string;
  beginSubmitTime?: string;
  endSubmitTime?: string;
  pageNum?: number;
  pageSize?: number;
}

/** 上架目录列表行 */
export interface ListingCatalogItem {
  id?: string | number;
  prodId?: string | number;
  productName?: string;
  prodNo?: string;
  listingNodeName?: string;
  listingNodeId?: string;
  pricingWay?: string;
  pricingWayName?: string;
  pricingUnit?: string;
  pricingUnitName?: string;
  pricingAmount?: number | string;
  submitTime?: string;
  listStatus?: string | number;
}

/** 声明文件实体 */
export interface DataProductOthersEntity {
  othersId?: number;
  prodId?: number;
  commissionFilename?: string;
  dataSampleFileName?: string;
  complianceAndLegalStatementFileName?: string;
  dataSourceStatementFileName?: string;
  safeLevelFileName?: string;
  evaluationReportFileName?: string;
  commissionOssId?: number;
  dataSampleOssId?: number;
  complianceAndLegalStatementOssId?: number;
  dataSourceStatementOssId?: number;
  safeLevelOssId?: number;
  evaluationReportOssId?: number;
  dataSampleOssIdFileUrl?: string;
  complianceLegalStatementOssIdFileUrl?: string;
  datasourceStatementOssIdFileUrl?: string;
  safeLevelOssIdFileUrl?: string;
  evaluationReportOssIdFileUrl?: string;
}

/** 上架目录详情 */
export interface ListingCatalogDetail {
  recordId?: number;
  prodId?: number;
  productName?: string;
  prodNo?: string;
  productType?: string;
  industry?: string;
  industryId?: string;
  industryCategoryName?: string;
  productRegion?: string;
  coverStartTime?: string;
  coverEndTime?: string;
  hasPersonalInfo?: string;
  authorizationUse?: string;
  useLimit?: string;
  firstListTime?: string;
  listUpdateTime?: string;
  updateTime?: string;
  productDescription?: string;
  /** 产品描述配图直链 */
  imageIntroductionOssIdFileUrl?: string;
  holderName?: string;
  providerSubjectType?: string;
  holderIdentifier?: string;
  relatedData?: string | string[];
  dataResourceNo?: string;
  dataSubject?: string;
  dataScale?: string;
  dataSizeUnit?: string;
  updateFrequency?: string;
  updateFrequencyUnit?: string;
  pricingWay?: string;
  pricingWayName?: string;
  pricingUnit?: string;
  pricingUnitName?: string;
  pricingAmount?: number | string;
  deliveryMethod?: string;
  deliveryFileOssIds?: Array<string | number>;
  listingOssIds?: string;
  registerTime?: string;
  changeTime?: string;
  dataProductOthersEntity?: DataProductOthersEntity;
}
