/**
 * 标题：      api/connector/available.ts
 * 功能：      当前登录用户可用连接器列表
 * 说明：      GET /data-trade/connConnector/available（启用且双方审批完成）
 *            经办按 dataScope 过滤；非经办按当前主体 identityId
 * 当前版本：   1.0
 * 开发信息：   Created by 郭旭东 2026-09-09
 */
import type { AxiosPromise } from 'axios';
import request from '@/utils/request';

/**
 * 可用连接器项（工作台「选择连接器」）
 */
export interface AvailableConnectorVO {
  /** 连接器主键 */
  connectorId?: number | string;
  /** 连接器名称 */
  connectorName?: string;
  /** 连接器身份标识 */
  identityId?: string;
  /** SAAS / 业务登录跳转地址 */
  loginUrl?: string;
  /** 接入地址 */
  accessAddr?: string;
  /** 跳转字段别名（兼容不同环境返回） */
  jumpUrl?: string;
  redirectUrl?: string;
  url?: string;
  link?: string;
  address?: string;
  entryUrl?: string;
  [key: string]: unknown;
}

/**
 * 查询当前登录用户可用连接器（启用且双方审批完成）
 */
export const listAvailableConnectors = (): AxiosPromise<AvailableConnectorVO[] | AvailableConnectorVO> => {
  return request({
    url: '/data-trade/connConnector/available',
    method: 'get'
  });
};

/**
 * 归一化列表响应（兼容 data 为数组 / 单对象 / rows）
 */
export const normalizeAvailableConnectorList = (payload: unknown): AvailableConnectorVO[] => {
  if (Array.isArray(payload)) {
    return payload as AvailableConnectorVO[];
  }
  if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>;
    if (Array.isArray(obj.data)) {
      return obj.data as AvailableConnectorVO[];
    }
    if (Array.isArray(obj.rows)) {
      return obj.rows as AvailableConnectorVO[];
    }
    if (obj.connectorId != null || obj.connectorName != null || obj.identityId != null) {
      return [obj as AvailableConnectorVO];
    }
  }
  return [];
};
