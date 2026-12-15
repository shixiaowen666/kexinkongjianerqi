/*
 * 标题：      demandManage/types.ts
 * 功能：      需求管理 API 类型定义
 * 说明：      买方侧需求、响应方案、订购页等接口类型定义
 * 当前版本：   1.1
 * 创建信息：   Created by Copilot on 2026-07-16
 * 修改记录：
 * 修改人：      anran
 *   - 2026-07-24：补充字段注释说明
 * 修改人：      吴威振
 *   - 2026-09-15：RemoteDataProductDetail 对齐门户产品详情字段（OssId、dataSubject 等）
 */

/** 需求列表行 */
export interface DemandRow {
  /** 需求ID */
  demandId: number;
  /** 需求标题 */
  demandTitle: string;
  /** 需求类型 */
  demandType: string;
  /** 产品类型 */
  productType: string;
  /** 行业分类ID */
  industryCatId: string;
  /** 行业分类名称 */
  industryCatName?: string;
  /** 需求截止时间 */
  demandDeadline: string;
  /** 需求状态 */
  demandStatus: number;
  /** 需求编号 */
  demandNo: string;
  /** 需求方名称 */
  demandRequesterName: string;
  /** 浏览量 */
  viewCount: number;
  /** 响应数量 */
  responseCount: number;
  /** 已完成响应数量 */
  finishResponseNum?: number;
  /** 是否允许上架：1 是，其他值否 */
  upStatus?: number;
  /** 是否允许下架：1 是，其他值否 */
  downStatus?: number;
  /** 创建时间 */
  createTime: string;
  /** 关联订单号 */
  orderNo: string;
  /** 关联订单ID */
  orderId?: number | string;
  /** 响应列表 */
  responseList?: DemandResponse[];
}

/** 需求列表响应 */
export interface DemandListResult {
  total: number;
  rows: DemandRow[];
  code: number;
  msg: string;
}

/** 需求详情 */
export interface DemandDetail {
  /** 需求ID */
  demandId: number;
  /** 需求编号 */
  demandNo: string;
  /** 需求标题 */
  demandTitle: string;
  /** 需求类型 */
  demandType: string;
  /** 产品类型 */
  productType: string;
  /** 行业分类ID */
  industryCatId?: string | number;
  /** 行业分类名称 */
  industryCatName: string;
  /** 优先级 */
  demandPriority: number;
  /** 预算下限 */
  demandBudgetMin: number;
  /** 预算上限 */
  demandBudgetMax: number;
  /** 需求概述 */
  demandOverview: string;
  /** 需求背景 */
  demandBackground: string;
  /** 需求描述 */
  demandDescribe: string;
  /** 需求截止时间 */
  demandDeadline: string;
  /** 是否涉及个人信息 */
  demandPersonPrivacy: number;
  /** 交付方式 */
  demandPrivateWay: number;
  /** 数据开始时间 */
  demandDataStart: string;
  /** 数据结束时间 */
  demandDataEnd: string;
  /** 更新周期 */
  demandUpdatePeriod: string;
  /** 需求限制信息 */
  demandLimitInto: string;
  /** 其他备注 */
  demandOther: string;
  /** 需求方名称 */
  demandRequesterName: string;
  /** 联系人 */
  demandContactName: string;
  /** 联系电话 */
  demandContactPhone: string;
  /** 联系邮箱 */
  demandContactEmail: string;
  /** 联系地址 */
  demandContactAddress: string;
  /** 需求状态 */
  demandStatus: number;
  /** 浏览量 */
  viewCount: number;
  /** 响应数量 */
  responseCount: number;
  /** 创建时间 */
  createTime: string;
  /** 附件列表 */
  fileList: DemandFile[];
  /** 响应列表 */
  responseList: DemandResponse[];
  /** 审核结果 */
  auditResult: string;
  /** 审核意见 */
  auditOpinion: string;
  /** 审核人ID */
  auditUserId: number;
  /** 审核时间 */
  auditTime: string;
  /** 买方处理结果 */
  buyerResult: string;
  /** 买方处理意见 */
  buyerOpinion: string;
  /** 买方操作时间 */
  buyerOperateTime: string;
  /** 响应状态名称 */
  responseStatusName?: string;
}

/** 需求附件 */
export interface DemandFile {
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
  /** 文件名 */
  fileName?: string;
  /** 文件后缀 */
  fileSuffix?: string;
  /** 文件大小 */
  fileSize?: number;
}

export interface DemandFileInfoDTO {
  /** OSS文件ID */
  ossId?: number | string;
  /** 文件地址 */
  fileUrl?: string;
  /** 原始文件名 */
  originalName?: string;
  /** 文件名 */
  fileName?: string;
  /** 文件后缀 */
  fileSuffix?: string;
  /** 文件大小 */
  fileSize?: number;
}

