/**
 * 标题：      productApproval/types.ts
 * 功能：      数据产品登记审核相关类型
 * 说明：      对接 Apifox「数据相关接口 / 数据产品登记审核」
 *            路径对齐 /basic-support/data-product/register/**
 *            审批状态文案/取值统一使用字典 data_product_register_approval
 *            ID 字段使用 string，避免大整型精度丢失
 * 当前版本：   1.4
 * 开发信息：   Created by 郭旭东 2026-07-25
 * 修改记录：
 * 修改人：       沈鑫
 *   - 2026-07-28：移除状态文案/样式硬编码，改由字典驱动（原作者：郭旭东）
 *   - 2026-08-26：补充产品标签 productLabel、产品图片 productImgOssId / productImgOssIdList（原作者：郭旭东）
 *   - 2026-09-13：声明附件补齐 complianceAndLegal* / dataSource* list 别名；list 过滤后为空时回退单文件（原作者：郭旭东）
 *   - 2026-09-16：formatProductTimeRange 空值由“-”改为“无”（原作者：郭旭东）
 *   - 2026-10-27：新增批量审批入参 DataProductRegisterBatchAuditBo（支持 allowPublicity / publicityDays）（原作者：郭旭东）
 *   - 2026-11-09：删除无人引用的纯展示函数 formatProductTimeRange（覆盖时间范围统一改用公共组件 TimeRangeText 渲染）
 */

/** 审批进度节点 WorkflowProgressNode */
export interface ProductApprovalProgressNode {
  nodeName?: string;
  nodeCode?: string;
  /** 节点状态：字典 wf_task_status（pass / waiting / back / cancel ...） */
  status?: string;
  statusText?: string;
  finishTime?: string;
  approver?: string;
  approverText?: string;
  message?: string;
  customNode?: boolean;
  [key: string]: unknown;
}

/** 审批进度 WorkflowProgressResult */
export interface ProductApprovalProgress {
  instanceId?: string;
  flowStatus?: string;
  flowText?: string;
  nodes?: ProductApprovalProgressNode[];
}

/** 声明文件 OSS 项 */
export interface ProductOthersOssVO {
  ossId?: string;
  fileName?: string;
  fileUrl?: string;
}

/** 声明文件实体 DataProductOthersEntity */
export interface DataProductOthersEntity {
  othersId?: string;
  prodId?: string;
  commissionFilename?: string;
  /** 数据样例文件名（兼容 dataSampleFileName） */
  dataSampleFilename?: string;
  dataSampleFileName?: string;
  /** 合法合规声明文件名（兼容 complianceAndLegalStatementFileName） */
  complianceLegalStatementFilename?: string;
  complianceAndLegalStatementFileName?: string;
  /** 数据来源声明文件名（兼容 dataSourceStatementFileName） */
  datasourceStatementFilename?: string;
  dataSourceStatementFileName?: string;
  safeLevelFilename?: string;
  safeLevelFileName?: string;
  evaluationReportFilename?: string;
  evaluationReportFileName?: string;
  commissionOssId?: string;
  dataSampleOssId?: string;
  dataSampleOssIdFileName?: string;
  dataSampleOssIdFileUrl?: string;
  complianceLegalStatementOssId?: string;
  /** 接口别名：complianceAndLegalStatementOssId */
  complianceAndLegalStatementOssId?: string;
  complianceLegalStatementOssIdFileName?: string;
  complianceLegalStatementOssIdFileUrl?: string;
  datasourceStatementOssId?: string;
  /** 接口别名：dataSourceStatementOssId */
  dataSourceStatementOssId?: string;
  datasourceStatementOssIdFileName?: string;
  datasourceStatementOssIdFileUrl?: string;
  safeLevelOssId?: string;
  safeLevelOssIdFileName?: string;
  safeLevelOssIdFileUrl?: string;
  evaluationReportOssId?: string;
  evaluationReportOssIdFileName?: string;
  evaluationReportOssIdFileUrl?: string;
  /** 各声明文件列表（优先使用；含接口字段别名） */
  dataSampleOssIdList?: ProductOthersOssVO[];
  complianceLegalStatementOssIdList?: ProductOthersOssVO[];
  /** 接口实际返回：complianceAndLegalStatementOssIdList */
  complianceAndLegalStatementOssIdList?: ProductOthersOssVO[];
  datasourceStatementOssIdList?: ProductOthersOssVO[];
  /** 接口实际返回：dataSourceStatementOssIdList */
  dataSourceStatementOssIdList?: ProductOthersOssVO[];
  safeLevelOssIdList?: ProductOthersOssVO[];
  evaluationReportOssIdList?: ProductOthersOssVO[];
  /** 产品图片 OSS ID / 富化字段 / 列表 */
  productImgOssId?: string;
  productImgOssIdFileName?: string;
  productImgOssIdFileUrl?: string;
  productImgOssIdList?: ProductOthersOssVO[];
  productImg?: string;
  productImgName?: string;
}

