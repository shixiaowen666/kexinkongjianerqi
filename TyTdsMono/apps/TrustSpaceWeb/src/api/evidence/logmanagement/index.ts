import request from '@/utils/request';
import type { EvDepositBizLogDetailRequest, EvDepositBizLogDetailResult, EvDepositBizLogPageQuery, EvDepositBizLogPageResult } from './types';

const baseUrl = 'basic-support';

/**
 * 分页查询业务操作日志存证列表
 * @author anran
 * @date 2026-08-13
 */
export const listEvDepositBizLog = (query?: EvDepositBizLogPageQuery): Promise<EvDepositBizLogPageResult> => {
  return request({
    url: `${baseUrl}/depositBizLog/list`,
    method: 'get',
    params: query
  });
};

/**
 * 获取业务操作日志存证详细信息
 * @author anran
 * @date 2026-08-13
 */
export const getEvDepositBizLogDetail = ({ evLogId }: EvDepositBizLogDetailRequest): Promise<EvDepositBizLogDetailResult> => {
  return request({
    url: `${baseUrl}/depositBizLog/${evLogId}`,
    method: 'get'
  });
};

export * from './types';
