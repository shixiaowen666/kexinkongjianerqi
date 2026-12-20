/**
 * 标题：         types.ts
 * 功能：         卖方数据产品管理 - 列表接口类型
 * 说明：         对接 POST /data-product/manage/page；暂存/登记 Body 字段名以接口文档为准
 * 当前版本：     1.1
 * 创建人：       yaolei
 * 创建信息：     Created on 2026-12-04
 */

export type DataProductRecordType = 'DRAFT' | 'FORMAL';

/** 分页查询：Body productName/accessMethod/dataType；分页 pageNum、pageSize */
export interface SellerDataProductQuery {
  productName?: string;
  accessMethod?: string;
  dataType?: string;
  pageNum?: number;
  pageSize?: number;
}

/** 列表行（接口返回字段子集，页面未用到的可忽略） */
export interface SellerDataProductRow {
  id: number;
  recordType?: DataProductRecordType;
  productName?: string;
  description?: string;
  productType?: string;
  industry?: string;
  dataType?: string;
  productRegion?: string;
  deliveryMethod?: string;
  accessMethod?: string;
  registerStatus?: string;
  approvalStatus?: string;
  approvalStatusName?: string;
  canRegisterUpdate?: boolean;
  canRegisterCancel?: boolean;
  canEdit?: boolean;
  canSubmit?: boolean;
  submitStatus?: string;
  submitTime?: string;
  draftTime?: string;
  canDelete?: boolean;
  /** 列表若扩展返回则展示，否则列显示「无」 */
  dataSecurityLevel?: string;
  dataSecurityLevelName?: string;
  dataSampleFileName?: string;
}

export interface SellerDataProductPageResponse {
  total: number;
  rows: SellerDataProductRow[];
}

/** POST /data-product/manage/batch-submit 批量登记 */
export interface SellerDataProductBatchSubmitPayload {
  file: File;
  dataSampleOssId: string;
  complianceAndLegalStatementOssId: string;
  dataSourceStatementOssId: string;
  productImgOssIds: string[];
}

/** GET /data-product/manage/resource-options */
export interface DataProductResourceOption {
  resourceId: string | number;
  resourceName: string;
}

/**
 * 暂存 / 登记 Body：POST /data-product/manage/draft、/submit
 * 页面有的字段才传；字段名以接口文档为准
 */
export interface DataProductDraftBo {
  /** 草稿 id；首次暂存不传，再次暂存 / 提交登记回传主键 id */
  draftId?: number;
  productLabel?: string;
  productName?: string;
  productEnglishName?: string;
  productType?: string;
  /** 覆盖时间范围：start ~ end 字符串 */
  timeRange?: string;
  productRegion?: string;
  industry?: string;
  description?: string;
  /** 产品图片介绍附件 ossId */
  imageIntroduction?: string;
  productSource?: string;
  /** 关联数据资源 resourceId 列表 */
  resourceId?: Array<string | number>;
  dataSubject?: string;
  dataSecurityLevel?: string;
  /** 数据规模数值 */
  dataSize?: string | number;
  dataSizeUnit?: string;
  /** 更新频率数值 */
  updateFrequency?: string | number;
  updateFrequencyUnit?: string;
  deliveryMethod?: string;
  /** 使用限制 */
  limitations?: string;
  /** 是否授权使用：0-否 1-是 */
  authorize?: number;
  /** 是否允许二次加工：0-否 1-是 */
  secondaryProcessing?: number;
  /** 是否涉及个人信息：0-否 1-是 */
  personalInformation?: number;
  /** 产品图标 ossId 列表 */
  productImg?: string[];
  /** 数据样例 ossId */
  dataSample?: string;
  /** 合法合规声明 ossId */
  complianceAndLegalStatement?: string;
  /** 安全分级分类附件 ossId */
  safeLevel?: string;
  /** 数据来源声明 ossId */
  dataSourceStatement?: string;
  /** 数据质量及产品价值评估报告 ossId */
  evaluationReport?: string;
  /** 合规自查手册 ossId */
  complianceSelfCheckManual?: string;
  /** 其他附件 ossId */
  otherAttachment?: string;
  /** 变更说明；登记更新（/update）必填 */
  operationDesc?: string;
}

/** 声明信息附件回显项：入参 xxx 对应详情 xxxList，取 ossId 与 fileName */
export interface DataProductAttachmentVo {
  ossId?: string | number;
  fileName?: string;
}

/** GET /data-product/manage/draft/{draftId} */
export interface DataProductDraftDetailVo extends DataProductDraftBo {
  productImgList?: Array<{ ossId?: string; fileName?: string; fileUrl?: string }>;
  imageIntroductionFileUrl?: string;
  industryCategoryName?: string;
  dataSampleList?: DataProductAttachmentVo[];
  complianceAndLegalStatementList?: DataProductAttachmentVo[];
  safeLevelList?: DataProductAttachmentVo[];
  dataSourceStatementList?: DataProductAttachmentVo[];
  evaluationReportList?: DataProductAttachmentVo[];
  complianceSelfCheckManualList?: DataProductAttachmentVo[];
  /** 其他附件支持多传，列表可能有多项 */
  otherAttachmentList?: DataProductAttachmentVo[];
}
