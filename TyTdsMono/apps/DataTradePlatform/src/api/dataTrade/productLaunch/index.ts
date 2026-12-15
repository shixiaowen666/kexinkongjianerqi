/*
  标题：         index.ts
  功能：         数据产品上架审核API接口
  说明：         数据产品上架审核相关的API函数定义
  当前版本：     1.0
  创建信息：     Created by 李杰 on 2026-07-08
  修改记录：
  修改人：        李杰
    -  2026-07-08：初始化API接口
    -  2026-07-08：对接查询数据产品上架分页列表接口
    -  2026-07-08：对接数据产品上架审批通过/驳回专用接口(替换通用工作流接口)
    -  2026-07-08：审批接口参数改为prodId为主,taskId可选,后端自动查询当前待办任务
    -  2026-07-16：更新详情接口,使用recordId作为参数
    -  2026-07-16：更新导出接口为POST方法,参数放在requestBody中
    -  2026-07-16：更新审批接口,新增recordId参数(必填),prodId改为可选
  修改人：        郭旭东
  修改时间：      2026-09-16
  修改内容：      列表/统计关闭 repeatSubmit，避免连点查询误报「请勿重复提交」
 */

import request from '@/utils/request';
import type {
  ProductListingBatchAuditBo,
  ProductListingQueryParams,
  ProductListingApprovalVo,
  TableDataInfo,
  ProductListingStatisticsVo
} from './types';

/**
 * 查询数据产品上架分页列表
 * @param query 查询条件(包含分页参数)
 */
export const fetchProductListingList = (query: ProductListingQueryParams): Promise<TableDataInfo<ProductListingApprovalVo>> => {
  // 提取分页和排序参数到query string
  const { pageNum, pageSize, orderByColumn, isAsc, ...bodyParams } = query;

  return request({
    url: '/data-trade/data-product/listing-approvals/page',
    method: 'post',
    params: {
      pageNum,
      pageSize,
      orderByColumn,
      isAsc
    },
    data: bodyParams,
    headers: {
      repeatSubmit: false
    }
  });
};

/**
 * 统计数据产品上架数量
 * @param query 查询条件(不含分页参数)
 */
export const fetchProductListingCount = (
  query: Omit<ProductListingQueryParams, 'pageNum' | 'pageSize' | 'orderByColumn' | 'isAsc'>
): Promise<{ data: ProductListingStatisticsVo }> => {
  return request({
    url: '/data-trade/data-product/listing-approvals/count',
    method: 'post',
    data: query,
    headers: {
      repeatSubmit: false
    }
  });
};

/**
 * 查询数据产品上架审核详情
 * @param recordId 记录ID
 */
export const getProductListingDetail = (recordId: string | number): Promise<{ data: ProductListingApprovalVo }> => {
  return request({
    url: `/data-trade/data-product/listing-approvals/${recordId}`,
    method: 'get'
  });
};

/**
 * 导出数据产品上架列表
 * @param query 查询条件
 */
export const exportProductListingList = (
  query: Omit<ProductListingQueryParams, 'pageNum' | 'pageSize' | 'orderByColumn' | 'isAsc'>
): Promise<any> => {
  return request({
    url: '/data-trade/data-product/listing-approvals/export',
    method: 'post',
    data: query,
    responseType: 'blob'
  });
};

/**
 * 数据产品上架审批通过 - 专用接口
 * @param data 审批参数
 */
export const approveProductListing = (data: {
  prodId?: number | string; // 产品ID (支持字符串避免精度丢失,可选)
  recordId: number | string; // 记录ID (必填,支持字符串避免精度丢失)
  taskId?: number; // 工作流任务ID(可选,不传时后端自动查询)
  message?: string; // 审批意见(可选)
}): Promise<void> => {
  return request({
    url: '/data-trade/data-product/listing-approvals/approve',
    method: 'post',
    data
  });
};

/**
 * 数据产品上架审批驳回 - 专用接口
 * @param data 驳回参数
 */
export const rejectProductListing = (data: {
  prodId?: number | string; // 产品ID (支持字符串避免精度丢失,可选)
  recordId: number | string; // 记录ID (必填,支持字符串避免精度丢失)
  taskId?: number; // 工作流任务ID(可选,不传时后端自动查询)
  message: string; // 驳回原因(必填)
}): Promise<void> => {
  return request({
    url: '/data-trade/data-product/listing-approvals/reject',
    method: 'post',
    data
  });
};

/**
 * 下载OSS对象存储文件
 * @param ossId OSS对象ID
 * @returns 文件blob
 */
export const downloadOssFile = (ossId: string | number) => {
  return request({
    url: `/resource/oss/download/${ossId}`,
    method: 'get',
    responseType: 'blob'
  });
};

/**
 * 数据产品上架审核批量审批
 * POST /data-trade/data-product/listing-approvals/batch-audit
 * @param data 批量审批参数
 */
export const batchAuditProductListing = (data: ProductListingBatchAuditBo): Promise<void> => {
  return request({
    url: '/data-trade/data-product/listing-approvals/batch-audit',
    method: 'post',
    data
  });
};
