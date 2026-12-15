// ====== 详情数据 ======
export interface DetailInfo {
  productName: string;
  productCode: string;
  productType: string;
  industryCategory: string;
  hasPersonalInfo: string;
  authUsage: string;
  timeRange: string;
  geoScope: string;
  usageRestrict: string;
  description: string;
  providerName: string;
  providerType: string;
  identityCode: string;
  areaNodeName: string;
  bizNodeName: string;
  dataSampleLink: string;
  complianceLink: string;
  sourceDeclarationLink: string;
  securityLevel: string;
  securityLevelLink: string;
  qualityReportLinks: string[];
  relatedDataset: string;
  datasetCode: string;
  dataSubject: string;
  dataSize: string;
  updateFreq: string;
  deliveryMethod: string;
}

// ====== 入参字段 ======
export interface FieldItem {
  fieldName: string;
  fieldType: string;
}
