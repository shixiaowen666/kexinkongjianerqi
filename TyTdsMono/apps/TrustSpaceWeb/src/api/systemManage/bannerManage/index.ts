/**
 * 文件名：     index.ts
 * 功能：       Banner管理API接口
 * 说明：       封装Banner管理相关的增删改查接口
 * 当前版本：   1.0
 * 创建信息：   Created by 李杰 on 2026-06-24
 * 修改记录：
 * 修改人：      李杰
 *   - 2026-06-24：创建Banner管理API接口文件
 *   - 2026-07-03：对接真实后端接口
 */

import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import { BannerManageQuery, BannerManageVO, BannerManageForm } from './types';

/**
 * 查询Banner管理列表
 * @param query 查询参数
 * @returns Banner管理列表数据
 */
export const fetchBannerManageList = (query?: BannerManageQuery): AxiosPromise<TableDataInfo<BannerManageVO>> => {
  return request({
    url: '/basic-support/bannerManage/list',
    method: 'get',
    params: query
  });
};

/**
 * 查询Banner管理详情
 * @param bannerId Banner主键
 * @returns Banner管理详情数据
 */
export const getBannerManageDetail = (bannerId: number): AxiosPromise<BannerManageVO> => {
  return request({
    url: `/basic-support/bannerManage/${bannerId}`,
    method: 'get'
  });
};

/**
 * 新增Banner管理
 * @param data Banner管理表单数据
 * @returns 操作结果
 */
export const postBannerManage = (data: BannerManageForm) => {
  return request({
    url: '/basic-support/bannerManage',
    method: 'post',
    data
  });
};

/**
 * 修改Banner管理
 * @param data Banner管理表单数据
 * @returns 操作结果
 */
export const putBannerManage = (data: BannerManageForm) => {
  return request({
    url: '/basic-support/bannerManage',
    method: 'put',
    data
  });
};

/**
 * 删除Banner管理
 * @param bannerId Banner主键
 * @returns 操作结果
 */
export const deleteBannerManage = (bannerId: number) => {
  return request({
    url: `/basic-support/bannerManage/${bannerId}`,
    method: 'put'
  });
};

/**
 * 批量删除Banner管理
 * @param bannerIds Banner主键数组
 * @returns 操作结果
 */
export const batchDeleteBannerManage = (bannerIds: number[]) => {
  return request({
    url: `/basic-support/bannerManage/${bannerIds.join(',')}`,
    method: 'put'
  });
};

/**
 * 导出Banner管理列表
 * @param query 查询参数
 * @returns 导出文件
 */
export const exportBannerManageList = (query?: BannerManageQuery) => {
  return request({
    url: '/basic-support/bannerManage/export',
    method: 'post',
    params: query,
    responseType: 'blob'
  });
};
