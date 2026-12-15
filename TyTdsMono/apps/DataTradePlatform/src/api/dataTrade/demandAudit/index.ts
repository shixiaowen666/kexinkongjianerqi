/*
 * 标题：      demandAudit/index.ts
 * 功能：      平台侧需求审核 API
 * 说明：      包含需求审核列表与不同审核场景的提交流程接口
 * 当前版本：   1.0
 * 创建信息：   Created by anran on 2026-07-24
 * 修改记录：
 */
import request from '@/utils/request';
import type {
  BatchDemandAuditBo,
  BatchDemandAuditItem,
  DemandAuditDemandPayload,
  DemandAuditListQuery,
  DemandAuditListResponse,
  DemandAuditResponsePlanPayload
} from './type';

export type {
  BatchDemandAuditBo,
  BatchDemandAuditItem,
  DemandAuditDemandPayload,
  DemandAuditListQuery,
  DemandAuditListResponse,
  DemandAuditResponseItem,
  DemandAuditResponsePlanPayload,
  DemandAuditResponseVO
} from './type';

/**
 * 平台管理后台审核列表
 * @author anran
 * @date 2026-07-21
 * @param query 查询条件
 * @returns {*}
 */
export const listDemandAudit = (query?: DemandAuditListQuery): Promise<DemandAuditListResponse> => {
  return request({
    url: '/data-trade/trade/demand/flow/reviewList',
    method: 'get',
    params: query
  });
};

/**
 * 管理方审核普通需求
 * @author anran
 * @date 2026-07-21
 * @param demandId 需求ID
 * @param data 审核参数
 * @returns {*}
 */
export const auditCommonDemand = (demandId: number | string, data: DemandAuditDemandPayload) => {
  return request({
    url: `/data-trade/trade/demand/flow/auditDemand/${demandId}`,
    method: 'post',
    data
  });
};

/**
 * 管理方审核下架需求
 * @author anran
 * @date 2026-07-21
 * @param demandId 需求ID
 * @param data 审核参数
 * @returns {*}
 */
export const auditDownDemand = (demandId: number | string, data: DemandAuditDemandPayload) => {
  return request({
    url: `/data-trade/trade/demand/flow/auditDown/${demandId}`,
    method: 'post',
    data
  });
};

/**
 * 管理方审核上架需求
 * @author anran
 * @date 2026-07-21
 * @param demandId 需求ID
 * @param data 审核参数
 * @returns {*}
 */
export const auditUpDemand = (demandId: number | string, data: DemandAuditDemandPayload) => {
  return request({
    url: `/data-trade/trade/demand/flow/auditUp/${demandId}`,
    method: 'post',
    data
  });
};

/**
 * 管理方审核数商响应方案
 * @author anran
 * @date 2026-07-21
 * @param data 审核参数
 * @returns {*}
 */
export const auditResponsePlan = (data: DemandAuditResponsePlanPayload) => {
  return request({
    url: '/data-trade/trade/demand/response/auditResponsePlan',
    method: 'post',
    data
  });
};

/**
 * 管理方批量审核需求发布、上架、下架或响应方案
 * POST /data-trade/trade/demand/flow/batchAudit
 * @param data 批量审核参数
 */
export const batchAuditDemand = (data: BatchDemandAuditBo) => {
  return request({
    url: '/data-trade/trade/demand/flow/batchAudit',
    method: 'post',
    data
  });
};
