/** 特色专区视图对象（对应后端 RemoteSpecialZoneVo） */
export interface RemoteSpecialZoneVo {
  /** 专区主键 */
  zoneId: number;
  /** 专区标题 */
  zoneTitle: string;
  /** 专区描述 */
  zoneDesc: string;
  /** 背景图地址 */
  backgroundUrl: string;
  /** 序号（排序） */
  sortOrder: number;
  /** 发布状态（0草稿 1已发布 2已下架） */
  publishStatus: string;
  /** 发布时间 */
  publishTime: string;
  /** 创建者ID */
  createBy: number;
  /** 创建者名称 */
  createByName: string;
  /** 创建时间 */
  createTime: string;
  /** 预留字段1 */
  reserve1: string;
  /** 预留字段2 */
  reserve2: string;
  /** 预留字段3 */
  reserve3: string;
}

/** 专区列表查询参数 */
export interface SpecialZoneListQuery {
  /** 专区主键 */
  zoneId?: number;
  /** 专区标题 */
  zoneTitle?: string;
  /** 专区描述 */
  zoneDesc?: string;
  /** 背景图地址 */
  backgroundUrl?: string;
  /** 序号（排序） */
  sortOrder?: number;
  /** 发布状态（0草稿 1已发布 2已下架） */
  publishStatus?: string;
  /** 发布时间 */
  publishTime?: string;
  /** 创建者名称（模糊匹配） */
  createByName?: string;
  /** 发布时间查询（逗号分隔） */
  publishTimeQuery?: string;
  /** 创建时间查询（逗号分隔） */
  createTimeQuery?: string;
  /** 分页大小 */
  pageSize?: number;
  /** 当前页数 */
  pageNum?: number;
  /** 排序列 */
  orderByColumn?: string;
  /** 排序方向 desc/asc */
  isAsc?: string;
}

/** 分页列表响应（对应后端 TableDataInfoRemoteSpecialZoneVo） */
export interface TableDataInfoRemoteSpecialZoneVo {
  /** 总记录数 */
  total: number;
  /** 列表数据 */
  rows: RemoteSpecialZoneVo[];
  /** 消息状态码 */
  code: number;
  /** 消息内容 */
  msg: string;
}

/** 专区-数据产品关联视图对象（对应后端 RemoteSpecialZoneProductVo） */
export interface RemoteSpecialZoneProductVo {
  /** 关联主键 */
  id: number;
  /** 专区主键 */
  zoneId: number;
  /** 数据产品主键 */
  prodId: number;
  /** 是否推荐（0否 1是） */
  isRecommend: string;
  /** 数据产品标识码 */
  productNo: string;
  /** 产品名称 */
  productName: string;
  /** 产品描述 */
  productDesc: string;
  /** 产品类型（字典 product_type） */
  productType: string;
  /** 产品类型名称 */
  productTypeName: string;
  /** 行业分类编码 */
  industryCode: string;
  /** 行业分类名称 */
  industryName: string;
  /** 交付方式（字典 delivery_type） */
  deliveryMode: string;
  /** 交付方式名称 */
  deliveryModeName: string;
  /** 数据提供方 */
  dataProvider: string;
  /** 数据产品提供方名称（数商） */
  providerName: string;
  /** 创建人 ID */
  createBy: number;
  /** 创建人名称 */
  createByName: string;
  /** 上架时间 */
  listTime: string;
  /** 加入专区时间 */
  createTime: string;
  /** 销量 */
  saleCount: number;
  /** 价格 */
  pricingAmount: number;
  /** 计量单位（字典 data_product_pricing_unit） */
  pricingUnit?: string;
  /** 产品图片列表（交易大厅同源字段，取首条 fileUrl 作为封面） */
  productImgOssIdList?: Array<{
    ossId?: string | number;
    fileName?: string;
    fileUrl?: string;
  }>;
  /** 产品上架附件/封面 OSS ID */
  listingOssIds?: string;
  /** 产品上架附件/封面文件名 */
  listingOssIdsFileName?: string | null;
  /** 产品上架附件/封面文件地址 */
  listingOssIdsFileUrl?: string | null;
  /** 产品上架附件/封面文件列表 */
  listingOssIdsList?: Array<{
    ossId?: string | number;
    fileName?: string;
    fileUrl?: string;
  }>;
}

/** 专区详情（对应后端 RemoteSpecialZoneDetailVo） */
export interface RemoteSpecialZoneDetailVo {
  /** 专区主键 */
  zoneId: number;
  /** 专区标题 */
  zoneTitle: string;
  /** 专区描述 */
  zoneDesc: string;
  /** 背景图地址 */
  backgroundUrl: string;
  /** banner图地址 */
  bannerUrl: string;
  /** 发布状态 */
  publishStatus: string;
  /** 发布时间 */
  publishTime: string;
  /** 专区产品数量 */
  productCount: number;
  /** 数商会员数量 */
  merchantCount: number;
  /** 重磅推荐产品（关联表 is_recommend = 1） */
  recommendProducts: RemoteSpecialZoneProductVo[];
}

/** 详情响应（对应后端 RRemoteSpecialZoneDetailVo） */
export interface RRemoteSpecialZoneDetailVo {
  /** 消息状态码 */
  code: number;
  /** 消息内容 */
  msg: string;
  /** 数据对象 */
  data: RemoteSpecialZoneDetailVo;
}

/** 特色主题产品分页响应（对应后端 TableDataInfoRemoteSpecialZoneProductVo） */
export interface TableDataInfoRemoteSpecialZoneProductVo {
  /** 总记录数 */
  total: number;
  /** 列表数据 */
  rows: RemoteSpecialZoneProductVo[];
  /** 消息状态码 */
  code: number;
  /** 消息内容 */
  msg: string;
}

/** 特色主题产品查询参数 */
export interface ThemeProductsQuery {
  /** 分页大小 */
  pageSize?: number;
  /** 当前页数 */
  pageNum?: number;
  /** 排序列 */
  orderByColumn?: string;
  /** 排序方向 desc/asc */
  isAsc?: string;
}
