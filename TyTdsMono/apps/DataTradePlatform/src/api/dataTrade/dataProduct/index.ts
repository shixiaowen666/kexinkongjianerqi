import request from '@/utils/request';
import type { ProductManageListQuery } from './type';

export type {
  ProductManageListVo,
  ProductManageListQuery,
  TableDataInfo,
  ProductManageDetailVo,
  RProductManageDetailVo,
  FileAttachment
} from './type';

export { resolveDetailFileList } from './type';

/**
 * 查询数据产品列表（交易后台管理/数据产品）
 */
export const getProductManageList = (query?: ProductManageListQuery) => {
  return request({
    url: '/data-trade/dataProductManage/list',
    method: 'get',
    params: query
  });
};

/**
 * 查询数据产品列表（使用方中心/产品管理）
 */
export const getUserProductManageList = (query?: ProductManageListQuery) => {
  return request({
    url: '/data-trade/dataProductManage/userProductList',
    method: 'get',
    params: query
  });
};

/**
 * 获取数据产品详情（两个列表页共用）
 */
export const getProductManageDetail = (prodId: number | string) => {
  return request({
    url: `/data-trade/dataProductManage/${prodId}`,
    method: 'get'
  });
};

/**
 * 切换数据产品推荐状态
 * PUT /dataProductManage/toggleRecommend
 */
export const toggleRecommend = (data: { prodId: number; isRecommend: number }) => {
  return request({
    url: '/data-trade/dataProductManage/toggleRecommend',
    method: 'put',
    params: data
  });
};