/**
 * 解析声明附件列表：优先 *OssIdList（可传多个别名列表）；
 * 列表项过滤后为空时回退单文件；展示用 fileName，预览用 ossId
 */
export const resolveProductOthersFileList = (
  listOrLists?: ProductOthersOssVO[] | Array<ProductOthersOssVO[] | null | undefined> | null,
  fallback?: { ossId?: string | number; fileName?: string; fileUrl?: string }
): ProductOthersOssVO[] => {
  const lists: Array<ProductOthersOssVO[] | null | undefined> = Array.isArray(listOrLists)
    ? Array.isArray(listOrLists[0]) || listOrLists[0] == null
      ? (listOrLists as Array<ProductOthersOssVO[] | null | undefined>)
      : [listOrLists as ProductOthersOssVO[]]
    : [];

  for (const list of lists) {
    if (!Array.isArray(list) || !list.length) continue;
    const filtered = list
      .filter((item) => item && item.ossId != null && item.ossId !== '')
      .map((item) => ({
        ossId: item.ossId != null ? String(item.ossId) : undefined,
        fileName: item.fileName,
        fileUrl: item.fileUrl
      }));
    if (filtered.length) return filtered;
  }

  if (fallback && fallback.ossId != null && fallback.ossId !== '') {
    return [
      {
        ossId: String(fallback.ossId),
        fileName: fallback.fileName,
        fileUrl: fallback.fileUrl
      }
    ];
  }
  return [];
};

/** 数据产品登记审核 VO DataProductRegisterVo */
export interface ProductApprovalVO {
  canAudit?: boolean;
  canSubmit?: boolean;
  currentTaskId?: string;
  currentNodeName?: string;
  seqNo?: number;
  approvalNo?: string;
  /** 产品登记审核表 id */
  recordId?: string;
  prodId?: string;
  productName?: string;
  prodNo?: string;
  productType?: string;
  /** 产品标签 */
  productLabel?: string;
  /** 产品图片 OSS ID，多个以英文逗号分隔 */
  productImgOssId?: string;
  /** 产品图片 OSS 翻译列表（@OssFileInfo） */
  productImgOssIdList?: ProductOthersOssVO[];
  providerName?: string;
  /** 提供方类型 01自然人 02法人 03非法人组织 */
  dataProviderType?: string;
  /**
   * 审核/登记类型：0-首次登记，1-转让登记，2-变更登记，3-续期登记，4-注销登记
   */
  approvalType?: string;
  /** 兼容旧字段名 */
  registerType?: string;
  registerSource?: string;
  industry?: string;
  identityId?: string;
  createTime?: string;
  timeRangeStart?: string;
  timeRangeEnd?: string;
  hasPersonalInfo?: string;
  /** 是否授权使用：0-否、1-是 */
  authorizationUse?: number | string;
  productRegion?: string;
  useLimit?: string;
  holderIdentifier?: string;
  relatedData?: string[] | string;
  dataResourceNo?: string;
  dataSubject?: string;
  dataScale?: string;
  updateFrequency?: string;
  /** 交付方式，字典 delivery_type */
  deliveryMethod?: string;
  inputParams?: Record<string, unknown>[];
  outputParams?: Record<string, unknown>[];
  dataProductOthersEntity?: DataProductOthersEntity;
  /** waiting / finish / back / cancel */
  approvalStatus?: string;
  /** 兼容旧字段 */
  registerApprovalStatus?: string | number;
  approvalProgress?: ProductApprovalProgress;
  description?: string;
  /** 产品描述配图直链 */
  imageIntroductionOssIdFileUrl?: string;
  submitTime?: string;
}

