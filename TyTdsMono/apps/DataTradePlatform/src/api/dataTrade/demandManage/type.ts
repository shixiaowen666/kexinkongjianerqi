/*
 * 标题：      demandManage/type.ts
 * 功能：      平台侧需求管理 API 类型定义
 * 说明：      定义需求列表、详情、匹配数商、响应方案等接口入参与出参结构
 * 当前版本：   1.0
 * 创建信息：   Created by anran on 2026-07-24
 * 修改记录：
 */
export interface PlatformAdminDemandListQuery {
  /** 需求编号 */
  demandNo?: string;
  /** 行业分类ID */
  industryCatId?: string;
  /** 需求标题 */
  demandTitle?: string;
  /** 产品类型 */
  productType?: string;
  /** 需求状态 */
  demandStatus?: string | number;
  /** 创建开始时间 */
  startTime?: string;
  /** 创建结束时间 */
  endTime?: string;
  /** 需求方名称 */
  demandRequesterName?: string;
  /** 分页大小 */
  pageSize?: number;
  /** 当前页码 */
  pageNum?: number;
  /** 排序字段 */
  orderByColumn?: string;
  /** 排序方向：desc/asc */
  isAsc?: 'desc' | 'asc';
}

export interface PlatformAdminDemandListItem {
  /** 需求ID */
  demandId?: number;
  /** 响应ID */
  responseId?: number;
  /** 响应编号 */
  demandResNo?: string;
  /** 流程任务ID */
  flowTaskId?: number;
  /** 需求标题 */
  demandTitle?: string;
  /** 需求类型 */
  demandType?: string;
  /** 产品类型 */
  productType?: string;
  /** 行业分类ID */
  industryCatId?: string;
  /** 需求截止时间 */
  demandDeadline?: string;
  /** 需求状态 */
  demandStatus?: string | number;
  /** 需求编号 */
  demandNo?: string;
  /** 需求方名称 */
  demandRequesterName?: string;
  /** 浏览量 */
  viewCount?: number;
  /** 响应数量 */
  responseCount?: number;
  /** 创建时间 */
  createTime?: string;
  /** 关联订单号 */
  orderNo?: string;
}

export interface AvailableSupplierListQuery {
  /** 需求ID */
  demandId: number | string;
  /** 分页大小 */
  pageSize?: number;
  /** 当前页码 */
  pageNum?: number;
  /** 排序字段 */
  orderByColumn?: string;
  /** 排序方向：desc/asc */
  isAsc?: 'desc' | 'asc';
  /** 主体名称（搜索关键字） */
  orgName?: string;
  /** 主体类型：0-个人，1-法人或其他组织，2-其他 */
  personOrCompany?: string | number;
}

export interface AvailableSupplierListItem {
  /** 用户ID */
  userId?: number | string;
  /** 数商编码 */
  supplierCode?: string;
  /** 主体名称 */
  orgName?: string;
  /** 统一社会信用代码 */
  creditCode?: string;
  /** 主体类型名称 */
  subjectTypeName?: string;
  /** 标签集合 */
  tags?: string[];
  /** 联系人 */
  contactName?: string;
  /** 联系电话 */
  contactPhone?: string;
  /** 入驻时间 */
  settleTime?: string;
  /** 用户类型 */
  userType?: string;
  /** 昵称 */
  nickName?: string;
  /** 用户名 */
  userName?: string;
  /** 邮箱 */
  email?: string;
  /** 头像 */
  avatar?: number | string;
  /** 手机号 */
  phone?: string;
  /** 注册类型 */
  enrollType?: string;
  /** 主体类型：0-个人，1-法人或其他组织，2-法人或其他组织的经办人 */
  personOrCompany?: string;
  [key: string]: any;
}

export interface SubmitDemandPlanPayload {
  /** 响应ID */
  responseId: number | string;
  /** 关联产品ID */
  prodId: number | string;
  /** 方案描述 */
  solutionDesc: string;
  /** 流程任务ID */
  flowTaskId?: number | string;
}

export interface SubmitDemandResponsePayload {
  /** 需求ID */
  demandId: number | string;
  /** 公司名称 */
  companyName: string;
  /** 联系人 */
  contactName: string;
  /** 联系电话 */
  contactPhone: string;
  /** 报价金额 */
  quotePrice: number | string;
  /** 方案描述 */
  solutionDesc: string;
  /** 补充说明 */
  supplementDesc?: string;
  /** 响应类型 */
  responseType?: string;
}

export interface SupplierProductOptionVO {
  /** 产品主键（submitPlan 的 prodId） */
  prodId?: number | string;
  /** 产品名称（下拉展示） */
  productName?: string;
}

