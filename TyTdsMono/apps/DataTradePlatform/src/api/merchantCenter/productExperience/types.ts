/** 体验产品管理分页查询参数。 */
export interface DataProductExperienceQuery {
  /** 数据产品名称 */
  productName?: string;
  /** 产品标签，字典 product_label */
  productLabel?: string;
  /** 产品类型 */
  productType?: string;
  /** 数据产品提供方名称 */
  providerName?: string;
  /** 体验状态 */
  experienceStatus?: string;
  /** 更新时间起始值 */
  beginUpdateTime?: string;
  /** 更新时间结束值 */
  endUpdateTime?: string;
  /** 分页大小 */
  pageSize?: number;
  /** 当前页数 */
  pageNum?: number;
  /** 排序列 */
  orderByColumn?: string;
  /** 排序方向：desc 或 asc */
  isAsc?: string;
}

/** 体验产品图片 OSS 文件。 */
export interface DataProductExperienceOssFileVo {
  /** OSS 文件 ID */
  ossId?: string | number;
  /** 文件名 */
  fileName?: string;
  /** 文件访问地址 */
  fileUrl?: string;
}

/** 产品声明材料。 */
export interface DataProductDeclarationVo {
  /** 产品图片 OSS 翻译列表 */
  productImgOssIdList?: DataProductExperienceOssFileVo[];
  /** 数据样例附件 OSS ID */
  dataSample?: string;
  /** 数据样例附件文件名 */
  dataSampleFileName?: string;
  /** 数据样例附件文件 URL */
  dataSampleFileUrl?: string;
  /** 数据样例附件翻译列表 */
  dataSampleList?: DataProductExperienceOssFileVo[];
  /** 合法合规声明附件 OSS ID */
  complianceStatement?: string;
  /** 合法合规声明附件文件名 */
  complianceStatementFileName?: string;
  /** 合法合规声明附件文件 URL */
  complianceStatementFileUrl?: string;
  /** 合法合规声明附件翻译列表 */
  complianceStatementList?: DataProductExperienceOssFileVo[];
  /** 数据来源声明附件 OSS ID */
  dataSourceStatement?: string;
  /** 数据来源声明附件文件名 */
  dataSourceStatementFileName?: string;
  /** 数据来源声明附件文件 URL */
  dataSourceStatementFileUrl?: string;
  /** 数据来源声明附件翻译列表 */
  dataSourceStatementList?: DataProductExperienceOssFileVo[];
  /** 安全分级分类附件 OSS ID */
  securityClassification?: string;
  /** 安全分级分类附件文件名 */
  securityClassificationFileName?: string;
  /** 安全分级分类附件文件 URL */
  securityClassificationFileUrl?: string;
  /** 安全分级分类附件翻译列表 */
  securityClassificationList?: DataProductExperienceOssFileVo[];
  /** 数据质量及产品价值评估报告附件 OSS ID */
  qualityAssessmentReport?: string;
  /** 数据质量及产品价值评估报告附件文件名 */
  qualityAssessmentReportFileName?: string;
  /** 数据质量及产品价值评估报告附件文件 URL */
  qualityAssessmentReportFileUrl?: string;
  /** 数据质量及产品价值评估报告附件翻译列表 */
  qualityAssessmentReportList?: DataProductExperienceOssFileVo[];
}

/** 工作流审批节点。 */
export interface WorkflowProgressNode {
  /** 节点名称 */
  nodeName?: string;
  /** 节点编码 */
  nodeCode?: string;
  /** 节点状态 */
  status?: string;
  /** 节点状态展示文案 */
  statusText?: string;
  /** 完成或处理时间 */
  finishTime?: string;
  /** 审批人用户 ID */
  approver?: string;
  /** 审批人展示文案 */
  approverText?: string;
  /** 审批意见 */
  message?: string;
  /** 是否业务自定义节点 */
  customNode?: boolean;
}

/** 工作流审批进度。 */
export interface WorkflowProgressResult {
  /** 流程实例 ID */
  instanceId?: number;
  /** 流程或业务整体状态 */
  flowStatus?: string;
  /** 流程或业务整体状态文案 */
  flowText?: string;
  /** 工作流节点列表 */
  nodes?: WorkflowProgressNode[];
}

