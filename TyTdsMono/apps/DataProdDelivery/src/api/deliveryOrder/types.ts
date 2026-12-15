/**
 * 标题：      api/deliveryOrder/types.ts
 * 功能：      交付订单管理 类型定义
 * 说明：      数据产品交付平台-交付订单管理
 * 当前版本：  1.1
 * 创建信息：  Created by 李杰 on 2026-08-06
 * 修改记录：
 * 修改人：    李杰
 *   - 2026-08-08：根据OpenAPI文档修正字段名称，确保与后端接口完全一致
 *   - 2026-10-27：交付物信息补充数据规模、更新频率的单位名称字段；提交时间字段改为 createTime
 *   - 2026-10-27：声明信息改为读取 dataProductOtherEntity，字段对齐数据产品登记审核详情
 */

/**
 * 交付订单查询参数（严格对应后端接口）
 */
export interface DeliveryOrderQuery extends PageQuery {
  /** 订单编号 */
  orderNo?: string;
  /** 数据产品名称 */
  productName?: string;
  /** 数据产品标识（注意：后端字段名为 productNo，不是 productCode） */
  productNo?: string;
  /** 提供方（注意：后端字段名为 sellerCompanyName，不是 provider） */
  sellerCompanyName?: string;
  /** 交付方式(01:文件传输 02:数据流传输 03:API传输) 字典key:delivery_type */
  deliveryMethod?: string;
  /** 数字合约标识 */
  contractNo?: string;
  /** 更新时间-开始 */
  updateTimeStart?: string;
  /** 更新时间-结束 */
  updateTimeEnd?: string;
  /** 状态名称（传入字典的label） */
  curPhaseName?: string;
  /** 订单状态（字典key:order_status） */
  orderStatus?: string | number;
  /** 交付阶段状态（0-全部，1-待交付，2-交付中，3-交付完成，4-交付失败） 字典key:delivery_phase_status */
  phaseStatus?: number | string;
}

/**
 * 交付订单列表响应数据（严格对应后端返回结构）
 */
export interface DeliveryOrderListResponse {
  /** 记录总数 */
  total: number;
  /** 订单列表 */
  rows: DeliveryOrderVO[];
  /** 响应码 */
  code: number;
  /** 响应消息 */
  msg: string;
  /** 待交付总数 */
  pendingCount: number;
  /** 交付中总数 */
  deliveringCount: number;
  /** 交付完成总数 */
  deliveredCount: number;
  /** 交付失败总数 */
  failedCount: number;
  /** 全部总数 */
  totalCount: number;
}

/**
 * 交付订单视图对象（严格对应后端返回字段）
 */
export interface DeliveryOrderVO extends BaseEntity {
  /** 订单ID */
  orderId: string;
  /** 订单编号 */
  orderNo: string;
  /** 产品ID */
  productId?: number;
  /** 产品名称 */
  productName: string;
  /** 产品唯一标识符（注意：后端字段名为 productNo，不是 productCode） */
  productNo: string;
  /** 交付方式code码 */
  deliveryMethod?: string;
  /** 交付方式名称（页面展示） */
  deliveryMethodName?: string | null;
  /** 交付阶段code码 */
  deliveryPhase?: string | null;
  /** 交付阶段名称（页面展示） */
  deliveryPhaseName?: string | null;
  /** 状态code码 */
  curPhaseCode?: string | null;
  /** 状态名称（页面展示） */
  curPhaseName: string;
  /** 更新时间 */
  updateTime: string;
  /** 数据提供方 */
  sellerCompanyName: string;
  /** 数据需求方 */
  buyerName: string;
  /** 数字合约标识 */
  contractNo?: string | null;
  /** 买方连接器编号 */
  buyerConnNo?: string;
  /** 买方ID */
  buyerId?: string;
  /** 卖方公司编号 */
  sellerCompanyNo?: string;
  /** 卖方连接器编号 */
  sellerConnNo?: string;
  /** 交付状态 */
  deliveryStatus?: string;
  /** 订单总金额 */
  totalAmount?: number;
  /** 使用说明 */
  usage?: string;
  /** 币种 */
  currency?: string;
  /** 订单状态 */
  orderStatus?: number;
  /** 行业分类代码 */
  industryCatCode?: string;
  /** 行业分类名称 */
  industryCatName?: string;
  /** 上架时间 */
  upTime?: string;
  /** 有效期开始时间 */
  validStartTime?: string;
  /** 有效期结束时间 */
  validEndTime?: string;
  /** 卖方公司类型 */
  sellerCompanyType?: string | null;
  /** 数量 */
  quantity?: number;
  /** 是否已读 */
  isRead?: string;
}

