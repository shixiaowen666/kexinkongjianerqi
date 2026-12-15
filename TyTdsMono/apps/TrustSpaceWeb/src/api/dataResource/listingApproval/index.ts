/**
 * 标题：      listingApproval/index.ts
 * 功能：      数据产品上架审核接口
 * 说明：      对接 Apifox「数据相关接口 / 数据产品上架审核」
 *            路径对齐 /basic-support/data-product/listing-approvals/**
 * 当前版本：   1.1
 * 创建人：     anran
 * 创建信息：   Created on 2026-07-14
 * 修改记录：
 * 修改人：     沈鑫
 *   -  2026-10-27：新增批量审批接口 batchAuditListingApproval；补充文件头信息块
 */
import request from '@/utils/request';
import type {
  DataProductListingBatchAuditBo,
  ListingApprovalApproveBody,
  ListingApprovalDetailRequest,
  ListingApprovalDetailResult,
  ListingApprovalExportRequest,
  ListingApprovalOperateResult,
  ListingApprovalPageQuery,
  ListingApprovalPageResult,
  ListingApprovalStatisticsResult
} from './types';
const baseUrl = 'basic-support';

/**
 * 分页查询数据产品上架审批列表
 * @author anran
 * @date 2026-07-14
 * @param query
 * @returns {*}
 */
export const listListingApproval = (query?: ListingApprovalPageQuery): Promise<ListingApprovalPageResult> => {
  return request({
    url: `${baseUrl}/data-product/listing-approvals/page`,
    method: 'get',
    params: query
  });
};

/**
 * 查询数据产品上架审批详情
 * @author anran
 * @date 2026-07-14
 * @param recordId
 * @returns {*}
 */
export const getListingApprovalDetail = ({ recordId }: ListingApprovalDetailRequest): Promise<ListingApprovalDetailResult> => {
  return request({
    url: `${baseUrl}/data-product/listing-approvals/${recordId}`,
    method: 'get'
  });
};

/**
 * 数据产品上架审批通过
 * @author anran
 * @date 2026-07-14
 * @param data
 * @returns {*}
 */
export const approveListingApproval = (data: ListingApprovalApproveBody): Promise<ListingApprovalOperateResult> => {
  return request({
    url: `${baseUrl}/data-product/listing-approvals/approve`,
    method: 'post',
    data
  });
};

/**
 * 数据产品上架审批驳回
 * @author anran
 * @date 2026-07-14
 * @param data
 * @returns {*}
 */
export const rejectListingApproval = (data: ListingApprovalApproveBody): Promise<ListingApprovalOperateResult> => {
  return request({
    url: `${baseUrl}/data-product/listing-approvals/reject`,
    method: 'post',
    data
  });
};

/**
 * 导出数据产品上架审批列表
 * @author anran
 * @date 2026-07-14
 * @param data
 * @returns {*}
 */
export const exportListingApproval = (data: ListingApprovalExportRequest): Promise<Blob> => {
  return request({
    url: `${baseUrl}/data-product/listing-approvals/export`,
    method: 'post',
    data,
    responseType: 'blob'
  });
};

/**
 * 数据产品上架批量审批
 * POST /basic-support/data-product/listing-approvals/batch-audit
 * @param data recordIds + approved + message
 */
export const batchAuditListingApproval = (data: DataProductListingBatchAuditBo): Promise<ListingApprovalOperateResult> => {
  return request({
    url: `${baseUrl}/data-product/listing-approvals/batch-audit`,
    method: 'post',
    data
  });
};

/**
 * 查询数据产品上架审批状态统计
 * @author anran
 * @date 2026-07-14
 * @param query
 * @returns {*}
 */
export const countListingApproval = (query?: ListingApprovalPageQuery): Promise<ListingApprovalStatisticsResult> => {
  return request({
    url: `${baseUrl}/data-product/listing-approvals/count`,
    method: 'get',
    params: query
  });
};
