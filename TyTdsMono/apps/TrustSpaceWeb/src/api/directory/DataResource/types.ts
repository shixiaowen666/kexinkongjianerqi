export interface ResourceCategory {
  label: string;
  value: string;
}

export interface ResourceOption {
  label: string;
  value: string;
}

export interface ResourceRecord {
  resourceId: number;
  resourceName: string;
  resourceCode: string;
  providerName: string;
  sourceType: string;
  nodeIdentityCode: string;
  industryCategory: string;
  hasPersonalInfo: '是' | '否';
  submitTime: string;
  status: string;
}
export interface ResourceQueryParams {
  resourceOwner: string;
  registerSource: string;
  productName: string;
  sourceType: string;
  resourceName: string;
  resourceCode: string;
  hasPersonalInfo: string;
  registerStatus: string;
  pageNum: number;
  pageSize: number;
  industryIds: string[];
  resourceNo: string;
  personalInformation: string;
  submitTime: string[];
  beginSubmitTime: string;
  endSubmitTime: string;
}
