// 表格数据类型
export interface TableRow {
  prodId: number;
  prodNo: string;
  productName: string;
  industryCategoryName: string;
  productType: string;
  /** 产品标签，字典 product_label */
  productLabel?: string;
  deliveryMethod: string;
  listStatus: string;
  listTime: string;
  deliveryFileOssIds: string[];
}

// 查询参数类型
export interface QueryParam {
  productName: string;
  dataSourceStatus: string;
  prodNo: string;
  deliveryMethod: string;
  listStatus: string;
  beginListTime: string;
  endListTime: string;
  productType: string;
  /** 产品标签，字典 product_label */
  productLabel?: string;
  pageNum: number;
  pageSize: number;
  industryIds: string[];
}

// 详情接口返回数据类型
export interface DetailResponse {
  productName: string;
  prodNo: string;
  listingNodeName: string;
  listingNodeId: string;
  submitTime: string;
  pricingWay: string;
  pricingUnit: string;
  pricingAmount: number | null;
  deliveryFileOssIds: string[];
  productType: string;
  industryCategoryName: string;
  coverStartTime: string;
  coverEndTime: string;
  hasPersonalInfo: string;
  authorizationUse: string;
  useLimit: string;
  productRegion: string;
  firstListTime: string;
  updateTime: string;
  productDescription: string;
  /** 产品描述配图直链 */
  imageIntroductionOssIdFileUrl?: string;
  /** 产品标签，字典 product_label */
  productLabel?: string;
  holderName: string;
  providerSubjectType: string;
  holderIdentifier: string;
  relatedData: string;
  dataResourceNo: string;
  dataSubject: string;
  dataScale: string;
  updateFrequency: string;
  deliveryMethod: string;
  dataProductOthersEntity?: DataProductOthersEntity | null;
  /** 审批进度 */
  approvalProgress?: ApprovalProgress;
  pricingWayName: string;
  pricingUnitName: string;
  /** 交付方式说明文件 OSS ID */
  listingOssIds?: string | number;
  listingOssIdsFileName: string;
  listingOssIdsFileUrl: string;
}

export interface DataProductOthersEntity {
  dataProductId?: number;
  dataProductOthers?: string;
  dataSampleFilename?: string;
  dataSampleOssId?: string;
  dataSampleOssIdFileUrl?: string;
  complianceAndLegalStatementFileName?: string;
  complianceAndLegalStatementOssId?: string;
  complianceLegalStatementOssIdFileUrl?: string;
  datasourceStatementFilename?: string;
  datasourceStatementOssId?: string;
  datasourceStatementOssIdFileUrl?: string;
  safeLevelFilename?: string;
  safeLevelOssId?: string;
  safeLevelOssIdFileUrl?: string;
  evaluationReportFilename?: string;
  evaluationReportOssId?: string;
  evaluationReportOssIdFileUrl?: string;
  /** 产品图片列表 */
  productImgOssIdList?: Array<{
    ossId?: string | number;
    fileName?: string;
    fileUrl?: string;
  }>;
}

/** 审批进度 */
export interface ApprovalProgress {
  instanceId?: number | string | null;
  flowStatus?: string;
  flowText?: string;
  nodes?: ApprovalProgressNode[];
}

/** 审批进度节点 */
export interface ApprovalProgressNode {
  nodeName?: string;
  nodeCode?: string;
  /** done / processing / pending / reject / back */
  status?: string;
  statusText?: string;
  finishTime?: string;
  approver?: string;
  approverText?: string;
  message?: string | null;
  customNode?: boolean;
}
