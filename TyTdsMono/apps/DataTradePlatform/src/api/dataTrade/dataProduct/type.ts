/**
 * 标题：      dataProduct/type.ts
 * 功能：      数据产品管理相关 TypeScript 类型
 * 说明：      列表/详情 VO、查询参数、声明附件 FileAttachment 及 list 解析工具
 * 修改人：    郭旭东
 * 修改时间：  2026-09-13
 * 修改内容：  新增 resolveDetailFileList，声明附件优先 *List 的 fileName/ossId
 * 修改记录：
 *   - 2026-09-23：updateFrequencyUnit 改为后端直接返回展示文案（如 次/天）（修改人：郭旭东）
 */

// ==================== 数据产品类型定义（严格按照 数据产品.json 中的 schema） ====================

/** 数据产品列表项 VO */
export interface ProductManageListVo {
  /** 序号（由 Service 层计算，考虑分页偏移） */
  seqNo: number;
  /** 产品主键 ID */
  prodId: number;
  /** 产品唯一标识码（展示用） */
  prodNo: string;
  /** 关联的最新订单主键 ID（使用方中心专用，跳转订单详情） */
  orderId?: number | string;
  /** 关联的最新订单号（使用方中心专用） */
  orderNo?: string;
  /** 产品名称 */
  productName: string;
  /** 产品类型中文显示名（来自字典） */
  productType: string;
  /** 产品类型原始编码（供前端判断使用） */
  productTypeCode: string;
  /** 产品标签（字典 product_label） */
  productLabel?: string;
  /** 行业分类中文显示名（来自字典） */
  industry: string;
  /** 交付方式中文显示名（来自字典） */
  deliveryMethod: string;
  /** 上架状态原始编码：0-未上架，1-审批中，2-已上架，3-已下架 */
  listStatusCode: string;
  /** 上架状态中文显示名（已上架/未上架/已驳回/变更中/已下架） */
  displayListStatus: string;
  /** 是否推荐中文显示（是/否） */
  isEndorse: string;
  /** 是否推荐原始编码（0-未推荐，1-已推荐） */
  isEndorseCode: string;
  /** 创建人 */
  createBy: string;
  /** 上架时间 */
  listTime: string;
  /** 创建时间 */
  createTime: string;
  /** 业务状态（使用方中心专用，如'服务中'/'已完成'） */
  businessStatus?: string;
}

/** 列表查询参数 */
export interface ProductManageListQuery {
  /** 产品名称（模糊查询） */
  productName?: string;
  /** 产品类型编码：01-数据集，02-API产品，03-数据应用，04-数据报告，05-其他 */
  productType?: string;
  /** 产品标签（字典 product_label） */
  productLabel?: string;
  /** 数据产品标识码（唯一编号，模糊查询） */
  prodNo?: string;
  /** 交付方式编码：01-文件传输，02-数据流传输，03-API传输 */
  deliveryMethod?: string;
  /** 行业分类（字典编码） */
  industry?: string;
  /** 上架状态筛选：'2'-已上架，'0'-未上架，'REJECTED'-已驳回，'CHANGING'-变更中 */
  listStatus?: string;
  /** 是否推荐：0-未推荐，1-已推荐 */
  isEndorse?: string;
  /** 业务状态筛选（使用方中心）：'服务中'、'已完成' */
  businessStatus?: string;
  /** 上架开始时间 */
  beginTime?: string;
  /** 上架结束时间 */
  endTime?: string;
  /** 分页大小 */
  pageSize?: number;
  /** 当前页数 */
  pageNum?: number;
  /** 排序列 */
  orderByColumn?: string;
  /** 排序的方向 desc 或者 asc */
  isAsc?: string;
}

/** 分页列表响应 */
export interface TableDataInfo<T> {
  total: number;
  rows: T[];
  code: number;
  msg: string;
}

/** 文件附件（声明信息 / 产品图片等 *List 元素） */
export interface FileAttachment {
  /** OSS 文件 ID */
  ossId: string;
  /** 文件名 */
  fileName: string;
  /** 文件访问 URL（预览优先走 ossId 鉴权下载，不依赖此外链） */
  fileUrl: string;
}

/**
 * 解析详情附件列表：优先 *List 的 fileName 展示、ossId 预览；
 * 列表过滤后为空时回退单文件字段
 */
export const resolveDetailFileList = (
  list?: FileAttachment[] | null,
  fallback?: { ossId?: string | number | null; fileName?: string | null; fileUrl?: string | null }
): FileAttachment[] => {
  const isValidOssId = (id: unknown) => {
    if (id == null || id === '') return false;
    const text = String(id).trim();
    return text !== '' && text.toLowerCase() !== 'null';
  };

  if (Array.isArray(list) && list.length) {
    const filtered = list
      .filter((item) => item && isValidOssId(item.ossId))
      .map((item) => ({
        ossId: String(item.ossId),
        fileName: item.fileName || '',
        fileUrl: item.fileUrl || ''
      }));
    if (filtered.length) return filtered;
  }

  if (fallback && isValidOssId(fallback.ossId)) {
    return [
      {
        ossId: String(fallback.ossId),
        fileName: fallback.fileName || '',
        fileUrl: fallback.fileUrl || ''
      }
    ];
  }
  return [];
};