/** 数字合约信息（对应 traderOrderContractVo） */
export interface TraderOrderContractVO {
  id?: string;
  orderId?: string;
  orderNo?: string;
  contractNo?: string;
  contractName?: string;
  contractFile?: string | null;
  fileName?: string | null;
  contractOssId?: string | null;
  contractJson?: string;
  signTime?: string;
  validStartTime?: string;
  validEndTime?: string;
}

/** 订单合同信息（对应 traderOrderAgreementVo） */
export interface TraderOrderAgreementVO {
  id?: string;
  orderId?: string;
  orderNo?: string;
  agreementNo?: string;
  agreementName?: string;
  agreementAmount?: string | number;
  buyerSignTime?: string;
  sellerSignTime?: string;
  validStartTime?: string;
  validEndTime?: string;
  buyerAgreementOssId?: string | null;
  sellerAgreementOssId?: string | null;
  buyerFileName?: string | null;
  sellerFileName?: string | null;
  buyerAgreementUrl?: string | null;
  sellerAgreementUrl?: string | null;
  signType?: string;
  contractTemplateNo?: string;
  contractTemplateOssId?: string | null;
  status?: string;
  paymentMethod?: string;
  prepaidAmount?: string | number;
  billingCycle?: string;
  pricingWay?: string | null;
  price?: string | number | null;
  pricingUnit?: string | null;
  availableTimes?: number | null;
}

/** 订单文件信息（对应 traderOrderFileVoList） */
export interface TraderOrderFileVO {
  id?: string;
  orderId?: string;
  orderNo?: string;
  fileType?: string;
  fileName?: string | null;
  originalName?: string | null;
  fileUrl?: string | null;
  ossId?: string | null;
}

/** 审核单据信息（对应 auditBills） */
export interface OrderAuditBillVO {
  id?: string;
  currentTaskId?: string | null;
  type?: string;
  status?: string;
  canAudit?: boolean;
  isCurrent?: string;
}

/** 审批流转记录（对应 workflowList） */
export interface OrderWorkflowRecordVO {
  id?: string | number;
  statusName?: string;
  operatorName?: string;
  remark?: string | null;
  createTime?: string;
}

/** 账单支付凭证（对应 billPaymentVoucherList） */
export interface BillPaymentVoucherVO {
  rowType?: string;
  billId?: string | null;
  billPeriod?: string | null;
  billPeriodLabel?: string | null;
  totalUsage?: number | null;
  pricingUnit?: string | null;
  usageText?: string | null;
  billAmount?: string | number | null;
  buyerFeeAmount?: string | number | null;
  sellerFeeAmount?: string | number | null;
  paymentStatus?: string | null;
  paymentStatusDesc?: string | null;
  buyerPaymentVoucherOssId?: string | null;
  buyerPaymentVoucherName?: string | null;
  buyerPaymentVoucherUrl?: string | null;
  buyerServiceFeeVoucherOssId?: string | null;
  buyerServiceFeeVoucherName?: string | null;
  buyerServiceFeeVoucherUrl?: string | null;
  sellerServiceFeeVoucherOssId?: string | null;
  sellerServiceFeeVoucherName?: string | null;
  sellerServiceFeeVoucherUrl?: string | null;
}

