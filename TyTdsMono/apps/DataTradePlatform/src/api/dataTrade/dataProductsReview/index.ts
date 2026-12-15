/**
 * 标题：      dataProductsReview/index.ts
 * 功能：      数据产品登记审核接口封装
 * 说明：      对接 Apifox「数据交易模块平台 / 数据产品相关接口 / 数据产品登记审核」
 *            路径前缀：/data-trade/data-product/register/**
 *            能力：分页列表、状态统计、详情、导出、通过、驳回、提交登记
 *  修改人：       郭旭东
 *  修改时间：     2026-07-25
 *  修改内容：     新增登记审核 list/count/detail/export/approve/reject/submit 接口
 *  修改人：       郭旭东
 *  修改时间：     2026-09-13
 *  修改内容：     列表/统计关闭 repeatSubmit，避免连点分页/查询误报「请勿重复提交」
 */
import request from '@/utils/request';
import type {
  ProductApprovalActionResult,
  ProductApprovalAuditBo,
  ProductApprovalDetailResult,
  ProductApprovalListResult,
  ProductApprovalQuery,
  ProductApprovalStatisticsResult,
  ProductApprovalSubmitBo,
  ProductRegisterBatchAuditBo
} from './types';

const baseUrl = '/data-trade';

const splitPageQuery = (query?: ProductApprovalQuery) => {
  const { pageNum, pageSize, orderByColumn, isAsc, ...filter } = query || {};
  return {
    params: {
      pageNum,
      pageSize,
      orderByColumn,
      isAsc
    },
    data: filter
  };
};

/**
 * 分页列表
 * POST /data-trade/data-product/register/page
 */
export const listProductApproval = (query?: ProductApprovalQuery): Promise<ProductApprovalListResult> => {
  const { params, data } = splitPageQuery(query);
  return request({
    url: `${baseUrl}/data-product/register/page`,
    method: 'post',
    params,
    data,
    headers: {
      repeatSubmit: false
    }
  });
};

/**
 * 状态统计
 * POST /data-trade/data-product/register/count
 */
export const getProductApprovalStatistics = (query?: ProductApprovalQuery): Promise<ProductApprovalStatisticsResult> => {
  const { data } = splitPageQuery(query);
  return request({
    url: `${baseUrl}/data-product/register/count`,
    method: 'post',
    data,
    headers: {
      repeatSubmit: false
    }
  });
};

/**
 * 详情
 * GET /data-trade/data-product/register/{recordId}
 */
export const getProductApprovalDetail = (recordId: string | number): Promise<ProductApprovalDetailResult> => {
  return request({
    url: `${baseUrl}/data-product/register/${recordId}`,
    method: 'get'
  });
};

/**
 * 导出
 * POST /data-trade/data-product/register/export
 */
export const exportProductApproval = (query?: ProductApprovalQuery): Promise<Blob> => {
  const { data } = splitPageQuery(query);
  return request({
    url: `${baseUrl}/data-product/register/export`,
    method: 'post',
    data,
    responseType: 'blob'
  });
};

/**
 * 审批通过
 * POST /data-trade/data-product/register/approve
 */
export const approveProductApproval = (data: ProductApprovalAuditBo): Promise<ProductApprovalActionResult> => {
  return request({
    url: `${baseUrl}/data-product/register/approve`,
    method: 'post',
    data
  });
};

/**
 * 审批驳回
 * POST /data-trade/data-product/register/reject
 */
export const rejectProductApproval = (data: ProductApprovalAuditBo): Promise<ProductApprovalActionResult> => {
  return request({
    url: `${baseUrl}/data-product/register/reject`,
    method: 'post',
    data
  });
};

/**
 * 提交登记审批（门户侧）
 * POST /data-trade/data-product/register/submit
 */
export const submitProductApproval = (data: ProductApprovalSubmitBo): Promise<ProductApprovalActionResult> => {
  return request({
    url: `${baseUrl}/data-product/register/submit`,
    method: 'post',
    data
  });
};

/**
 * 批量审批
 * POST /data-trade/data-product/register/batch-audit
 */
export const batchAuditProductApproval = (data: ProductRegisterBatchAuditBo): Promise<ProductApprovalActionResult> => {
  return request({
    url: `${baseUrl}/data-product/register/batch-audit`,
    method: 'post',
    data
  });
};