/** 数据产品详情 VO */
export interface ProductManageDetailVo {
  /** 数据产品名称 */
  productName: string;
  /** 数据产品标识码 */
  prodNo: string;
  /** 产品类型（中文显示） */
  productType: string;
  /** 产品标签（字典 product_label） */
  productLabel?: string;
  /** 产品图片 OSS ID，多个以英文逗号分隔 */
  productImgOssId?: string;
  /** 产品图片 OSS 翻译列表 */
  productImgOssIdList?: FileAttachment[];
  /** 行业分类（中文显示） */
  industry: string;
  /** 数据覆盖开始时间 */
  timeRangeStart: string;
  /** 数据覆盖结束时间 */
  timeRangeEnd: string;
  /** 是否涉及个人信息：是/否 */
  personalInformation: string;
  /** 是否授权使用（1-授权，0-未授权） */
  authorize: number;
  /** 使用限制描述 */
  limitations: string;
  /** 产品所在地区 */
  productRegion: string;
  /** 首次上架时间 */
  listTime: string;
  /** 最后更新时间 */
  updateTime: string;
  /** 产品简介 */
  description: string;
  /** 产品描述配图直链 */
  imageIntroductionOssIdFileUrl?: string;
  /** 数据产品提供方名称 */
  providerName: string;
  /** 提供方类型（01-自然人，02-法人，03-非法人组织） */
  providerType: string;
  /** 持有方标识码（统一社会信用代码或身份证号等） */
  identityId: string;
  /** 数据样例 OSS ID */
  dataSample: string;
  /** 数据样例文件名 */
  dataSampleFileName: string;
  /** 数据样例文件 URL */
  dataSampleFileUrl: string;
  /** 数据样例文件列表 */
  dataSampleList: FileAttachment[];
  /** 合法合规声明 OSS ID */
  complianceStatement: string;
  /** 合法合规声明文件名 */
  complianceStatementFileName: string;
  /** 合法合规声明文件 URL */
  complianceStatementFileUrl: string;
  /** 合法合规声明文件列表 */
  complianceStatementList: FileAttachment[];
  /** 数据源来源声明 OSS ID */
  dataSourceStatement: string;
  /** 数据源来源声明文件名 */
  dataSourceStatementFileName: string;
  /** 数据源来源声明文件 URL */
  dataSourceStatementFileUrl: string;
  /** 数据源来源声明文件列表 */
  dataSourceStatementList: FileAttachment[];
  /** 安全分级分类 OSS ID */
  securityClassification: string;
  /** 安全分级分类文件名 */
  securityClassificationFileName: string;
  /** 安全分级分类文件 URL */
  securityClassificationFileUrl: string;
  /** 安全分级分类文件列表 */
  securityClassificationList: FileAttachment[];
  /** 数据质量、产品价值评估报告 OSS ID */
  qualityAssessmentReport: string;
  /** 数据质量、产品价值评估报告文件名 */
  qualityAssessmentReportFileName: string;
  /** 数据质量、产品价值评估报告文件 URL */
  qualityAssessmentReportFileUrl: string;
  /** 数据质量、产品价值评估报告文件列表 */
  qualityAssessmentReportList: FileAttachment[];
  /** 关联数据资源名称（如数据源名称） */
  relatedDataResource: string;
  /** 数据资源标识码（关联的数据资源编号） */
  dataResourceId: string;
  /** 数据主体：01-个人信息，02-企业数据，03-公共数据 */
  dataSubject: string;
  /** 数据规模数值 */
  dataSize: number;
  /** 数据规模单位（如 MB、GB） */
  dataSizeUnit: string;
  /** 更新频率数值 */
  updateFrequency: number;
  /** 更新频率单位（后端直接返回展示文案，如 次/天、次/周） */
  updateFrequencyUnit: string;
  /** 交付方式（中文显示） */
  deliveryMethod: string;
  /** 计价方式（如按周期、按量等） */
  pricingWay: string;
  /** 计价单位（如元/GB、元/次等） */
  pricingUnit: string;
  /** 单价金额 */
  pricingAmount: number;
  /** 交付方式说明文件 OSS ID */
  deliveryMethodFile: string;
  /** 交付方式说明文件名 */
  deliveryMethodFileFileName: string;
  /** 交付方式说明文件 URL */
  deliveryMethodFileFileUrl: string;
  /** 交付方式说明文件列表 */
  deliveryMethodFileFileList: FileAttachment[];
}

/** 详情响应 */
export interface RProductManageDetailVo {
  code: number;
  msg: string;
  data: ProductManageDetailVo;
}