/** 需求承接关联数字产品详情 */
export interface ProductManageDetailVo {
  /** 授权使用标识 */
  authorize?: number;
  /** 合规声明文件 */
  complianceStatement?: string;
  /** 数据资源ID */
  dataResourceId?: string;
  /** 数据样例文件 */
  dataSample?: string;
  /** 数据规模 */
  dataSize?: number;
  /** 数据规模单位 */
  dataSizeUnit?: string;
  /** 数据来源声明 */
  dataSourceStatement?: string;
  /** 数据主体 */
  dataSubject?: string;
  /** 交付方式 */
  deliveryMethod?: string;
  /** 交付材料 */
  deliveryMethodFile?: string;
  /** 产品描述 */
  description?: string;
  /** 标识码 */
  identityId?: string;
  /** 行业分类 */
  industry?: string;
  /** 使用限制 */
  limitations?: string;
  /** 上架时间 */
  listTime?: string;
  /** 是否涉及个人信息 */
  personalInformation?: string;
  /** 定价金额 */
  pricingAmount?: number;
  /** 定价单位 */
  pricingUnit?: string;
  /** 定价方式 */
  pricingWay?: string;
  /** 产品编号 */
  prodNo?: string;
  /** 产品名称 */
  productName?: string;
  /** 地域分类 */
  productRegion?: string;
  /** 产品类型 */
  productType?: string;
  /** 提供方名称 */
  providerName?: string;
  /** 提供方类型 */
  providerType?: string;
  /** 质量评估报告 */
  qualityAssessmentReport?: string;
  /** 关联数据资源 */
  relatedDataResource?: string;
  /** 安全分级分类 */
  securityClassification?: string;
  /** 覆盖结束时间 */
  timeRangeEnd?: string;
  /** 覆盖开始时间 */
  timeRangeStart?: string;
  /** 更新频率 */
  updateFrequency?: number;
  /** 更新频率单位 */
  updateFrequencyUnit?: string;
  /** 更新时间 */
  updateTime?: string;
  [property: string]: any;
}

export interface ProductManageDetailResponse {
  code?: number;
  data?: ProductManageDetailVo;
  msg?: string;
  [property: string]: any;
}

export interface PlatformAdminDemandListResponse {
  total: number;
  rows: PlatformAdminDemandListItem[];
}

export interface AvailableSupplierListResponse {
  /** 总记录数 */
  total: number;
  /** 数商列表 */
  rows: AvailableSupplierListItem[];
}

export interface AdminMatchSupplierQuery {
  /** 需求ID */
  demandId: number | string;
  /** 已选数商用户ID集合 */
  supplierUserIds: Array<number | string>;
}

export interface AuditMatchSupplierPayload {
  /** 审核结果：pass-通过，back-驳回 */
  auditResult: 'pass' | 'back';
  /** 审核备注 */
  remark?: string;
  /** 承接评估 */
  acceptEvaluate?: string;
  /** 公司名称 */
  companyName?: string;
  /** 联系人 */
  contactName?: string;
  /** 联系电话 */
  contactPhone?: string;
  /** 报价金额 */
  quotePrice?: number;
  /** 方案描述 */
  solutionDesc?: string;
  /** 补充说明 */
  supplementDesc?: string;
}

export interface DemandDetailFileVO {
  /** 文件ID */
  fileId?: number;
  /** 需求ID */
  demandId?: number;
  /** 文件地址 */
  fileUrl?: string;
  /** OSS文件ID */
  ossId?: number;
  /** 原始文件名 */
  originalName?: string;
  /** 文件名称 */
  fileName?: string;
  /** 文件后缀 */
  fileSuffix?: string;
  /** 文件大小 */
  fileSize?: number;
}

export interface DemandDetailResponseVO {
  /** 响应ID */
  responseId?: number;
  /** 响应类型：1-主动响应，2-平台推送 */
  responseType?: number | string;
  /** 关联产品ID */
  prodId?: number | string;
  /** 产品ID */
  productId?: number | string;
  /** 公司名称 */
  companyName?: string;
  /** 联系人 */
  contactName?: string;
  /** 响应提供方名称 */
  responseProviderName?: string;
  /** 数商名称 */
  merchantName?: string;
  /** 承接方名称 */
  undertakerName?: string;
  /** 创建时间 */
  createTime?: string;
  /** 承接评估 */
  acceptEvaluate?: string;
  /** 响应时间 */
  responseTime?: string;
  /** 承接时间 */
  undertakeTime?: string;
  /** 接受时间 */
  acceptTime?: string;
  /** 补充说明 */
  supplementDesc?: string;
  /** 响应备注 */
  responseRemark?: string;
  /** 承接备注 */
  undertakeRemark?: string;
  /** 接受备注 */
  acceptRemark?: string;
  /** 方案描述 */
  solutionDesc?: string;
  /** 方案描述别名字段 */
  planDesc?: string;
  /** 关联数字产品 */
  associatedDigitalProduct?: RemoteDataProduct;
  /** 产品名称 */
  productName?: string;
  /** 关联产品名称 */
  relProductName?: string;
  /** 产品描述 */
  productDesc?: string;
  /** 审核状态 */
  auditStatus?: string | number;
  /** 页面审核结果 */
  auditResult?: string;
  /** 审核结论 */
  auditOpinion?: string;
  /** 审核时间 */
  auditTime?: string;
  /** 审核意见 */
  auditRemark?: string;
  /** 需求方确认结果 */
  buyerResult?: string;
  /** 需求方确认意见 */
  buyerOpinion?: string;
  /** 需求方操作时间 */
  buyerOperateTime?: string;
  /** 响应状态名称 */
  responseStatusName?: string;
}

