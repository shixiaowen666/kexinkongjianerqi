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
