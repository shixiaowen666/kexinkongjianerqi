export interface MapObjectEditGroup {
  key?: { [key: string]: any };
  [property: string]: any;
}

/**
 * ServiceNodeBoEditGroup
 */
export interface BusinessNodeEditRequest {
  addresses?: string;
  apiUrl?: string;
  approveBy?: number;
  approveNode?: string;
  approveRemark?: string;
  approveStatus?: string;
  approveTime?: string;
  certIssueTime?: string;
  certOssId?: string;
  createBy?: number;
  createDept?: number;
  createTime?: string;
  csr?: string;
  csrFileName?: string;
  csrOssId?: string;
  enterpriseIdentityid?: string;
  enterpriseName?: string;
  entryName?: string;
  flowInstanceId?: number;
  heartTime?: string;
  introduction?: string;
  ipAddress?: string;
  nodeId?: number;
  params?: MapObjectEditGroup;
  reserveNotes?: string;
  serviceUrl?: string;
  srvnodeIdentityid?: string;
  status?: string;
  submitBeginTime?: string;
  submitEndTime?: string;
  submitTime?: string;
  supDocOssId?: string;
  supDocOssIdFileUrl?: string;
  supportingDocuments?: string;
  supportingDocumentsFilename?: string;
  taskId?: number;
  updateBy?: number;
  updateTime?: string;
  version?: string;
  [property: string]: any;
}
