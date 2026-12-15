/**
 * 标题：         index.ts
 * 功能：         卖方数据产品管理接口
 * 说明：         page / draft / submit / 草稿详情等
 * 当前版本：     1.1
 * 创建人：       yaolei
 * 创建信息：     Created on 2026-12-04
 */
import request from '@/utils/request';
import type { AxiosPromise } from 'axios';
import type {
  DataProductDraftBo,
  DataProductDraftDetailVo,
  DataProductResourceOption,
  SellerDataProductPageResponse,
  SellerDataProductQuery
} from './types';

const MANAGE_BASE = 'data-trade/data-product/manage';

/**
 * 数据产品统一管理分页列表
 * Body：productName、accessMethod、dataType；Query：pageNum、pageSize
 */
export function getSellerDataProductPage(query?: SellerDataProductQuery): AxiosPromise<SellerDataProductPageResponse> {
  const { pageNum, pageSize, productName, accessMethod, dataType } = query || {};
  return request({
    url: `${MANAGE_BASE}/page`,
    method: 'post',
    params: { pageNum, pageSize },
    data: { productName, accessMethod, dataType },
    headers: { repeatSubmit: false }
  });
}

/**
 * 关联数据资源下拉选项
 * GET /data-product/manage/resource-options
 */
export function listSellerDataProductResourceOptions(): AxiosPromise<DataProductResourceOption[]> {
  return request({
    url: `${MANAGE_BASE}/resource-options`,
    method: 'get'
  });
}

/** 暂存数据产品草稿 */
export function saveSellerDataProductDraft(data: DataProductDraftBo): AxiosPromise<number | void> {
  return request({
    url: `${MANAGE_BASE}/draft`,
    method: 'post',
    data
  });
}

/** 草稿详情 */
export function getSellerDataProductDraft(draftId: number): AxiosPromise<DataProductDraftDetailVo> {
  return request({
    url: `${MANAGE_BASE}/draft/${draftId}`,
    method: 'get'
  });
}

/** 提交数据产品登记 */
export function submitSellerDataProduct(data: DataProductDraftBo): AxiosPromise<number | void> {
  return request({
    url: `${MANAGE_BASE}/submit`,
    method: 'post',
    data
  });
}

/** 登记更新 */
export function updateSellerDataProduct(data: DataProductDraftBo): AxiosPromise<number | void> {
  return request({
    url: `${MANAGE_BASE}/update`,
    method: 'post',
    data
  });
}

/** 数据产品批量登记 */
export function importSellerDataProductBatch(file: File): AxiosPromise<void> {
  const formData = new FormData();
  formData.append('file', file);
  return request({
    url: `${MANAGE_BASE}/batch-submit`,
    method: 'post',
    data: formData,
    headers: { 'Content-Type': 'multipart/form-data' }
  });
}