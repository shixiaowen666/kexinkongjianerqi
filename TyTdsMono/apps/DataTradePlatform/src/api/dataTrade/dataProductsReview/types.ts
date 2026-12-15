/**
 * 标题：      dataProductsReview/types.ts
 * 功能：      数据产品登记审核相关 TypeScript 类型与展示格式化工具
 * 说明：
 *   1. 对接 Apifox「数据交易模块平台 / 数据产品相关接口 / 数据产品登记审核」
 *   2. 审批状态文案以字典 data_product_register_approval 为准（waiting / finish / back / cancel）
 *   3. 行业分类回显走公共行业分类接口；提供方类型 provider_type；交付方式 delivery_type
 *   4. ID 字段使用 string，避免大整型精度丢失
 *  修改人：       郭旭东
 *  修改时间：     2026-07-25
 *  修改内容：     新增登记审核 VO/Query/统计/审批 BO 及展示辅助方法；状态文案改由字典维护
 *  修改时间：     2026-08-14
 *  修改内容：     查询对象补充审核单号 approvalNo
 *  修改时间：     2026-08-27
 *  修改内容：     补充产品标签 productLabel、产品图片 productImgOssId / productImgOssIdList
 * 修改人：        郭旭东
 * 修改时间：      2026-09-04
 * 修改内容：      DataProductOthersEntity 补充 productImgOssIdList 等产品图片字段
 * 修改人：        郭旭东
 * 修改时间：      2026-09-13
 * 修改内容：      声明附件补齐 complianceAndLegal* / dataSource* list 别名；list 过滤后为空时回退单文件；预览按 ossId
 * 修改时间：      2026-09-13
 * 修改内容：      ProductApprovalVO 补充基础支撑平台审核状态 basicSupportApprovalStatus
 * 修改时间：      2026-09-14
 * 修改内容：      currentNodeName 对接字典 current_approval_node_type（列表产品状态）
 * 修改时间：      2026-09-14
 * 修改内容：      列表审核状态改取 basicSupportApprovalStatus（原总流程状态字段）
 * 修改时间：      2026-09-14
 * 修改内容：      查询区审核状态筛选入参改为 basicSupportApprovalStatus
 * 修改时间：      2026-09-16
 * 修改内容：      formatStringListLabel 空值由“-”改为“无”
 * 修改时间：      2026-09-16
 * 修改内容：      formatProductTimeRange / formatAuthorizationUseLabel / 文件名空值改为「无」
 */

// ==================== 审批进度 ====================

/**
 * 审批进度节点（对应后端 WorkflowProgressNode）
 * 用于详情/审批页「审核记录」时间线展示
 */
export interface ProductApprovalProgressNode {
  /** 节点名称 */
  nodeName?: string;
  /** 节点编码 */
  nodeCode?: string;
  /** 节点状态：字典 wf_task_status（pass / waiting / back / cancel ...） */
  status?: string;
  /** 节点状态文案（优先用于时间线标题） */
  statusText?: string;
  /** 办理完成时间 */
  finishTime?: string;
  /** 审批人标识 */
  approver?: string;
  /** 审批人展示名 */
  approverText?: string;
  /** 审批意见 */
  message?: string;
  /** 是否自定义节点 */
  customNode?: boolean;
  [key: string]: unknown;
}

/**
 * 审批进度整体结果（对应后端 WorkflowProgressResult）
 */
export interface ProductApprovalProgress {
  /** 流程实例 ID */
  instanceId?: string;
  /** 流程状态码 */
  flowStatus?: string;
  /** 流程状态文案 */
  flowText?: string;
  /** 进度节点列表（前端时间线会 reverse 后展示） */
  nodes?: ProductApprovalProgressNode[];
}

// ==================== 声明材料 ====================

/**
 * 声明文件实体（对应后端 DataProductOthersEntity）
 * 详情/审批页「声明信息」区块：优先 *OssIdList，兼容单文件字段
 */
/** OSS 附件项（*OssIdList 元素） */
export interface DataProductOssFileItem {
  ossId?: string | number;
  fileName?: string;
  fileUrl?: string;
}

