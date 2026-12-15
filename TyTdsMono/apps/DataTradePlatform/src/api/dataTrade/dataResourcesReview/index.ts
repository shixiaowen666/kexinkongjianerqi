import request from '@/utils/request';
import type {
  DataResourceListQuery,
  DataResourceApproveBody,
  DataResourceRejectBody,
  DataResourceRegisterBatchAuditBo
} from './type';

/*
 * 标题：      dataResourcesReview/index.ts
 * 功能：      数据资源审核接口
 * 修改记录：
 *   - 2026-09-13：列表/统计关闭 repeatSubmit，避免连点分页/查询误报「请勿重复提交」
 */

// ==================== 类型（抽离至 type.ts，此处重新导出以保持引用兼容） ====================
export type {
  WorkflowProgressNode,
  WorkflowProgressResult,
  DataResourceBaseVo,
  DataResourceListQuery,
  DataResourceListResponse,
  DataResourceDetailResponse,
  DataResourceApproveBody,
  DataResourceRejectBody,
  DataResourceRegisterBatchAuditBo,
  DataResourceStatisticsResponse
} from './type';

// ==================== API 函数（严格匹配 基础支撑模块平台.openapi.json） ====================

/**
 * 查询数据资源列表
 * POST /data-resource/register/list
 */
export const getDataResourceList = (query?: DataResourceListQuery) => {
  return request({
    url: '/data-trade/data-resource/register/list',
    method: 'post',
    params: query,
    headers: {
      repeatSubmit: false
    }
  });
};

/**
 * 获取数据资源详情
 * GET /data-resource/register/detail/{id}
 */
export const getDataResourceDetail = (id: string | number, params?: { recordId?: string }) => {
  return request({
    url: `/data-trade/data-resource/register/detail/${params?.recordId}`,
    method: 'get',
    params: { resourceId: id, _t: Date.now() }
  });
};

/**
 * 数据资源审批通过
 * POST /data-resource/register/approve
 */
export const approveDataResource = (data: DataResourceApproveBody) => {
  return request({
    url: '/data-trade/data-resource/register/approve',
    method: 'post',
    data
  });
};

/**
 * 数据资源审批驳回
 * POST /data-resource/register/reject
 */
export const rejectDataResource = (data: DataResourceRejectBody) => {
  return request({
    url: '/data-trade/data-resource/register/reject',
    method: 'post',
    data
  });
};

/**
 * 获取审批状态统计数量
 * POST /data-resource/register/statistics
 */
export const getDataResourceStatistics = (query?: DataResourceListQuery) => {
  return request({
    url: '/data-trade/data-resource/register/statistics',
    method: 'post',
    params: query,
    headers: {
      repeatSubmit: false
    }
  });
};

/**
 * 导出数据资源列表
 * POST /data-resource/register/export
 */
export const exportDataResourceList = (query?: DataResourceListQuery) => {
  return request({
    url: '/data-trade/data-resource/register/export',
    method: 'post',
    data: query,
    responseType: 'blob'
  });
};

/**
 * 批量办理数据资源登记申请
 * POST /data-trade/data-resource/register/batch-audit
 */
export const batchAuditDataResource = (data: DataResourceRegisterBatchAuditBo) => {
  return request({
    url: '/data-trade/data-resource/register/batch-audit',
    method: 'post',
    data
  });
};