/** 体验产品列表和详情记录。 */
export interface DataProductExperienceVo extends Record<string, unknown> {
  /** 体验配置 ID */
  experienceId?: number;
  /** 数据产品 ID */
  prodId?: string | number;
  /** 数据产品名称 */
  productName?: string;
  /** 产品标签，字典 product_label */
  productLabel?: string;
  /** 数据产品标识码 */
  prodNo?: string;
  /** 产品类型 */
  productType?: string;
  /** 行业分类名称 */
  industry?: string;
  /** 数据覆盖开始时间 */
  timeRangeStart?: string;
  /** 数据覆盖结束时间 */
  timeRangeEnd?: string;
  /** 是否涉及个人信息 */
  personalInformation?: string;
  /** 是否授权使用：1 是，0 否 */
  authorize?: number;
  /** 使用限制 */
  limitations?: string;
  /** 产品所在地区 */
  productRegion?: string;
  /** 产品首次上架时间 */
  listTime?: string;
  /** 产品简介 */
  description?: string;
  /** 产品描述配图直链 */
  imageIntroductionOssIdFileUrl?: string;
  /** 数据产品提供方名称 */
  providerName?: string;
  /** 提供方类型名称 */
  providerType?: string;
  /** 持有方标识码 */
  identityId?: string;
  /** 产品声明材料 */
  declarationInfo?: DataProductDeclarationVo;
  /** 关联数据资源名称 */
  relatedDataResource?: string;
  /** 数据资源标识码 */
  dataResourceId?: string;
  /** 数据主体名称 */
  dataSubject?: string;
  /** 数据规模 */
  dataSize?: number;
  /** 数据规模单位 */
  dataSizeUnit?: string;
  /** 更新频率 */
  updateFrequency?: number;
  /** 更新频率单位 */
  updateFrequencyUnit?: string;
  /** 交付方式 */
  deliveryMethod?: string;
  /** 计价方式 */
  pricingWay?: string;
  /** 计价单位 */
  pricingUnit?: string;
  /** 单价 */
  pricingAmount?: number;
  /** 交付方式说明附件 OSS ID */
  deliveryMethodFile?: string;
  /** 交付方式说明文件列表 */
  deliveryMethodFileList?: DataProductExperienceOssFileVo[];
  /** 单个用户允许体验次数 */
  experienceLimit?: number;
  /** 收费类型 */
  chargeType?: string;
  /** 收费类型名称 */
  chargeTypeName?: string;
  /** 单次体验价格 */
  experiencePrice?: number;
  /** 体验产品上架时间 */
  listingTime?: string;
  /** 累计体验次数 */
  experienceCount?: number;
  /** 产品平均评分 */
  rating?: string | number;
  /** 体验状态 */
  experienceStatus?: string;
  /** 是否显示上架按钮 */
  canOnline?: boolean;
  /** 是否显示更新按钮 */
  canUpdate?: boolean;
  /** 是否显示下架按钮 */
  canOffline?: boolean;
  /** 最后更新时间 */
  updateTime?: string;
  /** 最近一次体验申请的审批节点记录 */
  approvalProgress?: WorkflowProgressResult;
  /** 历次体验申请的审批节点记录 */
  approvalRecords?: WorkflowProgressResult[];
}

/** 体验产品上架或更新提交参数。 */
export interface DataProductExperienceConfigBo {
  /** 数据产品主表 ID */
  prodId: string | number;
  /** 单个用户允许体验的次数 */
  experienceLimit: number;
  /** 收费类型：FREE-免费，PAID-收费 */
  chargeType: string;
  /** 单次体验价格，免费时按 0 处理 */
  experiencePrice?: number;
  /** 体验产品上架时间 */
  listingTime?: string;
  /** 上架说明或变更说明 */
  operationDescription?: string;
}

/** 分页响应。 */
export interface TableDataInfo<T> {
  /** 总记录数 */
  total?: number;
  /** 列表数据 */
  rows?: T[];
  /** 消息状态码 */
  code?: number;
  /** 消息内容 */
  msg?: string;
}

/** 通用响应。 */
export interface R<T> {
  /** 消息状态码 */
  code?: number;
  /** 消息内容 */
  msg?: string;
  /** 数据对象 */
  data?: T;
}
