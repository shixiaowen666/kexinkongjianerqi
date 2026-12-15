import request from '@/utils/request';
import type { EvDepositSyncPageQuery, EvDepositSyncPageResult } from './types';

const baseUrl = 'basic-support';

/** 分页查询存证同步协同记录列表 @author anran @date 2026-08-12 */
export const listEvDepositSync = (query?: EvDepositSyncPageQuery): Promise<EvDepositSyncPageResult> => {
  return request({
    url: `${baseUrl}/depositSync/list`,
    method: 'get',
    params: query
  });
};
