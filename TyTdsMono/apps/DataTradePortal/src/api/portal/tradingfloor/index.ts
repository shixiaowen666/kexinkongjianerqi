import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import type { CommentItem, CommentQuery, IndustryCategoryItem, ProductFilterOptionGroup, ProductItem, ResourceDetailData } from './types';
import type { OrderForm } from './order/types';
import { CartListGroupItem } from './cart/types';
import { ProductDetailData } from './detail/types';

/**
 * @date 2026-07-20
 * @author 黄斌斌
 * 接口描述：查询产品评价列表
 */
export const getlistComment = (params: CommentQuery): AxiosPromise<CommentItem[]> => {
  return request({
    url: '/data-trade-portal/comment/list',
    method: 'get',
    params
  });
};

/**
 * @date 2026-07-20
 * @author 黄斌斌
 * 接口描述：查询数据资源列表
 */
export const getDataResourceList = (params: any): AxiosPromise<[]> => {
  return request({
    url: `/data-trade-portal/data-resource/list`,
    method: 'get',
    params
  });
};

/**
 * @date 2026-07-20
 * @author 黄斌斌
 * 接口描述：查询数据资源详情
 */
export const getDataResourceDetail = (id: string | number): AxiosPromise<ResourceDetailData> => {
  return request({
    url: `/data-trade-portal/data-resource/${id}`,
    method: 'get'
  });
};

/**
 * @date 2026-07-20
 * @author 黄斌斌
 * 接口描述：立即订购
 */
export const submitOrder = (data: OrderForm) => {
  return request({
    url: '/data-trade-portal/trade-cart/order',
    method: 'post',
    data
  });
};

/**
 * @date 2026-07-20
 * @author 黄斌斌
 * 接口描述：查询购物车项
 */
export const getCartList = (): AxiosPromise<CartListGroupItem[]> => {
  return request({
    url: `/data-trade-portal/trade-cart/list`,
    method: 'get'
  });
};

/**
 * @date 2026-07-20
 * @author 黄斌斌
 * 接口描述：查询数据产品列表
 */
export const getDataProductList = (params: any): AxiosPromise<ProductItem[]> => {
  return request({
    url: `/data-trade-portal/data-product/list`,
    method: 'get',
    params
  });
};

/**
 * @date 2026-07-20
 * @author 黄斌斌
 * 接口描述：查询数据产品详情
 */
export const getDataProductDetail = (id: string): AxiosPromise<ProductDetailData> => {
  return request({
    url: `/data-trade-portal/data-product/${id}`,
    method: 'get'
  });
};

/**
 * @date 2026-07-20
 * @author 黄斌斌
 * 接口描述：加入购物车
 */
export const addToCart = (data: { productId: string }) => {
  return request({
    url: '/data-trade-portal/trade-cart',
    method: 'post',
    data
  });
};

/**
 * @date 2026-07-20
 * @author 黄斌斌
 * 接口描述：清空购物车
 */
export const clearCart = () => {
  return request({
    url: `/data-trade-portal/trade-cart/clear`,
    method: 'post'
  });
};

/**
 * @date 2026-07-20
 * @author 黄斌斌
 * 接口描述：删除购物车项
 */
export const deleteCartItem = (ids: Array<string | number>) => {
  return request({
    url: `/data-trade-portal/trade-cart/${ids}`,
    method: 'put'
  });
};

/**
 * @date 2026-07-20
 * @author 黄斌斌
 * 接口描述：移入收藏
 */
export const moveToFavorite = (data: { itemIds?: Array<string | number>; dataType: number }) => {
  return request({
    url: `/data-trade-portal/collect`,
    method: 'post',
    data
  });
};

/**
 * @date 2026-07-20
 * @author 黄斌斌
 * 接口描述：移除收藏
 */
export const removeFromFavorite = (data: any) => {
  return request({
    url: `/data-trade-portal/collect`,
    method: 'put',
    data
  });
};

/**
 * @date 2026-07-20
 * @author 黄斌斌
 * 接口描述：获取大厅可选项
 */
export const getFavoriteList = (): AxiosPromise<ProductFilterOptionGroup[]> => {
  return request({
    url: `/data-trade-portal/data-product/options`,
    method: 'get'
  });
};

/**
 * @date 2026-07-20
 * @author 黄斌斌
 * 接口描述：获取国标产业分类树
 */
export const getNationalStandardIndustryTree = (): AxiosPromise<IndustryCategoryItem[]> => {
  return request({
    url: `/data-trade-portal/industry-category/list`,
    method: 'get'
  });
};

/**
 * @date 2026-07-20
 * @author 黄斌斌
 * 接口描述：售前咨询
 */
export const preSaleConsult = (data: { productId?: number | string; content: string; type: number; dataType?: number }) => {
  return request({
    url: `/data-trade-portal/consult`,
    method: 'post',
    data
  });
};

/**
 * @date 2026-07-20
 * @author 黄斌斌
 * 接口描述：获取用户可访问的连接器
 */
export const getConnectors = (): AxiosPromise<any> => {
  return request({
    url: `/data-trade-portal/user/connectors`,
    method: 'get'
  });
};

/**
 * @date 2026-07-20
 * @author 黄斌斌
 * 接口描述：计算价格
 */
export const calculatePrice = (data: { productId: number | string; quantity: number }) => {
  return request({
    url: `/data-trade-portal/trade-cart/price`,
    method: 'get',
    params: data
  });
};

/**
 * @date 2026-07-27
 * @author 黄斌斌
 * 接口描述：获取用户搜索关键词
 */
export const getSearchKeywords = (params: { types: number; count: number }): AxiosPromise<string[]> => {
  return request({
    url: `/data-trade-portal/user/keywords`,
    method: 'get',
    params
  });
};

/**
 * @date 2026-07-29
 * @author 黄斌斌
 * 接口描述：删除用户搜索关键词
 */
export const deleteSearchKeywords = (data: { keywordIds?: string[]; type: number; all: boolean }): AxiosPromise<void> => {
  return request({
    url: `/data-trade-portal/user/keywords`,
    method: 'put',
    data
  });
};

/**
 * @date 2026-08-10
 * @author 黄斌斌
 * 接口描述：查询收藏列表
 */
export const getCollectList = (): AxiosPromise<any> => {
  return request({
    url: `/data-trade-portal/collect/list`,
    method: 'get'
  });
};

/**
 * @date 2026-08-27
 * @author 黄斌斌
 * 接口描述：获取咨询列表
 */
export const getConsultList = (params: any): AxiosPromise<any> => {
  return request({
    url: `/data-trade-portal/consult/type/list`,
    method: 'get',
    params
  });
};
