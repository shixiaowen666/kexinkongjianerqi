/**
 * 标题：      productApproval/index.ts
 * 功能：      数据产品登记审核接口
 * 说明：      对接 Apifox「数据相关接口 / 数据产品登记审核」
 *            路径对齐 /basic-support/data-product/register/**
 * 修改记录：
 *   - 2026-09-13：列表/统计关闭 repeatSubmit，避免连点分页/查询误报「请勿重复提交」
 *   - 2026-10-27：新增批量审批接口 batchAuditProductApproval（支持公示字段）
 */
import request from '@/utils/request';
import type {
  DataProductRegisterBatchAuditBo,
  ProductApprovalActionResult,
  ProductApprovalAuditBo,
  ProductApprovalDetailResult,
  ProductApprovalListResult,
  ProductApprovalQuery,
  ProductApprovalStatisticsResult,
  ProductApprovalSubmitBo
} from './types';

const baseUrl = '/basic-support';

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
 * POST /basic-support/data-product/register/page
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
 * POST /basic-support/data-product/register/count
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
 * GET /basic-support/data-product/register/{recordId}
 */
export const getProductApprovalDetail = (recordId: string | number): Promise<ProductApprovalDetailResult> => {
  return request({
    url: `${baseUrl}/data-product/register/${recordId}`,
    method: 'get'
  });
};

/**
 * 导出
 * POST /basic-support/data-product/register/export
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
 * POST /basic-support/data-product/register/approve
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
 * POST /basic-support/data-product/register/reject
 */
export const rejectProductApproval = (data: ProductApprovalAuditBo): Promise<ProductApprovalActionResult> => {
  return request({
    url: `${baseUrl}/data-product/register/reject`,
    method: 'post',
    data
  });
};

/**
 * 数据产品登记批量审批
 * POST /basic-support/data-product/register/batch-audit
 * @param data recordIds + approved + message（通过时附 allowPublicity / publicityDays）
 */
export const batchAuditProductApproval = (data: DataProductRegisterBatchAuditBo): Promise<ProductApprovalActionResult> => {
  return request({
    url: `${baseUrl}/data-product/register/batch-audit`,
    method: 'post',
    data
  });
};

/**
 * 提交登记审批（门户侧）
 * POST /basic-support/data-product/register/submit
 */
export const submitProductApproval = (data: ProductApprovalSubmitBo): Promise<ProductApprovalActionResult> => {
  return request({
    url: `${baseUrl}/data-product/register/submit`,
    method: 'post',
    data
  });
};
