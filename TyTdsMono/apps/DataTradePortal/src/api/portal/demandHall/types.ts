// 需求列表查询入参
export interface DemandListQuery {
  pageNum?: number;
  pageSize?: number;
  title?: string;
  industryCatId?: string;
  budgetDictValues?: string;
  demandType?: string;
  auditStatus?: string;
  orderByColumn?: string;
  isAsc?: string;
  deadlineStart?: string;
  deadlineEnd?: string;
  sortType?: string;
}

// 需求列表项
export interface DemandListItem {
  demandId: number;
  validTag: string;
  demandTitle: string;
  demandType: string;
  industryCatName: string;
  demandDescribe: string;
  demandBudgetMin: number;
  demandBudgetMax: number;
  demandDeadline: string;
  auditStatus: number;
  demandStatus: number;
  demandRequesterName: string;
  viewCount: number;
  responseCount: number;
  createTime: string;
  hasResponse: boolean;
  showResponseBtn: boolean;
}

// 需求列表查询返回参数
export interface DemandListResponse {
  total: number;
  rows: DemandListItem[];
  code: number;
  msg: string;
}

// 需求发布入参
export interface DemandPublishParams {
  demandTitle: string;
  demandType: number;
  productType: string;
  industryCatId: number;
  demandBudgetMin: number;
  demandBudgetMax: number;
  demandPriority: number;
  demandBackground: string;
  demandOverview: string;
  demandDescribe: string;
  demandDeadline: string;
  demandPersonPrivacy: number;
  demandPrivateWay: number;
  demandDataStart: string;
  demandDataEnd: string;
  demandUpdatePeriod: string;
  demandLimitInto: string;
  demandOther: string;
  demandRequesterName: string;
  demandContactName: string;
  demandContactPhone: string;
  demandContactEmail: string;
  demandContactAddress: string;
  /** 补充材料列表 */
  fileList: Array<{
    ossId: string | number;
    fileName?: string;
    fileUrl?: string;
  }>;
}

/**
 * 需求附件
 */
export interface DemandFileItem {
  fileId: number;
  demandId: number;
  fileUrl: string;
}

/**
 * 需求详情实体
 */
export interface DemandItem {
  demandId: number;
  demandNo: string;
  demandTitle: string;
  demandType: string;
  productType: string;
  industryCatName: string;
  demandPriority: number;
  demandBudgetMin: number;
  demandBudgetMax: number;
  demandOverview: string;
  demandBackground: string;
  demandDescribe: string;
  demandDeadline: string;
  demandPersonPrivacy: number;
  demandPrivateWay: number;
  demandDataStart: string;
  demandDataEnd: string;
  demandUpdatePeriod: string;
  demandLimitInto: string;
  demandOther: string;
  demandRequesterName: string;
  demandContactName: string;
  demandContactPhone: string;
  demandContactEmail: string;
  demandContactAddress: string;
  demandStatus: number;
  viewCount: number;
  responseCount: number;
  createTime: string;
  fileList: DemandFileItem[];
}

// 发布需求
export interface DemandRespondParams {
  demandId: string;
}
