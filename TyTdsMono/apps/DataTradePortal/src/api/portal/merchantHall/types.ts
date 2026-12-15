interface ProductsItme {
  id: number;
  no: string;
  name: string;
  desc: string;
  type: string;
  price: number;
  timeRange: string;
  provider: string;
  pricingUnit: string;
}

export interface DemandListItem {
  id: number;
  name: string;
  tag: string;
  logoFileUrl: string;
  identityId: string;
  desc: string;
  type: string;
  socialCreditCode: string;
  contact: string;
  registeredDate: string;
  legalPerson: string;
  registeredAmount: number;
  authLevel: string;
  address: string;
  authDate: string;
  operateStartDate: string;
  operateEndDate: string;
  /** 营业期限是否长期（'1' 表示长期） */
  businessTermLongTerm?: string;
  publishProducts: ProductsItme[];
}

// 查询参数
export interface QueryParams {
  pageNum: number;
  pageSize: number;
  providerTypes?: string;
  orderByColumn?: string;
  isAsc?: string;
  keyword?: string;
  startDate?: string;
  endDate?: string;
  industryCodes?: string;
  types?: string;
}