/** 交付订单详情（严格对应 /data-delivery/traderOrder/{orderId} 实际响应） */
export interface DeliveryOrderDetailVO {
  orderId: string;
  orderNo: string;
  productId: number;
  productNo: string;
  productName: string;
  buyerId: string;
  buyerName: string;
  sellerCompanyNo: string;
  sellerCompanyName: string;
  sellerCompanyType: string;
  totalAmount: string | number;
  usage: string;
  currency: string;
  orderType: string;
  orderStatus: number;
  deliveryMethod: string;
  deliveryStatus: string;
  deliveryTime?: string | null;
  industryCatCode: string;
  industryCatName: string;
  buyerConnNo: string;
  sellerConnNo: string;
  upTime: string;
  validStartTime: string;
  validEndTime: string;
  remark?: string | null;
  createTime: string;
  updateTime: string;
  quantity: number;
  buyerFeeAmount?: string | number | null;
  sellerFeeAmount?: string | number | null;
  traderOrderContractVo?: TraderOrderContractVO | null;
  traderOrderAgreementVo?: TraderOrderAgreementVO | null;
  traderOrderFileVoList?: TraderOrderFileVO[];
  buyerPaymentVoucher?: TraderOrderFileVO | null;
  sellerPaymentVoucher?: TraderOrderFileVO | null;
  buyerServiceFeeVoucher?: TraderOrderFileVO | null;
  sellerServiceFeeVoucher?: TraderOrderFileVO | null;
  traderOrderServiceFeeVo?: unknown;
  signType?: string | null;
  workflowList?: OrderWorkflowRecordVO[] | null;
  auditBills?: OrderAuditBillVO[];
  billPaymentVoucherList?: BillPaymentVoucherVO[];
  showAdjustServiceFee?: boolean | null;
  isComment?: boolean | null;
}

/**
 * 交付订单详情-公共头信息(严格对应后端接口)
 */
export interface DeliveryOrderCommonInfo {
  /** 订单id */
  orderId: string;
  /** 订单编号 */
  orderNo: string;
  /** 产品id */
  productId: string;
  /** 产品名称 */
  productName: string;
  /** 产品标识 */
  productNo: string;
  /** 行业分类code */
  industry: string;
  /** 行业分类Name(页面展示) */
  industryName: string;
  /** 创建时间 */
  createTime: string | null;
  /** 订单金额 */
  totalAmount: number;
  /** 买方服务费金额 */
  buyerFeeAmountValue: number | null;
  /** 卖方服务费金额 */
  sellerFeeAmountValue: number | null;
  /** 数据需求方 */
  buyerName: string;
  /** 数据提供方 */
  sellerCompanyName: string;
  /** 交付方式code: 01-文件传输 02-数据流传输 03-API传输 */
  deliveryMethod: string;
  /** 交付方式Name(页面展示) */
  deliveryMethodName: string;
  /** 交付阶段code */
  deliveryPhase?: string;
  /** 交付阶段Name(页面展示) */
  deliveryPhaseName?: string;
}

/**
 * 交付订单详情-基本信息(严格对应后端接口)
 */
export interface DeliveryOrderBasicInfo {
  /** 订单Id */
  orderId: string;
  /** 数字合约名称 */
  contractName: string;
  /** 合约标识 */
  contractNo: string;
  /** 合约签订时间 */
  signTime: string;
  /** 合约有效时间-开始 */
  validStartTime: string;
  /** 合约有效时间-结束 */
  validEndTime: string;
  /** 数据需方连接器 */
  buyerConnNo: string;
  /** 数据供方连接器 */
  sellerConnNo: string;
  /** 访问主体 */
  contractAccessor: string;
  /** 统一社会信用代码 */
  contractcreditCode: string;
  /** 使用有效期限制 */
  contractValidTime: string;
  /** 使用次数限制 */
  contractUseCount: string;
  /** 使用并发限制 */
  contractConcurrentAccessLimit: string;
}

