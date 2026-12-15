/**
 * 标题：      api/trustspace/clue/index.ts
 * 功能：      P10 线索管理接口（/trustspace/clue/**，与 TsClueController 一致）
 * 说明：      列表 res.rows/res.total；其它 res.data。数组查询参数转逗号分隔。
 * 当前版本：   2.0
 * 创建信息：   AI研发 2026-12-12
 */
import request from '@sx2a/utils/request';
import type { AxiosPromise } from 'axios';
import type { PartnerOption, TsClueBo, TsClueConvertBo, TsClueFollowBo, TsClueInvalidBo, TsClueQuery, TsClueVo } from './types';

const BASE = '/trustspace/clue';

export const normalizeQuery = <T extends Record<string, any>>(q: T): T => {
  const out: Record<string, any> = { ...q };
  Object.keys(out).forEach((k) => {
    if (Array.isArray(out[k])) out[k] = out[k].length ? out[k].join(',') : undefined;
    if (out[k] === '') out[k] = undefined;
  });
  return out as T;
};

export const listClue = (query: TsClueQuery): AxiosPromise<TsClueVo[]> => request({ url: `${BASE}/list`, method: 'get', params: normalizeQuery(query) });

export const getClue = (clueId: number | string, plain = false): AxiosPromise<TsClueVo> =>
  request({ url: `${BASE}/${clueId}`, method: 'get', params: plain ? { plain: true } : undefined });

export const addClue = (data: TsClueBo): AxiosPromise<number> => request({ url: `${BASE}/add`, method: 'post', data });

export const editClue = (data: TsClueBo): AxiosPromise<void> => request({ url: `${BASE}/edit`, method: 'put', data });

export const followClue = (data: TsClueFollowBo): AxiosPromise<number> => request({ url: `${BASE}/follow`, method: 'post', data });

export const convertClue = (data: TsClueConvertBo): AxiosPromise<number> => request({ url: `${BASE}/toOpportunity`, method: 'post', data });

export const invalidClue = (data: TsClueInvalidBo): AxiosPromise<void> => request({ url: `${BASE}/invalid`, method: 'post', data });

export const reassignClue = (clueId: number | string, ownerUserId: number | string): AxiosPromise<void> =>
  request({ url: `${BASE}/${clueId}/reassign`, method: 'put', params: { ownerUserId } });

export const exportClue = (query: TsClueQuery) => request({ url: `${BASE}/export`, method: 'post', params: normalizeQuery(query), responseType: 'blob' });

/** 推荐伙伴选项（来源 PARTNER 时选择，只读 ts_partner） */
export const listPartnerOptions = (keyword?: string): AxiosPromise<PartnerOption[]> =>
  request({ url: `${BASE}/partners/options`, method: 'get', params: { keyword } });
