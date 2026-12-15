import request from '@/utils/request';
import type { EvDepositSearchActionResult } from './types';

const baseUrl = 'basic-support';

/**
 * 对业务日志存证执行哈希对比校验。
 * @author anran
 * @date 2026-08-13
 */
export const verifyEvDepositBizLogHash = (evLogId: string | number): Promise<EvDepositSearchActionResult> => {
  return request({
    url: `${baseUrl}/depositBizLog/hash/${evLogId}`,
    method: 'get'
  });
};

/**
 * 对失败的业务日志存证重新发起上链。
 * @author anran
 * @date 2026-08-13
 */
export const rechainEvDepositBizLog = (evLogId: string | number): Promise<EvDepositSearchActionResult> => {
  return request({
    url: `${baseUrl}/depositBizLog/reChain/${evLogId}`,
    method: 'get'
  });
};

export * from './types';