export interface ProductApprovalListResult {
  total: number;
  rows: ProductApprovalVO[];
  code?: number;
  msg?: string;
}

export interface ProductApprovalDetailResult {
  code?: number;
  msg?: string;
  data: ProductApprovalVO;
}

/** 列表/统计/导出查询体（对齐后端，并保留登记业务筛选字段） */
export interface ProductApprovalQuery {
  /** 审核单号 */
  approvalNo?: string;
  productName?: string;
  prodNo?: string;
  providerName?: string;
  productType?: string;
  /** 产品标签，字典 product_label */
  productLabel?: string;
  /** 行业分类 code / 名称 */
  industry?: string;
  industryId?: string;
  industryCategoryName?: string;
  registerSource?: string;
  /** 登记类型，对应 VO.approvalType */
  approvalType?: string;
  registerType?: string;
  /** 审批状态：字典 data_product_register_approval（waiting/finish/back/cancel） */
  approvalStatus?: string;
  beginSubmitTime?: string;
  endSubmitTime?: string;
  beginTime?: string;
  endTime?: string;
  pageNum?: number;
  pageSize?: number;
  orderByColumn?: string;
  isAsc?: string;
}

export interface ProductApprovalFormQuery {
  /** 审核单号 */
  approvalNo?: string;
  productName?: string;
  prodNo?: string;
  providerName?: string;
  industryPath?: string[] | null;
  registerType?: string;
  productType?: string;
  /** 产品标签，字典 product_label */
  productLabel?: string;
  registerSource?: string;
  /** 审核状态（字典 data_product_register_approval） */
  approvalStatus?: string;
  submitTime?: string[] | null;
  pageNum?: number;
  pageSize?: number;
}

/** 状态统计 RemoteDataProductApprovalStatisticsVo */
export interface ProductApprovalStatistics {
  /** 全部状态数量 */
  total?: number;
  /** 待审批/审核中 */
  waitingCount?: number;
  /** 审批通过 */
  approvedCount?: number;
  /** 审批驳回 */
  rejectedCount?: number;
  /** 已撤回 */
  canceledCount?: number;
  statisticsTime?: string;
}

export interface ProductApprovalStatisticsResult {
  code?: number;
  msg?: string;
  data: ProductApprovalStatistics;
}

/** Tab key（字典 dictValue / all）-> 统计字段 */
export const PRODUCT_APPROVAL_STATUS_COUNT_MAP: Record<string, keyof ProductApprovalStatistics> = {
  all: 'total',
  waiting: 'waitingCount',
  finish: 'approvedCount',
  back: 'rejectedCount',
  cancel: 'canceledCount'
};

export const createEmptyProductApprovalStatistics = (): ProductApprovalStatistics => ({
  total: 0,
  waitingCount: 0,
  approvedCount: 0,
  rejectedCount: 0,
  canceledCount: 0
});

/** 兼容旧字段名，归一化统计结果 */
export const normalizeProductApprovalStatistics = (
  data?: (Partial<ProductApprovalStatistics> & Record<string, any>) | null
): ProductApprovalStatistics => {
  if (!data) {
    return createEmptyProductApprovalStatistics();
  }
  return {
    total: Number(data.total ?? data.totalCount ?? 0),
    waitingCount: Number(data.waitingCount ?? data.pendingCount ?? 0),
    approvedCount: Number(data.approvedCount ?? 0),
    rejectedCount: Number(data.rejectedCount ?? 0),
    canceledCount: Number(data.canceledCount ?? data.withdrawnCount ?? 0),
    statisticsTime: data.statisticsTime
  };
};