export interface DataProductOthersEntity {
  /** 声明扩展表主键 */
  othersId?: string;
  /** 关联产品 ID */
  prodId?: string;
  /** 委托书文件名 */
  commissionFilename?: string;
  /** 数据样例文件名 */
  dataSampleFilename?: string;
  dataSampleFileName?: string;
  /** 合法合规声明文件名 */
  complianceLegalStatementFilename?: string;
  complianceAndLegalStatementFileName?: string;
  /** 数据源来源声明文件名 */
  datasourceStatementFilename?: string;
  dataSourceStatementFileName?: string;
  /** 安全分级分类文件名 */
  safeLevelFilename?: string;
  safeLevelFileName?: string;
  /** 数据质量/产品价值评估报告文件名 */
  evaluationReportFilename?: string;
  evaluationReportFileName?: string;
  /** 委托书 OSS ID */
  commissionOssId?: string;
  /** 数据样例 OSS ID / 富化字段 / 列表 */
  dataSampleOssId?: string;
  dataSampleOssIdFileName?: string;
  dataSampleOssIdFileUrl?: string;
  dataSampleOssIdList?: DataProductOssFileItem[];
  /** 合法合规声明 OSS ID / 富化字段 / 列表 */
  complianceLegalStatementOssId?: string;
  complianceAndLegalStatementOssId?: string;
  complianceLegalStatementOssIdFileName?: string;
  complianceLegalStatementOssIdFileUrl?: string;
  complianceLegalStatementOssIdList?: DataProductOssFileItem[];
  /** 接口实际返回：complianceAndLegalStatementOssIdList */
  complianceAndLegalStatementOssIdList?: DataProductOssFileItem[];
  /** 数据源来源声明 OSS ID / 富化字段 / 列表 */
  datasourceStatementOssId?: string;
  dataSourceStatementOssId?: string;
  datasourceStatementOssIdFileName?: string;
  datasourceStatementOssIdFileUrl?: string;
  datasourceStatementOssIdList?: DataProductOssFileItem[];
  /** 接口实际返回：dataSourceStatementOssIdList */
  dataSourceStatementOssIdList?: DataProductOssFileItem[];
  /** 安全分级分类 OSS ID / 富化字段 / 列表 */
  safeLevelOssId?: string;
  safeLevelOssIdFileName?: string;
  safeLevelOssIdFileUrl?: string;
  safeLevelOssIdList?: DataProductOssFileItem[];
  /** 评估报告 OSS ID / 富化字段 / 列表 */
  evaluationReportOssId?: string;
  evaluationReportOssIdFileName?: string;
  evaluationReportOssIdFileUrl?: string;
  evaluationReportOssIdList?: DataProductOssFileItem[];
  /** 产品图片 OSS ID / 富化字段 / 列表 */
  productImgOssId?: string;
  productImgOssIdFileName?: string;
  productImgOssIdFileUrl?: string;
  productImgOssIdList?: DataProductOssFileItem[];
  /** 产品图片兼容旧字段 */
  productImg?: string;
  productImgName?: string;
}

/**
 * 解析声明附件列表：优先 *OssIdList（可传多个别名列表）；
 * 列表项过滤后为空时回退单文件；展示用 fileName，预览用 ossId
 */
