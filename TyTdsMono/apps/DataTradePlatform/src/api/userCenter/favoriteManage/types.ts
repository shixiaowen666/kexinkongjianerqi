/** 收藏查询参数 */
export interface CollectQuery {
  /** 产品名称 */
  productName?: string;
  /** 产品类型 */
  productType?: string | number;
  /** 行业code列表 */
  industryCodes?: Array<string | number>;
  /** 交付方式 */
  deliveryMethod?: string | number;
  /** 供应方 / 数据提供方 */
  dataProvider?: string;
  /** 开始日期 */
  startDate?: string;
  /** 结束日期 */
  endDate?: string;
  pageNum?: number;
  pageSize?: number;
}

/** 收藏列表返回对象 */
export interface CollectVO {
  id?: number | string;
  collectId?: number | string;
  no?: number | string;
  productName?: string;
  productNo?: string;
  productId?: string;
  productType?: string | number;
  industryName?: string;
  industry?: string;
  deliveryMethod?: string;
  deliveryType?: string;
  /** 价格 */
  price?: string | number;
  dataProvider?: string;
  supplierName?: string;
  dataProviderIdentifier?: string;
  supplierCode?: string;
  collectTime?: string;
  [property: string]: any;
}

/** 收藏列表行（页面展示字段） */
export interface CollectRow {
  id: string | number;
  productName: string;
  productId: string;
  productType: string;
  industry: string;
  deliveryType: string;
  price: string | number;
  supplierName: string;
  supplierCode: string;
  collectTime: string;
}
