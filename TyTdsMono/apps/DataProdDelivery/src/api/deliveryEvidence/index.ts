/**
 * 标题：      api/deliveryEvidence/index.ts
 * 功能：      交付存证 API
 * 说明：      数据产品交付平台-交付存证；对接 /data-trade/depositOrder*
 * 当前版本：  2.0
 * 创建信息：  Created by 郭旭东 on 2026-08-03
 * 修改记录：
 * 修改人：        郭旭东
 * 修改时间：      2026-08-21
 * 修改内容：      联调真实接口，移除 Mock
 * 修改人：        郭旭东
 * 修改时间：      2026-08-26
 * 修改内容：      补充重新上链接口（存证失败）
 * 修改人：        郭旭东
 * 修改时间：      2026-09-15
 * 修改内容：      重新上链改为 /depositOrder/reChain/{evOrderId}
 */

import request from '@/utils/request';
import type {
  DeliveryEvidenceDetailResult,
  DeliveryEvidenceDetailVO,
  DeliveryEvidenceHashCheckResult,
  DeliveryEvidenceListResult,
  DeliveryEvidenceQuery,
  DeliveryEvidenceVO
} from './types';

export type {
  DeliveryEvidenceDetailResult,
  DeliveryEvidenceDetailVO,
  DeliveryEvidenceHashCheckResult,
  DeliveryEvidenceListResult,
  DeliveryEvidenceQuery,
  DeliveryEvidenceVO,
  EvCertStatus
} from './types';

const BASE = '/data-delivery';

/** 将可能的 number/string ID 统一为 string，避免雪花精度丢失 */
function normalizeIdFields<T extends Record<string, any>>(row: T): T {
  const keys = ['evOrderId', 'evOrderLogId', 'orderId', 'blockNumber'] as const;
  const next = { ...row };
  keys.forEach((key) => {
    if (next[key] != null && next[key] !== '') {
      (next as any)[key] = String(next[key]);
    }
  });
  return next;
}

/**
 * 分页查询交付存证列表
 * GET /data-delivery/depositOrder/queryList
 */
export function listDeliveryEvidence(query: DeliveryEvidenceQuery): Promise<DeliveryEvidenceListResult> {
  return request({
    url: `${BASE}/depositOrder/queryList`,
    method: 'get',
    params: query
  }).then((res: DeliveryEvidenceListResult) => ({
    ...res,
    rows: (res.rows || []).map((row) => normalizeIdFields(row as DeliveryEvidenceVO)),
    total: Number(res.total) || 0
  }));
}

/**
 * 查询交付存证详情
 * GET /data-delivery/depositOrder/{evOrderId}
 */
export function getDeliveryEvidenceDetail(evOrderId: string | number): Promise<DeliveryEvidenceDetailResult> {
  return request({
    url: `${BASE}/depositOrder/${evOrderId}`,
    method: 'get'
  }).then((res: any) => {
    // 拦截器返回整包 { code, msg, data }；兼容少数场景直接返回 data
    const payload = (res?.data ?? res) as DeliveryEvidenceDetailVO;
    return {
      code: res?.code ?? 200,
      msg: res?.msg,
      data: normalizeIdFields(payload || ({} as DeliveryEvidenceDetailVO))
    };
  });
}

/**
 * 哈希对比核验
 * GET /data-delivery/depositOrder/hash/{evOrderId}
 * @returns data=true 表示一致
 */
export function checkDeliveryEvidenceHash(evOrderId: string | number): Promise<DeliveryEvidenceHashCheckResult> {
  return request({
    url: `${BASE}/depositOrder/hash/${evOrderId}`,
    method: 'get'
  });
}

/**
 * 下载存证包
 * POST /data-delivery/depositOrderLog/export
 * @description Apifox 定义为 query 传参；返回文件流
 */
export function downloadDeliveryEvidencePackage(params: {
  evOrderId?: string | number;
  evOrderLogId?: string | number;
  orderId?: string;
}): Promise<Blob> {
  return request({
    url: `${BASE}/depositOrderLog/export`,
    method: 'post',
    params,
    responseType: 'blob'
  }) as Promise<Blob>;
}

/**
 * 重新上链存证（存证失败）
 * GET /data-delivery/depositOrder/reChain/{evOrderId}
 * @param evOrderId 存证订单 ID
 */
export function reChainDeliveryEvidence(evOrderId: string | number) {
  return request({
    url: `${BASE}/depositOrder/reChain/${evOrderId}`,
    method: 'get'
  });
}
