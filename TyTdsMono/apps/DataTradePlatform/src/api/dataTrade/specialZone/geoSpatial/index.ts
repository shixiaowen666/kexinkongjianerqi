import request from '@/utils/request';

// ===================== 专区管理 =====================

/**
 * 查询特色专区管理列表
 */
export const listSpecialZone = (query?: Record<string, any>): Promise<TableDataInfo<DtSpecialZoneVo>> => {
  return request({
    url: '/data-trade/specialZone/list',
    method: 'get',
    params: query
  }) as Promise<TableDataInfo<DtSpecialZoneVo>>;
};

/**
 * 导出特色专区管理列表
 */
export const exportSpecialZone = (query?: Record<string, any>): Promise<any> => {
  return request({
    url: '/data-trade/specialZone/export',
    method: 'post',
    params: query
  });
};

/**
 * 获取特色专区管理详细信息
 */
export const getSpecialZone = (zoneId: string | number): Promise<R<DtSpecialZoneVo>> => {
  return request({
    url: `/data-trade/specialZone/${zoneId}`,
    method: 'get'
  }) as Promise<R<DtSpecialZoneVo>>;
};

/**
 * 新增特色专区管理
 */
export const addSpecialZone = (data: DtSpecialZoneBo): Promise<RVoid> => {
  return request({
    url: '/data-trade/specialZone',
    method: 'post',
    data
  }) as Promise<RVoid>;
};

/**
 * 修改特色专区管理
 */
export const updateSpecialZone = (data: DtSpecialZoneBo): Promise<RVoid> => {
  return request({
    url: '/data-trade/specialZone',
    method: 'put',
    data
  }) as Promise<RVoid>;
};

/**
 * 修改特色专区发布状态
 */
export const changePublishStatus = (data: DtSpecialZoneBo): Promise<RVoid> => {
  return request({
    url: '/data-trade/specialZone/changePublishStatus',
    method: 'put',
    data
  }) as Promise<RVoid>;
};

/**
 * 删除特色专区管理
 */
export const delSpecialZone = (zoneIds: (string | number)[]): Promise<RVoid> => {
  return request({
    url: `/data-trade/specialZone/${zoneIds.join(',')}`,
    method: 'put'
  }) as Promise<RVoid>;
};

// ===================== 专区产品管理 =====================

/**
 * 查询专区下已关联产品列表
 */
export const listZoneProduct = (query?: Record<string, any>): Promise<TableDataInfo<DtSpecialZoneProductVo>> => {
  return request({
    url: '/data-trade/specialZone/product/list',
    method: 'get',
    params: query
  }) as Promise<TableDataInfo<DtSpecialZoneProductVo>>;
};

/**
 * 根据关联主键查询关联记录及产品详情
 */
export const getZoneProductDetail = (id: number): Promise<R<DtSpecialZoneProductVo>> => {
  return request({
    url: `/data-trade/specialZone/product/detail/${id}`,
    method: 'get'
  }) as Promise<R<DtSpecialZoneProductVo>>;
};

/**
 * 查询可添加到专区的产品列表
 */
export const listCandidateProduct = (query?: Record<string, any>): Promise<TableDataInfo<DtSpecialZoneProductVo>> => {
  return request({
    url: '/data-trade/specialZone/product/candidate/list',
    method: 'get',
    params: query
  }) as Promise<TableDataInfo<DtSpecialZoneProductVo>>;
};

/**
 * 批量添加产品到专区
 */
export const addZoneProduct = (data: DtSpecialZoneProductBo): Promise<RVoid> => {
  return request({
    url: '/data-trade/specialZone/product/add',
    method: 'post',
    data
  }) as Promise<RVoid>;
};

/**
 * 修改推荐状态
 */
export const changeRecommend = (data: DtSpecialZoneProductBo): Promise<RVoid> => {
  return request({
    url: '/data-trade/specialZone/product/changeRecommend',
    method: 'put',
    data
  }) as Promise<RVoid>;
};

/**
 * 移除专区产品
 */
export const removeZoneProduct = (ids: number[]): Promise<RVoid> => {
  return request({
    url: `/data-trade/specialZone/product/${ids.join(',')}`,
    method: 'put'
  }) as Promise<RVoid>;
};

// ===================== 行业分类 =====================

/**
 * 按条件查询行业分类列表
 */
export const queryIndustryCategory = (query?: Record<string, any>): Promise<RList<RemoteIndustryCategoryVo>> => {
  return request({
    url: '/industry-category/query',
    method: 'get',
    params: query
  }) as Promise<RList<RemoteIndustryCategoryVo>>;
};

// ===================== 类型定义 =====================

/** 通用分页响应 */
export interface TableDataInfo<T> {
  total: number;
  rows: T[];
  code: number;
  msg: string;
}

/** 通用响应 */
export interface R<T> {
  code: number;
  msg: string;
  data: T;
}

/** 通用列表响应 */
export interface RList<T> {
  code: number;
  msg: string;
  data: T[];
}

/** 空响应 */
export interface RVoid {
  code: number;
  msg: string;
  data: null;
}

/** 特色专区 VO */
export interface DtSpecialZoneVo {
  zoneId: string;
  zoneTitle: string;
  zoneDesc: string;
  backgroundUrl: string;
  bannerUrl?: string;
  sortOrder: number;
  publishStatus: string;
  publishTime: string;
  createBy: number | string;
  createByName: string;
  createTime: string;
  reserve1: string;
  reserve2: string;
  reserve3: string;
}

/** 特色专区 BO */
export interface DtSpecialZoneBo {
  zoneId?: string | number;
  zoneTitle?: string;
  zoneDesc?: string;
  backgroundUrl?: string;
  bannerUrl?: string;
  sortOrder?: number;
  publishStatus?: string;
  publishTime?: string;
  createByName?: string;
  publishTimeQuery?: string;
  createTimeQuery?: string;
  reserve1?: string;
  reserve2?: string;
  reserve3?: string;
}

/** 专区-产品关联 VO */
export interface DtSpecialZoneProductVo {
  id: number;
  zoneId: string;
  prodId: number;
  isRecommend: string;
  productNo: string;
  productName: string;
  productDesc: string;
  productType: string;
  productTypeName: string;
  industryCode: string;
  industryName: string;
  deliveryMode: string;
  deliveryModeName: string;
  dataProvider: string;
  providerName: string;
  createBy: number | string;
  createByName: string;
  listTime: string;
  createTime: string;
}

/** 专区-产品操作 BO */
export interface DtSpecialZoneProductBo {
  id?: number;
  zoneId: string | number;
  prodId?: number;
  prodIds?: number[];
  isRecommend?: string;
  productName?: string;
  productType?: string;
  productNo?: string;
  deliveryMode?: string;
  industryCode?: string;
  listTimeQuery?: string;
  dataProvider?: string;
}

/** 行业分类 VO */
export interface RemoteIndustryCategoryVo {
  id: number;
  code: string;
  name: string;
  parentId: number;
  level: number;
  remark: string;
  sort: number;
}