/**
 * 文件对象接口（声明信息中的文件列表项）
 */
export interface FileItem {
  /** 文件OssId */
  ossId: string;
  /** 文件名称 */
  fileName: string;
}

/** 声明附件项，对应登记审核页 *OssIdList 元素 */
export interface DeliveryOssFileItem {
  ossId?: string | number;
  fileName?: string;
  fileUrl?: string;
}

/**
 * 交付物声明材料
 * 结构对齐数据产品登记审核详情，交付物接口字段名为 dataProductOtherEntity
 */
export interface DeliveryProductOthers {
  dataSampleOssId?: string;
  dataSampleOssIdFileName?: string;
  dataSampleFileName?: string;
  dataSampleFilename?: string;
  dataSampleOssIdFileUrl?: string;
  dataSampleOssIdList?: DeliveryOssFileItem[];
  complianceAndLegalStatementOssId?: string;
  complianceLegalStatementOssId?: string;
  complianceAndLegalStatementFileName?: string;
  complianceLegalStatementOssIdFileName?: string;
  complianceLegalStatementFilename?: string;
  complianceLegalStatementOssIdFileUrl?: string;
  complianceAndLegalStatementOssIdList?: DeliveryOssFileItem[];
  complianceLegalStatementOssIdList?: DeliveryOssFileItem[];
  dataSourceStatementOssId?: string;
  datasourceStatementOssId?: string;
  dataSourceStatementFileName?: string;
  datasourceStatementOssIdFileName?: string;
  datasourceStatementFilename?: string;
  datasourceStatementOssIdFileUrl?: string;
  dataSourceStatementOssIdList?: DeliveryOssFileItem[];
  datasourceStatementOssIdList?: DeliveryOssFileItem[];
  safeLevelOssId?: string;
  safeLevelOssIdFileName?: string;
  safeLevelFileName?: string;
  safeLevelFilename?: string;
  safeLevelOssIdFileUrl?: string;
  safeLevelOssIdList?: DeliveryOssFileItem[];
  evaluationReportOssId?: string;
  evaluationReportOssIdFileName?: string;
  evaluationReportFileName?: string;
  evaluationReportFilename?: string;
  evaluationReportOssIdFileUrl?: string;
  evaluationReportOssIdList?: DeliveryOssFileItem[];
}

/**
 * 解析声明附件：优先 *OssIdList，列表为空时回退单文件 ossId
 * 展示用 fileName，预览用 ossId
 */