export interface DemandSavePayload {
  /** 需求ID，编辑时传 */
  demandId?: number | string;
  /** 行业分类ID */
  industryCatId: number | string;
  /** 需求标题 */
  demandTitle: string;
  /** 需求类型 */
  demandType: string;
  /** 产品类型 */
  productType: string;
  /** 需求优先级 */
  demandPriority: number;
  /** 预算下限 */
  demandBudgetMin: number | string;
  /** 预算上限 */
  demandBudgetMax: number | string;
  /** 需求概述 */
  demandOverview: string;
  /** 需求背景 */
  demandBackground: string;
  /** 需求描述 */
  demandDescribe: string;
  /** 需求截止时间 */
  demandDeadline: string;
  /** 是否涉及个人信息 */
  demandPersonPrivacy: number;
  /** 交付方式 */
  demandPrivateWay: number | string;
  /** 数据开始时间 */
  demandDataStart: string;
  /** 数据结束时间 */
  demandDataEnd: string;
  /** 更新周期 */
  demandUpdatePeriod: string;
  /** 需求限制信息 */
  demandLimitInto?: string;
  /** 其他备注 */
  demandOther?: string;
  /** 需求方名称 */
  demandRequesterName: string;
  /** 联系人 */
  demandContactName: string;
  /** 联系电话 */
  demandContactPhone: string;
  /** 联系邮箱 */
  demandContactEmail?: string;
  /** 联系地址 */
  demandContactAddress?: string;
  /** 发布来源 */
  publishSource?: number;
  /** 附件列表 */
  fileList?: DemandFileInfoDTO[];
}

export interface BuyerConfirmResponsePayload {
  /** 响应ID */
  responseId: number | string;
  /** 买方处理结果：confirm-确认，reject-驳回 */
  buyerResult: 'confirm' | 'reject';
  /** 买方处理意见 */
  buyerOpinion?: string;
}

export interface DemandOrderableResponseVO {
  /** 响应ID */
  responseId?: number | string;
  /** 需求ID */
  demandId?: number | string;
  /** 响应编号 */
  demandResNo?: string;
  /** 产品ID */
  productId?: number | string;
  /** 产品名称 */
  productName?: string;
  /** 公司名称 */
  companyName?: string;
  /** 报价金额 */
  quotePrice?: number | string;
  /** 标签名称 */
  tabLabel?: string;
}

export interface DemandOrderConnectorOptionVO {
  /** 连接器ID */
  connectorId?: number | string;
  /** 连接器名称 */
  connectorName?: string;
  /** 标识ID */
  identityId?: string;
  /** 运行状态 */
  runningStatus?: number;
  /** 状态描述 */
  status?: string;
}

export interface RemoteDataProductDetail {
  /** 是否授权使用（与门户一致） */
  authorization?: number | string | boolean;
  /** 覆盖结束时间 */
  coverageEndTime?: string;
  /** 覆盖开始时间 */
  coverageStartTime?: string;
  /** 数据提供方 */
  dataProvider?: string;
  /** 提供方标识 */
  dataProviderIdentifier?: string;
  /** 提供方Logo */
  dataProviderLogo?: string;
  /** 提供方类型 */
  dataProviderType?: string;
  /** 数据质量报告 ossId */
  dataQualityFileOssId?: string | number;
  dataQualityFileOssIdFileName?: string;
  dataQualityFileOssIdFileUrl?: string;
  /** 数据规模 */
  dataSize?: number | string;
  /** 数据规模单位（字典 data_size_unit） */
  dataSizeUnit?: string;
  /** 数据主体（字典 data_subject） */
  dataSubject?: string;
  /** 数据来源声明 ossId */
  dataSourceFileOssId?: string | number;
  dataSourceFileOssIdFileName?: string;
  dataSourceFileOssIdFileUrl?: string;
  /** 交付方式 */
  deliveryMethod?: string;
  /** 交付方式说明文件 */
  deliveryMethodDescriptionFileOssId?: string | number;
  deliveryMethodDescriptionFileOssIdFileName?: string;
  deliveryMethodDescriptionFileOssIdFileUrl?: string;
  /** 描述 */
  desc?: string;
  /** 产品ID */
  id?: number;
  /** 标识码 */
  identifier?: string;
  /** 行业分类 */
  industry?: string;
  /** 合法合规声明 ossId */
  legalComplianceFileOssId?: string | number;
  legalComplianceFileOssIdFileName?: string;
  legalComplianceFileOssIdFileUrl?: string;
  /** 上架时间 */
  listTime?: string;
  /** 产品名称 */
  name?: string;
  /** 是否涉及个人隐私 */
  personalInformation?: string;
  /** 价格 */
  price?: number;
  /** 计价方式 */
  pricingWay?: string | number;
  /** 计价单位 */
  pricingUnit?: string;
  /** 地域分类 */
  region?: string;
  /** 关联数据资源名称 */
  resourceName?: string;
  /** 数据资源标识码 */
  resourceIdentifier?: string;
  /** 数据样例 ossId */
  sampleFileOssId?: string | number;
  sampleFileOssIdFileName?: string;
  sampleFileOssIdFileUrl?: string;
  /** 安全分级分类 ossId */
  securityLevelFileOssId?: string | number;
  securityLevelFileOssIdFileName?: string;
  securityLevelFileOssIdFileUrl?: string;
  /** 产品类型 */
  type?: string;
  /** 更新频率展示文案（与门户一致） */
  updateFrequencyDesc?: string;
  /** 更新时间 */
  updateTime?: string;
  /** 使用限制 */
  usageLimit?: string;
}

