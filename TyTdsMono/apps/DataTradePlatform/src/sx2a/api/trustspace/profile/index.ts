/**
 * 标题：      api/trustspace/profile/index.ts
 * 功能：      客户需求画像接口（P05）
 * 说明：      路由前缀 /trustspace/profile/**，与 TsCustomerProfileController 一致。
 * 当前版本：   2.0
 * 创建信息：   AI研发(W7) 2026-12-12
 */
import request from '@sx2a/utils/request';
import type { AxiosPromise } from 'axios';
import type { TsCustomerProfileQuery, TsCustomerProfileRefreshVo, TsCustomerProfileVo } from './types';

const BASE = '/trustspace/profile';

const normalize = <T extends Record<string, any>>(q: T): T => {
  const out: Record<string, any> = { ...q };
  Object.keys(out).forEach((k) => {
    if (Array.isArray(out[k])) out[k] = out[k].length ? out[k].join(',') : undefined;
  });
  return out as T;
};

export const listCustomerProfile = (query: TsCustomerProfileQuery): AxiosPromise<TsCustomerProfileVo[]> =>
  request({ url: `${BASE}/list`, method: 'get', params: normalize(query) });

export const getCustomerProfile = (profileId: number | string, withContacts = false): AxiosPromise<TsCustomerProfileVo> =>
  request({ url: `${BASE}/${profileId}`, method: 'get', params: { withContacts } });

export const refreshCustomerProfile = (): AxiosPromise<TsCustomerProfileRefreshVo> => request({ url: `${BASE}/refresh`, method: 'post' });