export interface PlatformAdminDemandDetailResponse {
  /** 需求ID */
  demandId?: number;
  /** 需求编号 */
  demandNo?: string;
  /** 需求标题 */
  demandTitle?: string;
  /** 需求类型 */
  demandType?: string;
  /** 产品类型 */
  productType?: string;
  /** 行业分类名称 */
  industryCatName?: string;
  /** 行业分类ID */
  industryCatId?: string | number;
  /** 优先级 */
  demandPriority?: number;
  /** 预算下限 */
  demandBudgetMin?: number;
  /** 预算上限 */
  demandBudgetMax?: number;
  /** 需求概述 */
  demandOverview?: string;
  /** 需求背景 */
  demandBackground?: string;
  /** 需求描述 */
  demandDescribe?: string;
  /** 需求截止时间 */
  demandDeadline?: string;
  /** 是否涉及个人信息 */
  demandPersonPrivacy?: number;
  /** 交付方式 */
  demandPrivateWay?: number;
  /** 数据开始时间 */
  demandDataStart?: string;
  /** 数据结束时间 */
  demandDataEnd?: string;
  /** 更新周期 */
  demandUpdatePeriod?: string;
  /** 需求限制信息 */
  demandLimitInto?: string;
  /** 其他备注 */
  demandOther?: string;
  /** 需求方名称 */
  demandRequesterName?: string;
  /** 联系人 */
  demandContactName?: string;
  /** 联系电话 */
  demandContactPhone?: string;
  /** 联系邮箱 */
  demandContactEmail?: string;
  /** 联系地址 */
  demandContactAddress?: string;
  /** 需求状态 */
  demandStatus?: number;
  /** 浏览量 */
  viewCount?: number;
  /** 响应数 */
  responseCount?: number;
  /** 创建时间 */
  createTime?: string;
  /** 附件列表 */
  fileList?: DemandDetailFileVO[];
  /** 响应列表 */
  responseList?: DemandDetailResponseVO[];
}

/**
 * 管理方下架需求路径参数
 */
export interface AdminDownDemandPathParams {
  /** 需求ID */
  demandId: number | string;
}

/**
 * 关联数字产品
 * RemoteDataProduct
 */
export interface RemoteDataProduct {
  /**
   * 收费类型：FREE-免费，PAID-收费。
   */
  chargeType?: string;
  /**
   * 数据提供方
   */
  dataProvider?: string;
  /**
   * 数据提供方身份标识
   */
  dataProviderIdentifier?: string;
  /**
   * 数据类型
   */
  dataType?: string;
  /**
   * 交付方式：01-文件传输、02-数据流传输、03-API传输。
   */
  deliveryMethod?: string;
  /**
   * 描述
   */
  description?: string;
  /**
   * 累计体验次数。
   */
  experienceCount?: number;
  /**
   * 单次体验价格。
   */
  experiencePrice?: number;
  /**
   * 体验状态。
   */
  experienceStatus?: string;
  /**
   * 行业code
   */
  industryCode?: string;
  /**
   * 行业名称
   */
  industryName?: string;
  /**
   * 推荐标识 1推荐  0未推荐
   */
  isEndorse?: string;
  /**
   * 推荐时间
   */
  isEndorseTime?: string;
  /**
   * 状态
   */
  listStatus?: string;
  /**
   * 上架时间
   */
  listTime?: string;
  /**
   * 业务节点 ID
   */
  nodeId?: string;
  /**
   * 价格
   */
  price?: number;
  /**
   * 计价单位，参考《数据产品描述规范》
   */
  pricingUnit?: string;
  /**
   * 计价方式
   */
  pricingWay?: string;
  /**
   * 产品描述
   */
  productDesc?: string;
  /**
   * 产品id
   */
  productId?: number;
  /**
   * 产品名称
   */
  productName?: string;
  /**
   * 产品编号
   */
  productNo?: string;
  /**
   * 产品地域分类（省/市/区）
   */
  productRegion?: string;
  /**
   * 产品类型：01-数据集、02-API产品、03-数据应用、04-数据报告、05-其他。
   */
  productType?: string;
  /**
   * 所属专区
   */
  sourceCategory?: string;
  /**
   * 数据覆盖结束时间，由 timeRange 拆分得到。
   */
  timeRangeEnd?: string;
  /**
   * 数据覆盖开始时间，由 timeRange 拆分得到。
   */
  timeRangeStart?: string;
  [property: string]: any;
}