export interface ProductCommentVO {
  /** 评论ID */
  id?: string | number;
  /** 评分 */
  grade?: number;
  /** 评分描述 */
  gradeDesc?: string;
  /** 用户ID */
  userId?: string | number;
  /** 用户名 */
  userName?: string;
  /** 头像 */
  avatar?: string | null;
  /** 评论内容 */
  content?: string;
  /** 评论时间 */
  commentTime?: string;
}

export interface DemandOrderPrepareVO {
  /** 需求ID */
  demandId?: number | string;
  /** 响应ID */
  responseId?: number | string;
  /** 报价金额 */
  quotePrice?: number | string;
  /** 产品ID */
  productId?: number | string;
  /** 产品名称 */
  productName?: string;
  /** 产品类型名称 */
  productTypeName?: string;
  /** 数据提供方 */
  dataProvider?: string;
  /** 交付方式 */
  deliveryMethod?: string;
  /** 更新频率文本 */
  updateFrequencyText?: string;
  /** 计价方式 */
  pricingWay?: string;
  /** 单价 */
  unitPrice?: number | string;
  /** 买方可选连接器 */
  buyerConnectors?: DemandOrderConnectorOptionVO[];
  /** 产品评论列表 */
  productComments?: ProductCommentVO[];
  /** 产品详情 */
  productDetail?: RemoteDataProductDetail;
}

export interface OrderDemandPayload {
  /** 需求ID（需求订购） */
  demandId?: number | string;
  /** 响应ID（需求订购） */
  responseId?: number | string;
  /** 产品ID（收藏订购） */
  productId?: number | string;
  /** 订单总金额 */
  totalAmount: number;
  /** 使用目的及方式 */
  usage: string;
  /** 行业分类编码 */
  industryCatCode: string;
  /** 行业分类名称 */
  industryCatName: string;
  /** 买方连接器标识 */
  buyerConnNo: string;
  /** 是否已阅读协议 */
  isRead: boolean;
  /** 购买数量 */
  quantity: number;
  /** 订单类型：1-普通订购（与门户一致） */
  orderType: string;
}

/** 需求响应记录 */
export interface DemandResponse {
  /**
   * 承接评估
   */
  acceptEvaluate?: string;
  /**
   * 关联数字产品
   */
  associatedDigitalProduct?: RemoteDataProduct;
  /**
   * 管理员审核意见
   */
  auditOpinion?: string;
  /**
   * 管理员审核结果 pass 审核通过 back 审核不通过 空 待审核
   */
  auditResult?: string;
  /**
   * 管理员审核时间
   */
  auditTime?: string;
  /**
   * 买方操作时间
   */
  buyerOperateTime?: string;
  /**
   * 买方确认/驳回意见
   */
  buyerOpinion?: string;
  /**
   * 买方操作结果 confirm确认成交 / reject驳回方案
   */
  buyerResult?: string;
  /**
   * 商家名称
   */
  companyName?: string;
  /**
   * 联系人名称
   */
  contactName?: string;
  /**
   * 承接时间
   */
  createTime?: string;
  /**
   * 需求响应编号
   */
  demandResNo?: string;
  /**
   * 流程审核状态 wait/pass/reject
   */
  flowAuditStatus?: string;
  /**
   * 响应对应的流程实例ID
   */
  flowInstanceId?: number;
  /**
   * 流程任务ID，前端点击确认方案传给接口
   */
  flowTaskId?: number;
  /**
   * 成交后生成的订单主键（有值则可跳转订单详情）
   */
  orderId?: number;
  /**
   * 成交订单编号（列表/子表「关联订单」展示）
   */
  orderNo?: string;
  /**
   * 关联产品ID（前端详情跳转用）
   */
  productId?: number;
  /**
   * 响应主键
   */
  responseId?: number;
  /**
   * 流程审核状态
   */
  responseStatus?: string;
  /**
   * 响应状态中文（卖方详情角标/方案进度用）
   */
  responseStatusName?: string;
  /**
   * 响应类型 1主动响应 2平台推送
   */
  responseType?: number;
  /**
   * 数据方案说明
   */
  solutionDesc?: string;
  /**
   * 补充说明
   */
  supplementDesc?: string;
  updateTime?: string;
  [property: string]: any;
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
