import request from '@/utils/request';
import type {
  EvDepositMainDetailRequest,
  EvDepositMainDetailResult,
  EvDepositMainActionResult,
  EvDepositMainPageQuery,
  EvDepositMainPageResult,
  EvDepositStatInfoQuery,
  EvDepositStatInfoResult
} from './types';

const baseUrl = 'basic-support';

/**
 * 查询存证全生命周期列表
 * @author anran
 * @date 2026-08-12
 */
export const queryEvDepositMainList = (query?: EvDepositMainPageQuery): Promise<EvDepositMainPageResult> => {
  return request({
    url: `${baseUrl}/depositMain/queryList`,
    method: 'get',
    params: query
  });
};

/**
 * 查询存证全生命周期列表-存证记录列表
 * @author anran
 * @date 2026-08-18
 */
export const listEvDepositMain = (query?: EvDepositMainPageQuery): Promise<EvDepositMainPageResult> => {
  return request({
    url: `${baseUrl}/depositMain/list`,
    method: 'get',
    params: query
  });
};

/**
 * 获取存证全生命周期详细信息
 * @author anran
 * @date 2026-08-12
 */
export const getEvDepositMainDetail = ({ evId }: EvDepositMainDetailRequest): Promise<EvDepositMainDetailResult> => {
  return request({
    url: `${baseUrl}/depositBizLog/${evId}`,
    method: 'get'
  });
};

/**
 * 哈希对比校验
 * @author anran
 * @date 2026-08-12
 */
export const verifyEvDepositMainHash = (evId: string | number): Promise<EvDepositMainActionResult> => {
  return request({
    url: `${baseUrl}/depositMain/hash/${evId}`,
    method: 'get'
  });
};

/**
 * 重新上链存证
 * @author anran
 * @date 2026-08-12
 */
export const rechainEvDepositMain = (evId: string | number): Promise<EvDepositMainActionResult> => {
  return request({
    url: `${baseUrl}/depositMain/reChain/${evId}`,
    method: 'get'
  });
};

/**
 * 查询存证检索与分析统计信息
 * @author anran
 * @date 2026-08-13
 */
export const getEvDepositStatInfo = (query?: EvDepositStatInfoQuery): Promise<EvDepositStatInfoResult> => {
  return request({
    url: `${baseUrl}/depositMain/statInfo`,
    method: 'get',
    params: query
  });
};
