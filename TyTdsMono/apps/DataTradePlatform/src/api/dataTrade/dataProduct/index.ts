/**
 * 标题：         dataProduct/index.ts
 * 功能：         数据产品管理相关 API（列表 / 详情 / 推荐切换 / 导出）
 * 说明：         接口统一前缀 /data-trade/dataProductManage；导出接口返回 blob 文件流
 * 当前版本：     1.1
 * 创建人：       李春雷
 * 创建信息：     Created on 2026-07-31
 * 修改记录：
 * 修改人：       沈鑫
 *   -  2026-12-15：新增数据产品导出接口 exportProductManage（POST /dataProductManage/export），入参与列表查询一致
 */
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
 * 导出数据产品列表（交易后台管理/数据产品）
 * POST /data-trade/dataProductManage/export，入参与列表查询一致，返回文件流
 */
export const exportProductManage = (query?: ProductManageListQuery) => {
  return request<Blob>({
    url: '/data-trade/dataProductManage/export',
    method: 'post',
    params: query,
    responseType: 'blob'
  }) as unknown as Promise<Blob>;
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
