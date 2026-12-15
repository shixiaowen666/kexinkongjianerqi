/**
 * 标题：      api/logManage/archive/policy/index.ts
 * 功能：      清理策略 接口
 * 说明：      基础支撑平台-日志管理-清理归档-清理策略（/trustspace-server-data-delivery/logCleanStrategy*）
 * 当前版本：  1.1
 * 创建信息：  Created by 郭旭东 on 2026-08-03
 * 修改记录：
 * 修改人：        杨一良
 *   -  2026-08-03：补充策略 CRUD/启停与执行记录 mock
 *   -  2026-08-13：联调替换为真实接口
 */
import request from '@/utils/request';
import type { AxiosPromise } from 'axios';
import type {
  CleanupExecRecordListResult,
  CleanupExecRecordQuery,
  CleanupExecRecordVo,
  CleanupPolicyForm,
  CleanupPolicyListResult,
  CleanupPolicyQuery,
  CleanupPolicyVo
} from './types';

export * from './types';

const STRATEGY_BASE = '/trustspace-server-data-delivery/logCleanStrategy';
const RECORD_BASE = '/trustspace-server-data-delivery/logCleanStrategyRecord';

/**
 * 分页查询清理策略列表
 * GET /trustspace-server-data-delivery/logCleanStrategy/list
 */
export const listCleanupPolicy = (query: CleanupPolicyQuery): AxiosPromise<CleanupPolicyListResult> => {
  return request({
    url: `${STRATEGY_BASE}/list`,
    method: 'get',
    params: query
  });
};

/**
 * 获取清理策略详情
 * GET /trustspace-server-data-delivery/logCleanStrategy/{cleanStrategyId}
 */
export const getCleanupPolicy = (cleanStrategyId: string | number): AxiosPromise<{ data: CleanupPolicyVo }> => {
  return request({
    url: `${STRATEGY_BASE}/${cleanStrategyId}`,
    method: 'get'
  });
};

/**
 * 新增清理策略
 * POST /trustspace-server-data-delivery/logCleanStrategy
 */
export const addCleanupPolicy = (data: CleanupPolicyForm) => {
  return request({
    url: STRATEGY_BASE,
    method: 'post',
    data
  });
};

/**
 * 修改清理策略
 * PUT /trustspace-server-data-delivery/logCleanStrategy
 */
export const updateCleanupPolicy = (data: CleanupPolicyForm) => {
  return request({
    url: STRATEGY_BASE,
    method: 'put',
    data
  });
};

/**
 * 删除清理策略
 * DELETE /trustspace-server-data-delivery/logCleanStrategy/{cleanStrategyIds}
 */
export const deleteCleanupPolicy = (cleanStrategyIds: string | number | Array<string | number>) => {
  const ids = Array.isArray(cleanStrategyIds) ? cleanStrategyIds.join(',') : cleanStrategyIds;
  return request({
    url: `${STRATEGY_BASE}/${ids}`,
    method: 'put'
  });
};

/**
 * 修改清理策略状态
 * PUT /trustspace-server-data-delivery/logCleanStrategy/changeStatus
 */
export const changeCleanupPolicyStatus = (payload: { cleanStrategyId: string | number; status: string }) => {
  return request({
    url: `${STRATEGY_BASE}/changeStatus`,
    method: 'put',
    data: payload
  });
};

/**
 * 分页查询清理执行记录
 * GET /trustspace-server-data-delivery/logCleanStrategyRecord/list
 */
export const listCleanupExecRecord = (query: CleanupExecRecordQuery): AxiosPromise<CleanupExecRecordListResult> => {
  return request({
    url: `${RECORD_BASE}/list`,
    method: 'get',
    params: query
  });
};

/**
 * 获取清理执行记录详情
 * GET /trustspace-server-data-delivery/logCleanStrategyRecord/{cleanStrategyRecordId}
 */
export const getCleanupExecRecord = (cleanStrategyRecordId: string | number): AxiosPromise<{ data: CleanupExecRecordVo }> => {
  return request({
    url: `${RECORD_BASE}/${cleanStrategyRecordId}`,
    method: 'get'
  });
};

/**
 * 删除清理执行记录
 * DELETE /trustspace-server-data-delivery/logCleanStrategyRecord/{cleanStrategyRecordIds}
 */
export const deleteCleanupExecRecord = (recordIds: string | number | Array<string | number>) => {
  const ids = Array.isArray(recordIds) ? recordIds.join(',') : recordIds;
  return request({
    url: `${RECORD_BASE}/${ids}`,
    method: 'put'
  });
};
