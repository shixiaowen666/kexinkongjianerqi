export interface ResourceQueryParams {
  providerName: string;
  registerSource: string;
  productName: string;
  sourceType: string;
  resourceName: string;
  resourceCode: string;
  hasPersonalInfo: string;
  status: string;
  submitTime: string[];
  pageNum: number;
  pageSize: number;
}

/** 审批进度节点 */
export interface ApprovalProgressNode {
  nodeName?: string;
  nodeCode?: string;
  /** 节点状态：pass / waiting / back / cancel 等 */
  status?: string;
  statusText?: string;
  finishTime?: string;
  approver?: string;
  approverText?: string;
  message?: string;
  customNode?: boolean;
}

/** 审批进度 */
export interface ApprovalProgress {
  instanceId?: string;
  flowStatus?: string;
  flowText?: string;
  nodes?: ApprovalProgressNode[];
}

// 数据产品详情
export interface ProductDetail {
  prodId: number;
  productName: string;
  prodNo: string;
  productType: string;
  hasPersonalInfo: string;
  industryCategoryName: string;
  authorizationUse: string;
  coverStartTime: string;
  coverEndTime: string;
  useLimit: string;
  productDescription: string;
  /** 产品描述配图直链 */
  imageIntroductionOssIdFileUrl?: string;
  providerSubjectType: string;
  dataResourceNo: string;
  listingNodeName: string;
  listingNodeCode: string;
  relatedData: string;
  dataSubject: string;
  dataScale: string;
  updateFrequency: string;
  deliveryMethod: string;
  holderName: string;
  dataProductOthersEntity: any;
  productRegion: string;
  dataSizeUnit: string;
  /** 审核进度 */
  approvalProgress?: ApprovalProgress;
  holderIdentifier: string;
  /** 初始登记时间 */
  registerTime?: string;
  /** 登记更新时间 */
  changeTime?: string;
  /** 初始上架时间 */
  firstListTime?: string;
  /** 上架更新时间 */
  listUpdateTime?: string;
}
