/**
 * 标题：      api/trustspace/capability/index.ts
 * 功能：      生态能力目录接口（list / {id} / add / edit / toggle）
 * 说明：      路由前缀 /trustspace/capability/**，与 TsCapabilityController 一致。
 * 当前版本：   2.0
 * 创建信息：   AI研发(W3) 2026-12-12
 */
import request from '@sx2a/utils/request';
import type { AxiosPromise } from 'axios';
import type { TsCapabilityBo, TsCapabilityQuery, TsCapabilityVo } from './types';

const BASE = '/trustspace/capability';

const normalize = <T extends Record<string, any>>(q: T): T => {
  const out: Record<string, any> = { ...q };
  Object.keys(out).forEach((k) => {
    if (Array.isArray(out[k])) out[k] = out[k].length ? out[k].join(',') : undefined;
  });
  return out as T;
};

export const listCapability = (query: TsCapabilityQuery): AxiosPromise<TsCapabilityVo[]> => request({ url: `${BASE}/list`, method: 'get', params: normalize(query) });

export const getCapability = (capabilityId: number | string): AxiosPromise<TsCapabilityVo> => request({ url: `${BASE}/${capabilityId}`, method: 'get' });

export const addCapability = (data: TsCapabilityBo): AxiosPromise<number> => request({ url: `${BASE}/add`, method: 'post', data });

export const editCapability = (data: TsCapabilityBo): AxiosPromise<void> => request({ url: `${BASE}/edit`, method: 'put', data });

export const toggleCapability = (capabilityId: number | string, enable: boolean): AxiosPromise<void> =>
  request({ url: `${BASE}/${capabilityId}/toggle`, method: 'put', params: { enable } });