/** 审批办理对象 DataProductListingAuditBo */
export interface ProductApprovalAuditBo {
  recordId?: string | number;
  /** 是否公示：1 是，0 否 */
  allowPublicity?: string | number;
  /** 公示天数；allowPublicity=1 时必传 */
  publicityDays?: string | number;
  /** 审批意见；驳回时必填 */
  message?: string;
}

/**
 * 数据产品登记批量审批入参
 * POST /basic-support/data-product/register/batch-audit
 */
export interface DataProductRegisterBatchAuditBo {
  /** 待审批记录 ID（大整数，用字符串传递避免精度丢失） */
  recordIds: (string | number)[];
  /** 是否同意：true 通过 / false 驳回 */
  approved: boolean;
  /** 审批意见，驳回时必填 */
  message?: string;
  /** 是否公示：0-不公示，1-公示（仅通过时提交） */
  allowPublicity?: number;
  /** 公示天数（仅通过且公示时提交） */
  publicityDays?: number;
}

export interface ProductApprovalActionResult {
  code?: number;
  msg?: string;
  data?: null;
}

/** 提交登记审批 DataProductRegisterBo（门户侧，后台联调备用） */
export interface ProductApprovalSubmitBo {
  prodId: string | number;
  registerType?: string;
}

export const resolveProductApprovalStatus = (row: ProductApprovalVO) => {
  if (row.approvalStatus != null && row.approvalStatus !== '') {
    return String(row.approvalStatus);
  }
  if (row.registerApprovalStatus != null && row.registerApprovalStatus !== '') {
    return String(row.registerApprovalStatus);
  }
  return '';
};

export const resolveProductRegisterType = (row: ProductApprovalVO) => {
  return row.approvalType || row.registerType || '';
};

/** 待审核：可审核或状态为字典值 waiting */
export const isProductApprovalPending = (row: ProductApprovalVO) => {
  // const status = resolveProductApprovalStatus(row);
  return row.canAudit === true;
};

// 已废弃：formatProductTimeRange 纯展示拼接（2026-11-09 移除），覆盖时间范围统一改用公共组件 TimeRangeText 渲染

export const formatAuthorizationUseLabel = (value?: number | string | null) => {
  if (value == null || value === '') {
    return '无';
  }
  const key = String(value);
  if (key === '1') return '是';
  if (key === '0') return '否';
  return key;
};

export const formatRelatedDataLabel = (value?: string[] | string | null) => {
  if (value == null || value === '') {
    return '无';
  }
  if (Array.isArray(value)) {
    return value.filter(Boolean).join('、') || '无';
  }
  return String(value);
};

export const normalizeProductParamRows = (params?: Record<string, unknown>[]) => {
  if (!Array.isArray(params)) {
    return [];
  }
  return params.map((item) => ({
    fieldName: String(item.fieldName ?? item.name ?? item.paramName ?? '无'),
    fieldType: String(item.fieldType ?? item.type ?? item.dataType ?? '无')
  }));
};

export const normalizeProductApprovalRecords = (nodes?: ProductApprovalProgressNode[]) => {
  if (!Array.isArray(nodes)) {
    return [];
  }
  return [...nodes].reverse().map((node) => ({
    operateType: String(node.statusText ?? node.nodeName ?? node.operateType ?? '无'),
    operator: String(node.approverText ?? node.approver ?? node.operator ?? '无'),
    operateTime: String(node.finishTime ?? node.operateTime ?? ''),
    message: node.message ? String(node.message) : undefined
  }));
};

export const getProductApprovalFileName = (url?: string) => {
  if (!url) {
    return '无';
  }
  const normalized = url.split('?')[0];
  const segments = normalized.split('/');
  return segments[segments.length - 1] || url;
};
