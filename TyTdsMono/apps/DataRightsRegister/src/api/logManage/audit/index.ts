/**
 * 标题：      api/logManage/audit/index.ts
 * 功能：      日志审计 接口
 * 说明：      基础支撑平台-日志管理-日志审计（/data-trade/operLog/audit/*）
 * 当前版本：  1.1
 * 创建信息：  Created by 郭旭东 on 2026-08-03
 * 修改记录：
 * 修改人：        杨一良
 *   -  2026-08-03：补充审计列表/详情/导出与操作追溯 mock
 *   -  2026-08-14：联调替换为真实接口
 * 修改人：        沈鑫
 *   -  2026-12-08：从基础支撑平台复制日志管理模块至数据交易平台；接口网关前缀适配为 /data-trade，并按目标平台规范格式化及补充 lint 兼容注释（功能逻辑保持一致）；从数据交易平台复刻至产权登记系统（接口前缀沿用 /data-trade）
 */

import request from '@/utils/request';
import type { AxiosPromise } from 'axios';
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import type { AuditLogQuery, AuditLogVo, AuditTraceQuery } from './types';

export * from './types';

const BASE_URL = '/data-trade/operLog';

/**
 * 分页查询审计日志列表
 * 接口路径：GET /data-trade/operLog/audit/list
 */
export const listAuditLog = (query: AuditLogQuery) => {
  return request({
    url: `${BASE_URL}/audit/list`,
    method: 'get',
    params: query
  });
};

/**
 * 获取审计日志详情
 * 接口路径：GET /data-trade/operLog/audit/info/{id}
 */
export const getAuditLog = (id: string | number): AxiosPromise<{ data: AuditLogVo } | AuditLogVo> => {
  return request({
    url: `${BASE_URL}/audit/info/${id}`,
    method: 'get'
  });
};

/**
 * 导出审计日志（配合 proxy.download）
 * 接口路径：POST /data-trade/operLog/audit/export
 */
export const AUDIT_LOG_EXPORT_URL = 'data-trade/operLog/audit/export';

/**
 * 日志操作追溯
 * 接口路径：GET /data-trade/operLog/traceability
 */
export const traceAuditLog = (query: Record<string, any>) => {
  return request({
    url: `${BASE_URL}/traceability`,
    method: 'get',
    params: query
  });
};
