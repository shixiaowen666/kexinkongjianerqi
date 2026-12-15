/**
 * 标题：      api/trustspace/capabilityQuery/index.ts
 * 功能：      能力资源库只读接口（/trustspace/capability/query/**，与 TsCapabilityQueryController 一致）
 * 说明：      登记 / 编辑 / 启停 接口由 W3 在 /trustspace/capability/** 提供，此处不重复定义。
 * 当前版本：   2.0
 * 创建信息：   AI研发（W4） 2026-12-12
 */
import request from '@sx2a/utils/request';
import type { AxiosPromise } from 'axios';
import type { SceneTagItem, TsCapabilityQuery, TsCapabilityViewVo } from './types';

const BASE = '/trustspace/capability/query';

const normalize = <T extends Record<string, any>>(q: T): T => {
  const out: Record<string, any> = { ...q };
  Object.keys(out).forEach((k) => {
    if (Array.isArray(out[k])) out[k] = out[k].length ? out[k].join(',') : undefined;
  });
  return out as T;
};

export const listCapabilities = (query: TsCapabilityQuery): AxiosPromise<TsCapabilityViewVo[]> =>
  request({ url: `${BASE}/list`, method: 'get', params: normalize(query) });
export const getCapabilitySceneTags = (): AxiosPromise<SceneTagItem[]> => request({ url: `${BASE}/sceneTags`, method: 'get' });
export const getCapability = (capabilityId: number | string): AxiosPromise<TsCapabilityViewVo> => request({ url: `${BASE}/${capabilityId}`, method: 'get' });
/** 联系方式明文（后端留痕） */
export const getCapabilityContact = (capabilityId: number | string): AxiosPromise<string> => request({ url: `${BASE}/${capabilityId}/contact`, method: 'get' });
