/**
 * 标题：      approval/index.ts
 * 功能：      数据资源审批（支撑平台）接口
 * 说明：      对接 Apifox「数据相关接口 / 数据资源管理-支撑平台 / 数据资源审批」
 *            路径对齐 /basic-support/data-resource/**
 * 修改记录：
 *   - 2026-09-13：列表/统计关闭 repeatSubmit，避免连点分页/查询误报「请勿重复提交」
 *   - 2026-10-27：新增批量审批接口 batchAuditResourceApproval
 */
import request from '@/utils/request';
import type {
  DataResourceRegisterBatchAuditBo,
  ResourceApprovalActionResult,
  ResourceApprovalApproveBo,
  ResourceApprovalDetailResult,
  ResourceApprovalListResult,
  ResourceApprovalQuery,
  ResourceApprovalRejectBo,
  ResourceApprovalStatisticsResult
} from './types';

const baseUrl = '/basic-support';

/**
 * 查询数据资源列表
 * POST /basic-support/data-resource/list
 */
export const listResourceApproval = (query?: ResourceApprovalQuery): Promise<ResourceApprovalListResult> => {
  return request({
    url: `${baseUrl}/data-resource/register/list`,
    method: 'post',
    params: query,
    headers: {
      repeatSubmit: false
    }
  });
};

/**
 * 数据资源详细信息
 * GET /basic-support/data-resource/detail/{recordId}
 */
export const getResourceApproval = (recordId: string): Promise<ResourceApprovalDetailResult> => {
  return request({
    url: `${baseUrl}/data-resource/register/detail/${recordId}`,
    method: 'get'
  });
};

/**
 * 数据资源审批通过
 * POST /basic-support/data-resource/approve
 */
export const approveResourceApproval = (data: ResourceApprovalApproveBo): Promise<ResourceApprovalActionResult> => {
  return request({
    url: `${baseUrl}/data-resource/register/approve`,
    method: 'post',
    data
  });
};

/**
 * 数据资源审批驳回
 * POST /basic-support/data-resource/reject
 */
export const rejectResourceApproval = (data: ResourceApprovalRejectBo): Promise<ResourceApprovalActionResult> => {
  return request({
    url: `${baseUrl}/data-resource/register/reject`,
    method: 'post',
    data
  });
};

/**
 * 数据资源导出
 * GET /basic-support/data-resource/export
 */
export const exportResourceApproval = (query?: ResourceApprovalQuery): Promise<Blob> => {
  return request({
    url: `${baseUrl}/data-resource/register/export`,
    method: 'get',
    params: query,
    responseType: 'blob'
  });
};

/**
 * 数据资源登记批量审批
 * POST /basic-support/data-resource/register/batch-audit
 * @param data recordIds + approved + message
 */
export const batchAuditResourceApproval = (data: DataResourceRegisterBatchAuditBo): Promise<ResourceApprovalActionResult> => {
  return request({
    url: `${baseUrl}/data-resource/register/batch-audit`,
    method: 'post',
    data
  });
};

/**
 * 获取审批状态统计数量
 * POST /basic-support/data-resource/statistics
 */
export const getResourceApprovalStatistics = (query?: ResourceApprovalQuery): Promise<ResourceApprovalStatisticsResult> => {
  return request({
    url: `${baseUrl}/data-resource/register/statistics`,
    method: 'post',
    params: query,
    headers: {
      repeatSubmit: false
    }
  });
};
