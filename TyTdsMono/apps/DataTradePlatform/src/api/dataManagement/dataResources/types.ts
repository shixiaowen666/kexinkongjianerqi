/**
 * 标题：         types.ts
 * 功能：         卖方数据资源管理接口类型定义
 * 说明：         包含枚举、分页查询条件、列表行、草稿提交/更新入参、草稿详情返回体等 TS 类型
 * 当前版本：     1.0
 * 创建人：       yaolei
 * 创建信息：     Created on 2026-12-02
 */
/** 记录类型：草稿 / 正式资源 */
export type DataResourceRecordType = 'DRAFT' | 'FORMAL';

/** 草稿提交状态 */
export type DataResourceSubmitStatus = 'DRAFT' | 'SUBMITTING' | 'SUBMITTED' | 'FAILED';

/** 资源统一管理分页查询 */
export interface SellerDataResourceQuery {
  /** 资源名称（模糊） */
  resourceName?: string;
  /** 数据类型；仅草稿筛选有效 */
  dataType?: string;
  pageNum?: number;
  pageSize?: number;
  orderByColumn?: string;
  isAsc?: string;
}

/** 列表行：DataResourceManagementVo */
export interface SellerDataResourceRow {
  /** recordType=DRAFT 为 draftId，FORMAL 为 resourceId */
  id: number;
  recordType: DataResourceRecordType;
  resourceName?: string;
  industry?: string;
  resourceFormat?: string;
  resourceAbstract?: string;
  /** 资源来源（字典值） */
  dataSource?: string;
  /** 正式资源可能为空 */
  dataType?: string;
  /** 正式资源状态 */
  resourceStatus?: string;
  /** 正式资源审批状态 */
  approvalStatus?: string;
  /** 审批状态展示文案 */
  approvalStatusName?: string;
  /** 草稿提交状态 */
  submitStatus?: DataResourceSubmitStatus;
  /** 正式资源申请时间 */
  applyTime?: string;
  /** 草稿暂存时间 */
  draftTime?: string;
  /** 是否展示暂存修改 */
  canEdit?: boolean;
  /** 是否展示暂存提交 */
  canSubmit?: boolean;
  /** 是否展示登记更新 */
  canRegisterUpdate?: boolean;
  /** 是否展示登记撤销 */
  canRegisterCancel?: boolean;
  /** 是否展示删除 */
  canDelete?: boolean;
}

/** TableDataInfo 分页响应 */
export interface SellerDataResourcePageResponse {
  total: number;
  rows: SellerDataResourceRow[];
}

/** 信息项 JSON 元素：对应表格「字段名称 / 类型 / 描述」 */
export interface DataResourceDraftItem {
  name: string;
  type: string;
  description: string;
}

/**
 * 暂存 / 登记 Body：POST /data-resource/manage/draft、/submit
 * 只传页面有的字段；文档有页面没有的不传
 */
export interface DataResourceDraftBo {
  /** 草稿 id；编辑草稿暂存 / 提交登记 / 登记更新时回传（登记更新用主键 id） */
  draftId?: number;
  /** 变更说明；登记更新必填 */
  operationDesc?: string;
  resourceName?: string;
  resourceEnglishName?: string;
  dataType?: string;
  industry?: string;
  resourceAbstract?: string;
  resourceFormat?: string;
  dataForm?: string;
  resourceScaleType?: string;
  resourceScale?: number;
  resourceScaleUnit?: string;
  resourceQuality?: string;
  dataSecurityLevel?: string;
  /** 信息项表格 JSON 字符串，元素 {name,type,description} */
  itemList?: string;
  dataSource?: string;
  personalInformation?: number;
}

/** GET /data-resource/manage/draft/{draftId} */
export interface DataResourceDraftDetailVo extends DataResourceDraftBo {
  connectorId?: string;
  nodeId?: string;
  connectorName?: string;
  resourceOwner?: string;
  identityType?: string;
  identityTypeName?: string;
  resourceNo?: string;
  industryName?: string;
  dataSourceName?: string;
  dataScope?: string;
  dataScopeName?: string;
  resourceScaleTypeName?: string;
  resourceQualityName?: string;
  dataSecurityLevelName?: string;
  itemListStr?: string;
}
