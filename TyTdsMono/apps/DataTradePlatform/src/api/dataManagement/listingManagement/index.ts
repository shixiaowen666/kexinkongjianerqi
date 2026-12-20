/**
 * 标题：         listingManagement/index.ts
 * 功能：         卖方上架管理接口（分页列表 / 详情 / 上架 / 下架 / 撤销 / 更新 / 导出）
 * 说明：         接口统一前缀 data-trade/data-product/seller；导出接口返回 blob 文件流
 * 当前版本：     1.1
 * 创建人：       黄斌斌
 * 创建信息：     Created on 2026-07-31
 * 修改记录：
 * 修改人：       沈鑫
 *   -  2026-12-16：新增上架管理列表导出接口 exportListingApprovals（POST /data-product/seller/export），入参与分页列表一致
 */
import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import { DetailResponse } from './types';

// 查询数据产品上架分页列表

export function getListingApprovalsPage(data: any): AxiosPromise<any> {
  return request({
    url: `data-trade/data-product/seller/page?pageNum=${data.pageNum}&pageSize=${data.pageSize}`,
    method: 'post',
    data,
    // 分页查询为幂等读，跳过防重复提交检测，避免连点「查询/重置」被误判为重复提交
    headers: { repeatSubmit: false }
  });
}

// 导出卖方上架管理列表：入参与分页列表一致（分页走 Query、筛选走 Body），返回文件流
export function exportListingApprovals(data: any): Promise<Blob> {
  const { pageNum, pageSize } = data || {};
  return request({
    url: `data-trade/data-product/seller/export?pageNum=${pageNum}&pageSize=${pageSize}`,
    method: 'post',
    data,
    responseType: 'blob',
    headers: { repeatSubmit: false }
  }) as unknown as Promise<Blob>;
}

// 上架管理详情接口
export function getListingApprovalsDetail(prodId: string): AxiosPromise<DetailResponse> {
  return request({
    url: 'data-trade/data-product/seller/' + prodId,
    method: 'get'
  });
}

// 上架
export function approveProductListing(data: any): AxiosPromise<any> {
  return request({
    url: 'data-trade/data-product/seller/listing_submit',
    method: 'post',
    data
  });
}

// 批量上架：入参结构与单条上架一致，prodId -> prodIds（数组）
export function batchListProductListing(data: any): AxiosPromise<any> {
  return request({
    url: 'data-trade/data-product/seller/batch_listing_submit',
    method: 'post',
    data
  });
}

// 下架
export function offlineProductListing(data: { prodId: number; message: string }): AxiosPromise<any> {
  return request({
    url: 'data-trade/data-product/seller/delist',
    method: 'post',
    data
  });
}

// 上下架撤销
export function cancelProductListing(data: { prodId: number }): AxiosPromise<any> {
  return request({
    url: 'data-trade/data-product/seller/withdraw',
    method: 'post',
    data
  });
}

// 更新数据产品
export function updateDataProduct(data: any): AxiosPromise<any> {
  return request({
    url: 'data-trade/data-product/seller/dataProductUpdate',
    method: 'post',
    data
  });
}

// 查询OSS对象基于id串
export function getOssObjectDownload(ossIds: string): AxiosPromise<any> {
  return request({
    url: 'resource/oss/download/' + ossIds,
    method: 'get',
    responseType: 'blob'
  });
}
