/**
 * 标题：         index.ts
 * 功能：         卖方数据资源管理接口
 * 说明：         包含资源分页查询、草稿保存/详情、资源登记提交/变更/重置/撤销/删除、批量导入登记
 * 当前版本：     1.1
 * 创建人：       yaolei
 * 创建信息：     Created on 2026-12-02
 * 修改记录：
 * 修改人：       沈鑫
 *   -  2026-12-16：新增登记列表导出接口 exportSellerDataResource（POST /data-resource/manage/export），入参与分页列表一致
 */
import request from '@/utils/request';
import type { AxiosPromise } from 'axios';
import type { DataResourceDraftBo, DataResourceDraftDetailVo, SellerDataResourcePageResponse, SellerDataResourceQuery } from './types';

const MANAGE_BASE = 'data-trade/data-resource/manage';

/**
 * 资源统一管理分页列表（当前登录主体的草稿 + 正式资源）
 */
export function getSellerDataResourcePage(query?: SellerDataResourceQuery): AxiosPromise<SellerDataResourcePageResponse> {
  return request({
    url: `${MANAGE_BASE}/page`,
    method: 'post',
    params: query,
    headers: { repeatSubmit: false }
  });
}

/**
 * 导出数据资源登记列表
 * POST /data-resource/manage/export，入参与分页列表一致，返回文件流
 */
export function exportSellerDataResource(query?: SellerDataResourceQuery): Promise<Blob> {
  return request({
    url: `${MANAGE_BASE}/export`,
    method: 'post',
    params: query,
    responseType: 'blob',
    headers: { repeatSubmit: false }
  }) as unknown as Promise<Blob>;
}

/**
 * 暂存数据资源草稿
 */
export function saveSellerDataResourceDraft(data: DataResourceDraftBo): AxiosPromise<number | void> {
  return request({
    url: `${MANAGE_BASE}/draft`,
    method: 'post',
    data
  });
}

/**
 * 草稿详情
 */
export function getSellerDataResourceDraft(draftId: number): AxiosPromise<DataResourceDraftDetailVo> {
  return request({
    url: `${MANAGE_BASE}/draft/${draftId}`,
    method: 'get'
  });
}

/**
 * 提交数据资源登记（请求体与暂存相同）
 */
export function submitSellerDataResource(data: DataResourceDraftBo): AxiosPromise<number | void> {
  return request({
    url: `${MANAGE_BASE}/submit`,
    method: 'post',
    data
  });
}

/**
 * 登记更新：提交数据资源变更
 * 入参与暂存/登记相同，额外带 resourceId、operationDesc（变更说明）
 */
export function updateSellerDataResource(data: DataResourceDraftBo): AxiosPromise<number | void> {
  return request({
    url: `${MANAGE_BASE}/update`,
    method: 'post',
    data
  });
}

/**
 * 重置登记：将指定数据资源的登记流程重置为初始状态
 * TODO(yaolei)：接口路径为按卖方上架管理命名惯例的占位，待后端提供后调整
 */
export function resetSellerDataResourceRegister(data: { resourceId: number }): AxiosPromise<void> {
  return request({
    url: 'data-trade/data-resource/register/seller/reset',
    method: 'post',
    data
  });
}

/**
 * 登记撤销：撤销已登记的数据资源，唯一标识状态置为「失效」
 * 入参：draftId（主键 id）、operationDesc（撤销原因）
 */
export function cancelSellerDataResourceRegister(data: { draftId: number; operationDesc: string }): AxiosPromise<void> {
  return request({
    url: `${MANAGE_BASE}/close`,
    method: 'post',
    data
  });
}

/**
 * 删除数据资源
 */
export function deleteSellerDataResource(data: { draftId: number }): AxiosPromise<void> {
  return request({
    url: `${MANAGE_BASE}/delete`,
    method: 'post',
    data
  });
}

/**
 * 数据资源批量登记：导入 xlsx 模板文件（二进制流直传）
 * 入参：multipart/form-data，字段 file（模板文件二进制流）
 */
export function importSellerDataResourceBatch(file: File): AxiosPromise<void> {
  const formData = new FormData();
  formData.append('file', file);
  return request({
    url: `${MANAGE_BASE}/batch-submit`,
    method: 'post',
    data: formData,
    headers: { 'Content-Type': 'multipart/form-data' }
  });
}