export const resolveDeliveryOthersFileList = (
  listOrLists?: DeliveryOssFileItem[] | Array<DeliveryOssFileItem[] | null | undefined> | null,
  fallback?: { ossId?: string | number; fileName?: string; fileUrl?: string }
): DeliveryOssFileItem[] => {
  const lists: Array<DeliveryOssFileItem[] | null | undefined> = Array.isArray(listOrLists)
    ? Array.isArray(listOrLists[0]) || listOrLists[0] == null
      ? (listOrLists as Array<DeliveryOssFileItem[] | null | undefined>)
      : [listOrLists as DeliveryOssFileItem[]]
    : [];

  for (const list of lists) {
    if (!Array.isArray(list) || !list.length) continue;
    const filtered = list
      .filter((item) => item && item.ossId != null && item.ossId !== '')
      .map((item) => ({
        ossId: item.ossId != null ? String(item.ossId) : undefined,
        fileName: item.fileName || (list.length === 1 ? fallback?.fileName : undefined),
        fileUrl: item.fileUrl || (item as DeliveryOssFileItem & { url?: string }).url || (list.length === 1 ? fallback?.fileUrl : undefined)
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

/**
 * 交付订单详情-交付物信息(严格对应后端接口)
 */
export interface DeliveryOrderProductInfo {
  /** 产品id */
  prodId: string;
  /** 产品名称 */
  productName: string;
  /** 产品唯一标识码 */
  prodNo: string;
  /** 产品类型code：01:数据集 02:API产品 03:数据应用 04:数据报告 05:其他 */
  productType: string;
  /** 产品类型名称（页面展示） */
  productTypeName: string;
  /** 行业分类code */
  industry: string;
  /** 行业分类名称（页面展示） */
  industryName: string | null;
  /** 数据覆盖-开始时间 */
  timeRangeStart: string;
  /** 数据覆盖-结束时间 */
  timeRangeEnd: string;
  /** 登记类型code 1 首次登记 2 变更登记 3 注销登记 4-续期登记 */
  registerType: string;
  /** 登记类型名称页面展示 */
  registerTypeName: string;
  /** 是否涉及个人信息：0-否 1-是 */
  personalInformation: string;
  /** 是否授权使用 */
  authorize: number;
  /** 提交时间 */
  createTime: string | null;
  /** 产品所在地区 */
  productRegion: string;
  /** 使用限制 */
  limitations: string;
  /** 产品介绍 */
  description: string;
  /** 数据产品提供方名 */
  providerName: string;
  /** 提供方类型code 01自然人 02法人 03非法人组织 */
  providerType: string;
  /** 提供方类型名称 */
  providerTypeName: string;
  /** 持有方标识码 */
  identityId: string;
  /** 关联数据资源 */
  relatedDataResource: string | null;
  /** 数据资源标识码 */
  dataResourceNo: string | null;
  /** 持有者主体信息 */
  entityInformation: string;
  /** 数据规模值 */
  dataSize: number;
  /** 数据规模单位编码 */
  dataSizeUnit: string;
  /** 数据规模单位名称（页面展示，如 MB） */
  dataSizeUnitName: string;
  /** 更新频次数值 */
  updateFrequency: number;
  /** 更新频次单位编码 */
  updateFrequencyUnit: string;
  /** 更新频次单位名称（如 按周更新，页面展示为 N次/周） */
  updateFrequencyUnitName: string;
  /** 更新时间 */
  updateTime: string;
  /** 数据主体code 01:个人信息 02:企业数据 03:公共数据 */
  dataSubject: string;
  /** 数据主体名称 */
  dataSubjectName: string;
  /** 数据样例内容OssId */
  dataSample: string;
  /** 数据样例内容文件名称 */
  dataSampleFileName: string | null;
  /** 数据样例内容url地址 */
  dataSampleFileUrl: string | null;
  /** 数据样例列表（对象数组，包含ossId和fileName） */
  dataSampleList: FileItem[];
  /** 合法合规声明内容OssId */
  complianceLegalStatement: string;
  /** 合法合规声明内容文件名称 */
  complianceLegalStatementFileName: string | null;
  /** 合法合规声明内容urldi地址 */
  complianceLegalStatementFileUrl: string | null;
  /** 合法合规声明列表（对象数组，包含ossId和fileName） */
  complianceLegalStatementList: FileItem[];
  /** 数据来源声明内容OssId */
  datasourceStatement: string;
  /** 数据来源声明内容文件名称 */
  datasourceStatementFileName: string | null;
  /** 数据来源声明内容url */
  datasourceStatementFileUrl: string | null;
  /** 数据来源声明列表（对象数组，包含ossId和fileName） */
  datasourceStatementList: FileItem[];
  /** 安全分级分类内容OssId */
  safeLevel: string;
  /** 安全分级分类内容文件名称 */
  safeLevelFileName: string | null;
  /** 安全分级分类内容Url地址 */
  safeLevelFileUrl: string | null;
  /** 安全分级分类列表（对象数组，包含ossId和fileName） */
  safeLevelList: FileItem[];
  /** 数据质量、产品价值评估报告内容OssId */
  evaluationReport: string;
  /** 数据质量、产品价值评估报告内容文件名称 */
  evaluationReportFileName: string | null;
  /** 数据质量、产品价值评估报告内容Url */
  evaluationReportFileUrl: string | null;
  /** 数据质量、产品价值评估报告列表（对象数组，包含ossId和fileName） */
  evaluationReportList: FileItem[];
  /** 授权委托书内容OssId */
  commission: string;
  /** 授权委托书内容文件名称 */
  commissionFileName: string | null;
  /** 授权委托书内容Url地址 */
  commissionFileUrl: string | null;
  /** 授权委托书列表（对象数组，包含ossId和fileName） */
  commissionList: FileItem[];
  /** 声明材料，交付物接口字段 dataProductOtherEntity */
  dataProductOtherEntity?: DeliveryProductOthers | null;
}

/**
 * 交付订单详情-履约证明信息(严格对应后端接口)
 */
export interface DeliveryOrderPerformanceInfo {
  /** 回传数据主键id */
  id: number;
  /** 履约证明编号 */
  performanceNo: string;
  /** 订单id */
  orderId: string;
  /** 关联交付订单号 */
  orderNo: string;
  /** 产品标识 */
  productNo: string | null;
  /** 绑定数字合约编号 */
  contractNo: string | null;
  /** 数据需方连接器标识 */
  buyerConnNo: string;
  /** 数据需方主体ID */
  buyeridentityId: string;
  /** 数据提供方主体ID */
  sellerCompanyNo: string;
  /** 数据使用方数字签名 */
  useSign: string;
  /** 数据提供方数字签名 */
  providerSign: string;
  /** 平台运营方数字签名 */
  platformSign: string;
  /** 交付指令下发时间 */
  deliveryOrderIssuedDatetime: string;
  /** 数据传输启动时间 */
  dataTransmissionStartDatetime: string;
  /** 数据传输完成时间 */
  dataTransmissionEndDatetime: string;
  /** 需方验收确认时间 */
  recipientAcceptanceConfirmedDatetime: string;
  /** 履约证明回传时间 */
  performanceCertificateReturnedDatetime: string;
}

/**
 * 交付订单表单对象
 */
export interface DeliveryOrderForm {
  /** 订单ID */
  orderId?: string | number;
  /** 订单编号 */
  orderNo: string;
  /** 数据产品名称 */
  productName: string;
  /** 数据产品标识（注意：使用 productNo，不是 productCode） */
  productNo: string;
  /** 数据提供方 */
  sellerCompanyName: string;
  /** 数据需求方 */
  buyerName: string;
  /** 数字合约标识 */
  contractNo?: string;
  /** 交付方式 */
  deliveryMethod: string;
  /** 状态名称 */
  curPhaseName: string;
  /** 备注 */
  remark?: string;
}

/**
 * 结算账单-周期用量计量项
 */
export interface BillPeriodItem {
  /** 订单id */
  orderId: string;
  /** 周期账单id */
  billId: string;
  /** 账单周期 */
  billPeriod: string;
  /** 合约规定最大使用限额 */
  billUseCountLimit: string;
  /** 本期周期实际使用 */
  totalUsage: number;
  /** 用量校验状态code码 */
  useCountCheckState: number;
  /** 用量校验状态文字说明 */
  useCountCheckStateName: string;
  /** 结算同步状态code码 */
  syncState: number;
  /** 结算同步状态文字说明 */
  syncStateName: string;
  /** 账单回传时间 */
  billCallBackTime: string;
  /** 备注 */
  remark?: string | null;
  /** 支付状态 */
  paymentStatus?: string;
  /** 创建时间 */
  createTime?: string;
}

/**
 * 交付订单-结算账单详情(严格对应后端接口，包含分页)
 */
export interface DeliveryOrderBillInfo {
  /** 响应码 */
  code: number;
  /** 响应消息 */
  msg: string;
  /** 数据总数 */
  total: number;
  /** 周期账单列表数据 */
  rows: BillPeriodItem[];
  /** 订单Id */
  orderId: string;
  /** 产品id */
  productId: string;
  /** 产品名称 */
  productName: string;
  /** 订单编号 */
  orderNo: string;
  /** 产品标识 */
  productNo: string;
  /** 绑定数字合约编号 */
  contractNo: string | null;
  /** 交付方式code码 */
  deliveryMethod: string;
  /** 交付方式文字说明（页面展示） */
  deliveryMethodName: string;
  /** 数据供方 */
  sellerCompanyName: string;
  /** 数据需方 */
  buyerName: string;
}

/**
 * 流转信息-阶段信息接口（严格对应后端 /flow_phase/list/{orderNo} 接口）
 */
export interface FlowPhaseInfo {
  /** 当前阶段的主键ID */
  id: string;
  /** 当前阶段的阶段编号 */
  phaseNo: string;
  /** 当前阶段的阶段名称 */
  phaseName: string;
  /** 当前阶段的阶段唯一标识 */
  phaseId: string;
  /** 整体流程实例ID */
  flowId: string;
  /** 上链时间 */
  chainTime: string;
  /** 存证状态（字典ev_cert_status）：1 存证处理中，2 已上链存证，3 存证失败 */
  evCertStatus: string;
  /** 存证状态名称 */
  evCertStatusName: string;
  /** 存证hash */
  chainHash: string;
}

/**
 * 交付订单统计数据接口
 * @description 对应接口：GET /order/statistics
 */
export interface DeliveryOrderStatistics {
  /** 待交付阶段数量（注意：后端实际字段名为 tradingCount） */
  tradingCount: number;
  /** 交付中阶段数量 */
  deliveringCount: number;
  /** 已交付阶段数量 */
  deliveredCount: number;
  /** 失败阶段数量 */
  failedCount: number;
  /** 阶段统计总数（注意：后端返回 string 类型） */
  totalCount: string;
}

/**
 * 流转信息-区块链详情查询参数（严格对应后端接口）
 */
export interface FlowPhaseDetailQuery {
  /** 流程实例Id */
  flowId: string;
  /** 阶段唯一标识 */
  phaseId: string;
}

/**
 * 流转信息-区块链详情信息（严格对应后端 /flow_phase/detail 接口）
 */
export interface FlowPhaseDetailInfo {
  /** 存证详情id */
  evOrderLogId: string;
  /** 存证订单ID */
  evOrderId: string;
  /** 订单ID */
  orderId: string;
  /** 存证状态(字典ev_cert_status)：1 存证处理中，2 已上链存证，3 存证失败 */
  evCertStatus: string;
  /** 操作人 */
  operator: string;
  /** 操作人用户ID */
  operatorUserId: string | null;
  /** 操作详情内容 */
  operateContent: string;
  /** 上链完成时间 */
  chainTime: string;
  /** 上链json（存证原始数据） */
  chainJson: string;
  /** 存证hash */
  chainHash: string;
  /** 上链hash查询交易内容返回值hash */
  dataHash: string;
  /** 区块高度 */
  blockNumber: number;
  /** 当前存证阶段，字典key:notary_flow_phase */
  phaseNo: string;
  /** 创建时间 */
  createTime: string;
  /** 更新时间 */
  updateTime: string;
  /** 阶段状态(1-成功，0-失败) */
  phaseStatus: string;
}

/**
 * 流转信息-哈希对比校验参数（严格对应后端接口）
 */
export interface FlowPhaseHashCheckQuery {
  /** 流程实例Id */
  flowId: string;
  /** 当前阶段Id */
  phaseId: string;
  /** 存证hash（接口/flow_phase/detail返回的chainHash值） */
  chainHash: string;
}

/**
 * 流转信息-重新发起上链参数（严格对应后端接口）
 */
export interface FlowPhaseReOnChainQuery {
  /** 流程实例Id */
  flowId: string;
  /** 需要重新上链的阶段Id */
  phaseId: string;
}
