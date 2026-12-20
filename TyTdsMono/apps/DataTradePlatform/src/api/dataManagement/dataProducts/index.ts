/**
 * 标题：         index.ts
 * 功能：         卖方数据产品管理接口
 * 说明：         page / draft / submit / 草稿详情等
 * 当前版本：     1.4
 * 创建人：       yaolei
 * 创建信息：     Created on 2026-12-04
 * 修改记录：
 * 修改人：       沈鑫
 *   -  2026-12-16：新增登记列表导出接口 exportSellerDataProduct（POST /data-product/manage/export），入参与分页列表一致
 */
import request from '@/utils/request';
import type { AxiosPromise } from 'axios';
import type {
  DataProductDraftBo,
  DataProductDraftDetailVo,
  DataProductResourceOption,
  SellerDataProductBatchSubmitPayload,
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
 * 导出数据产品登记列表
 * POST /data-product/manage/export，入参与分页列表一致（分页走 Query，筛选走 Body），返回文件流
 */
export function exportSellerDataProduct(query?: SellerDataProductQuery): Promise<Blob> {
  const { pageNum, pageSize, productName, accessMethod, dataType } = query || {};
  return request({
    url: `${MANAGE_BASE}/export`,
    method: 'post',
    params: { pageNum, pageSize },
    data: { productName, accessMethod, dataType },
    responseType: 'blob',
    headers: { repeatSubmit: false }
  }) as unknown as Promise<Blob>;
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

/**
 * 登记撤销：撤销已登记的数据产品，唯一标识状态置为「失效」
 * 入参：draftId（主键 id）、operationDesc（撤销原因）
 * POST /data-product/manage/close
 */
export function cancelSellerDataProductRegister(data: { draftId: number; operationDesc: string }): AxiosPromise<void> {
  return request({
    url: `${MANAGE_BASE}/close`,
    method: 'post',
    data
  });
}

/**
 * 删除数据产品草稿
 * PUT /data-product/manage/draft/{draftId}/delete
 */
export function deleteSellerDataProduct(draftId: number): AxiosPromise<void> {
  return request({
    url: `${MANAGE_BASE}/draft/${draftId}/delete`,
    method: 'put'
  });
}

/**
 * 数据产品批量登记
 * multipart：file、dataSampleOssId、complianceAndLegalStatementOssId、dataSourceStatementOssId、productImgOssIds（可重复字段）
 */
export function importSellerDataProductBatch(payload: SellerDataProductBatchSubmitPayload): AxiosPromise<void> {
  const formData = new FormData();
  formData.append('file', payload.file);
  formData.append('dataSampleOssId', payload.dataSampleOssId);
  formData.append('complianceAndLegalStatementOssId', payload.complianceAndLegalStatementOssId);
  formData.append('dataSourceStatementOssId', payload.dataSourceStatementOssId);
  payload.productImgOssIds.forEach((ossId) => {
    formData.append('productImgOssIds', ossId);
  });
  return request({
    url: `${MANAGE_BASE}/batch-submit`,
    method: 'post',
    data: formData
  });
}
