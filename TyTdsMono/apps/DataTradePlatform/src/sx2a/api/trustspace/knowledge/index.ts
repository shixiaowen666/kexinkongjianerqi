/**
 * 标题：      api/trustspace/knowledge/index.ts
 * 功能：      知识体系接口（/trustspace/knowledge/**，与 TsKnowledgeController 一致）
 * 说明：      列表 res.rows/res.total；其它 res.data；详情默认计阅读量，编辑回显传 preview=true 不计。
 * 当前版本：   2.0
 * 创建信息：   AI研发（W4） 2026-12-12
 */
import request from '@sx2a/utils/request';
import type { AxiosPromise } from 'axios';
import type { TsKnowledgeBo, TsKnowledgeQuery, TsKnowledgeTreeVo, TsKnowledgeVo } from './types';

const BASE = '/trustspace/knowledge';

const normalize = <T extends Record<string, any>>(q: T): T => {
  const out: Record<string, any> = { ...q };
  Object.keys(out).forEach((k) => {
    if (Array.isArray(out[k])) out[k] = out[k].length ? out[k].join(',') : undefined;
  });
  return out as T;
};

export const listKnowledge = (query: TsKnowledgeQuery): AxiosPromise<TsKnowledgeVo[]> => request({ url: `${BASE}/list`, method: 'get', params: normalize(query) });
export const getKnowledgeTree = (): AxiosPromise<TsKnowledgeTreeVo[]> => request({ url: `${BASE}/tree`, method: 'get' });
export const listTopKnowledge = (): AxiosPromise<TsKnowledgeVo[]> => request({ url: `${BASE}/top`, method: 'get' });
export const getKnowledge = (knowledgeId: number | string, preview = false): AxiosPromise<TsKnowledgeVo> =>
  request({ url: `${BASE}/${knowledgeId}`, method: 'get', params: preview ? { preview: true } : undefined });
export const addKnowledge = (data: TsKnowledgeBo): AxiosPromise<number | string> => request({ url: `${BASE}/add`, method: 'post', data });
export const editKnowledge = (data: TsKnowledgeBo): AxiosPromise<void> => request({ url: `${BASE}/edit`, method: 'put', data });
export const publishKnowledge = (knowledgeId: number | string, publish = true): AxiosPromise<void> =>
  request({ url: `${BASE}/${knowledgeId}/publish`, method: 'put', params: { publish } });
export const topKnowledge = (knowledgeId: number | string, top = true): AxiosPromise<void> =>
  request({ url: `${BASE}/${knowledgeId}/top`, method: 'put', params: { top } });
export const removeKnowledge = (knowledgeId: number | string): AxiosPromise<void> => request({ url: `${BASE}/${knowledgeId}`, method: 'delete' });