export const resolveProductOthersFileList = (
  listOrLists?: DataProductOssFileItem[] | Array<DataProductOssFileItem[] | null | undefined> | null,
  fallback?: { ossId?: string | number; fileName?: string; fileUrl?: string }
): DataProductOssFileItem[] => {
  const lists: Array<DataProductOssFileItem[] | null | undefined> = Array.isArray(listOrLists)
    ? Array.isArray(listOrLists[0]) || listOrLists[0] == null
      ? (listOrLists as Array<DataProductOssFileItem[] | null | undefined>)
      : [listOrLists as DataProductOssFileItem[]]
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

// ==================== 详情 / 列表 VO ====================

/**
 * 数据产品登记审核 VO（对应后端 DataProductRegisterVo）
 * 列表行、详情、审批页共用；字段按展示区块分组注释
 */
export interface ProductApprovalVO {
  // ---------- 流程权限 / 节点 ----------
  /** 当前用户是否可审批（列表操作：审批 / 详情） */
  canAudit?: boolean;
  /** 当前用户是否可提交（门户侧） */
  canSubmit?: boolean;
  /** 当前待办任务 ID（审批通过/驳回入参 taskId） */
  currentTaskId?: string;
  /** 当前审核节点（字典 current_approval_node_type，列表「产品状态」） */
  currentNodeName?: string;
  /** 基础支撑平台审核状态（列表「审核状态」，字典 wf_business_status） */
  basicSupportApprovalStatus?: string;
  /** 序号 */
  seqNo?: number;
  /** 审核单号 / 审核单号 */
  approvalNo?: string;
  /** 产品登记审核表主键 recordId（详情/审批路由 id 优先使用） */
  recordId?: string;
  /** 数据产品 ID */
  prodId?: string;

  // ---------- 基础信息 ----------
  /** 数据产品名称 */
  productName?: string;
  /** 数据产品标识码 */
  prodNo?: string;
  /** 产品类型，字典 product_type */
  productType?: string;
  /** 产品标签，字典 product_label */
  productLabel?: string;
  /** 产品图片 OSS ID，多个以英文逗号分隔 */
  productImgOssId?: string;
  /** 产品图片 OSS 翻译列表（@OssFileInfo） */
  productImgOssIdList?: DataProductOssFileItem[];
  /** 产品持有方 / 数据提供方名称 */
  providerName?: string;
  /** 持有方类型（原提供方类型），字典 provider_type */
  dataProviderType?: string;
  /**
   * 审核/登记类型（字典 registration_type）
   * 0-首次登记，1-转让登记，2-变更登记，3-续期登记，4-注销登记
   */
  approvalType?: string;
  /** 登记类型兼容旧字段名，优先取 approvalType */
  registerType?: string;
  /** 登记来源，字典 register_source */
  registerSource?: string;
  /** 行业分类 code（公共行业分类接口回显 / 列表筛选传参） */
  industry?: string;
  /** 行业分类名称（接口若直接返回则作回显兜底） */
  industryCategoryName?: string;
  /** 持有方标识码 */
  identityId?: string;
  /** 创建/提交时间 */
  createTime?: string;
  /** 覆盖时间范围-开始 */
  timeRangeStart?: string;
  /** 覆盖时间范围-结束 */
  timeRangeEnd?: string;
  /** 是否涉及个人信息：1/是、0/否 */
  hasPersonalInfo?: string;
  /** 是否授权使用：0-否、1-是 */
  authorizationUse?: number | string;
  /** 地域分类 / 产品所在地区 */
  productRegion?: string;
  /** 使用限制 */
  useLimit?: string;
  /** 持有方标识码（兼容字段，优先 identityId） */
  holderIdentifier?: string;
  /** 资源简介（数组，详情页逗号拼接回显） */
  resourceAbstractList?: string[] | string;
  /** 选择关联数据（数组，详情页逗号拼接回显） */
  relatedData?: string[] | string;
  /** @deprecated 请使用 relatedData */
  resourceNameList?: string[] | string;
  /** 交付方式，字典 delivery_type */
  deliveryMethod?: string;

  // ---------- 数据概览 ----------
  /** 数据资源标识码（数组或字符串，详情页逗号拼接回显） */
  dataResourceNo?: string[] | string;
  /** 数据主体，字典 data_subject */
  dataSubject?: string;
  /** 数据规模 */
  dataScale?: string;
  /** 更新频率 */
  updateFrequency?: string;
  /** 入参字段列表 */
  inputParams?: Record<string, unknown>[];
  /** 出参字段列表 */
  outputParams?: Record<string, unknown>[];
  /** 声明材料实体 */
  dataProductOthersEntity?: DataProductOthersEntity;

  // ---------- 审批状态 / 进度 ----------
  /**
   * 审批状态（字典 data_product_register_approval）
   * waiting-待审批 / finish-审批通过 / back-审批驳回 / cancel-已撤回
   */
  approvalStatus?: string;
  /** 审批状态兼容旧字段 */
  registerApprovalStatus?: string | number;
  /** 审批进度（时间线） */
  approvalProgress?: ProductApprovalProgress;
  /** 产品描述（部分场景兜底展示） */
  description?: string;
  /** 产品描述配图直链 */
  imageIntroductionOssIdFileUrl?: string;
  /** 提交时间（兼容字段，优先 createTime） */
  submitTime?: string;
}

/** 分页列表接口响应 */
export interface ProductApprovalListResult {
  /** 总条数 */
  total: number;
  /** 当前页数据 */
  rows: ProductApprovalVO[];
  code?: number;
  msg?: string;
}

/** 详情接口响应 */
export interface ProductApprovalDetailResult {
  code?: number;
  msg?: string;
  /** 登记审核详情 */
  data: ProductApprovalVO;
}

// ==================== 查询 / 统计 ====================

/**
 * 列表 / 统计 / 导出查询体
 * 对齐后端筛选字段；列表页行业筛选传 industry = code
 */
export interface ProductApprovalQuery {
  /** 审核单号（模糊） */
  approvalNo?: string;
  /** 数据产品名称（模糊） */
  productName?: string;
  /** 数据产品标识码 */
  prodNo?: string;
  /** 数据持有方 */
  providerName?: string;
  /** 产品类型 */
  productType?: string;
  /** 产品标签，字典 product_label */
  productLabel?: string;
  /** 行业分类 code（公共行业分类接口选项 value） */
  industry?: string;
  /** 行业分类 ID（兼容字段） */
  industryId?: string;
  /** 行业分类名称（兼容字段） */
  industryCategoryName?: string;
  /** 登记来源 */
  registerSource?: string;
  /** 登记类型，对应 VO.approvalType */
  approvalType?: string;
  /** 登记类型兼容旧字段名 */
  registerType?: string;
  /** 审核状态（原总流程状态字段，字典 wf_business_status） */
  basicSupportApprovalStatus?: string;
  /** 审批状态兼容上架查询对象字段名 */
  listApprovalStatus?: string;
  /** 提交时间起（含时分秒，如 yyyy-MM-dd 00:00:00） */
  beginSubmitTime?: string;
  /** 提交时间止（含时分秒，如 yyyy-MM-dd 23:59:59） */
  endSubmitTime?: string;
  /** 时间起（兼容字段） */
  beginTime?: string;
  /** 时间止（兼容字段） */
  endTime?: string;
  /** 页码 */
  pageNum?: number;
  /** 每页条数 */
  pageSize?: number;
  /** 排序列 */
  orderByColumn?: string;
  /** 排序方向 asc / desc */
  isAsc?: string;
}

/**
 * 列表页表单查询模型（前端表单结构，非直接请求体）
 * 含行业级联路径、提交时间区间等 UI 字段
 */
export interface ProductApprovalFormQuery {
  /** 审核单号 */
  approvalNo?: string;
  productName?: string;
  prodNo?: string;
  providerName?: string;
  /** 行业级联选中路径 */
  industryPath?: string[] | null;
  registerType?: string;
  productType?: string;
  registerSource?: string;
  /** 提交时间区间 [开始日, 结束日] */
  submitTime?: string[] | null;
  pageNum?: number;
  pageSize?: number;
}

/**
 * 状态统计（对应后端 DataProductListingStatisticsVo，登记审核复用）
 * 列表顶部 Tab 数量：字典 value 与字段映射为
 * waiting→pendingCount / finish→approvedCount / back→rejectedCount / cancel→withdrawnCount
 */
export interface ProductApprovalStatistics {
  /** 全部数量 */
  totalCount?: number;
  /** 待审批数量（waiting） */
  pendingCount?: number;
  /** 审批通过数量（finish） */
  approvedCount?: number;
  /** 审批驳回数量（back） */
  rejectedCount?: number;
  /** 已撤回数量（cancel） */
  withdrawnCount?: number;
  /** 未上架数量（上架模块复用字段） */
  unlistedCount?: number;
  /** 已下架数量（上架模块复用字段） */
  delistedCount?: number;
}

/** 状态统计接口响应 */
export interface ProductApprovalStatisticsResult {
  code?: number;
  msg?: string;
  data: ProductApprovalStatistics;
}

// ==================== 审批操作 ====================

/**
 * 审批办理入参（对应后端 DataProductListingAuditBo）
 * 通过 / 驳回接口共用；驳回时 message 必填
 */
export interface ProductApprovalAuditBo {
  /** 产品 ID */
  prodId?: string | number;
  /** 审核记录 ID */
  recordId?: string | number;
  /** 当前任务 ID */
  taskId?: string | number;
  /** 审批意见；驳回时必填 */
  message?: string;
}

/** 审批操作（通过/驳回/提交）通用响应 */
export interface ProductApprovalActionResult {
  code?: number;
  msg?: string;
  data?: null;
}

/**
 * 提交登记审批入参（对应后端 DataProductRegisterBo）
 * 门户侧发起登记审批，后台联调备用
 */
export interface ProductApprovalSubmitBo {
  /** 产品 ID（必填） */
  prodId: string | number;
  /** 登记类型 */
  registerType?: string;
}

// ==================== 展示辅助方法 ====================

/**
 * 解析审核状态：优先 approvalStatus，其次 registerApprovalStatus
 * 字典 data_product_register_approval：waiting / finish / back / cancel
 */
export const resolveProductApprovalStatus = (row: ProductApprovalVO) => {
  if (row.approvalStatus != null && row.approvalStatus !== '') {
    return String(row.approvalStatus);
  }
  if (row.registerApprovalStatus != null && row.registerApprovalStatus !== '') {
    return String(row.registerApprovalStatus);
  }
  return '';
};

/**
 * 解析登记类型：优先 approvalType，其次 registerType
 */
export const resolveProductRegisterType = (row: ProductApprovalVO) => {
  return row.approvalType || row.registerType || '';
};

/**
 * 格式化覆盖时间范围：start ~ end；缺一则展示另一端；皆空为「无」
 */
export const formatProductTimeRange = (start?: string, end?: string) => {
  if (!start && !end) {
    return '无';
  }
  if (start && end) {
    return `${start} ~ ${end}`;
  }
  return start || end || '无';
};

/**
 * 授权使用回显：1→是，0→否，空→「无」
 */
export const formatAuthorizationUseLabel = (value?: number | string | null) => {
  if (value == null || value === '') {
    return '无';
  }
  const key = String(value);
  if (key === '1') return '是';
  if (key === '0') return '否';
  return key;
};

/**
 * 字符串数组字段回显（资源简介 resourceAbstractList、关联数据 relatedData、数据资源标识码 dataResourceNo 等）
 * 数组用英文逗号拼接；空为「无」
 */
export const formatStringListLabel = (value?: string[] | string | null) => {
  if (value == null || value === '') {
    return '无';
  }
  if (Array.isArray(value)) {
    return value.filter(Boolean).join(',') || '无';
  }
  return String(value);
};

/**
 * 规范化入参/出参表格行
 * 兼容 fieldName/name/paramName、fieldType/type/dataType 等字段别名
 */
export const normalizeProductParamRows = (params?: Record<string, unknown>[]) => {
  if (!Array.isArray(params)) {
    return [];
  }
  return params.map((item) => ({
    fieldName: String(item.fieldName ?? item.name ?? item.paramName ?? '无'),
    fieldType: String(item.fieldType ?? item.type ?? item.dataType ?? '无')
  }));
};

/**
 * 规范化审批记录时间线数据
 * 节点倒序；映射 operateType / operator / operateTime / message
 */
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

/**
 * 从文件 URL 截取文件名（去掉 query）；空为「无」
 */
export const getProductApprovalFileName = (url?: string) => {
  if (!url) {
    return '无';
  }
  const normalized = url.split('?')[0];
  const segments = normalized.split('/');
  return segments[segments.length - 1] || url;
};

// ==================== 批量审批 ====================

/**
 * 数据产品登记审核批量审批参数（对应后端 DataProductRegisterBatchAuditBo）
 */
export interface ProductRegisterBatchAuditBo {
  /** 审核记录ID列表 */
  recordIds: (number | string)[];
  /** 是否同意；true 为通过，false 为驳回 */
  approved: boolean;
  /** 审批意见 */
  message?: string;
  /** 是否允许公示 */
  allowPublicity?: number;
  /** 公示天数 */
  publicityDays?: number;
}
