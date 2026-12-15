/**
 * 标题：      api/trustspace/space/news.ts
 * 功能：      子空间新闻（F-3）管理侧接口：/trustspace/space/news/**（docs/06 news 段；权限 ts:spaceNews:*）
 * 说明：      列表 res.rows/res.total（不含正文）；详情 res.data（含正文，不计阅读量）；spaceId 为空时后端取 X-Space-Id（request.ts 自动附加）。
 *             新增：saveAsDraft=true 存草稿，否则直接发布；同空间置顶 ≤3 由后端拦截（前端只提示）。
 * 当前版本：   1.0
 * 创建信息：   AI研发（W1） 2026-12-13
 */
import request from '@sx2a/utils/request';
import type { AxiosPromise } from 'axios';

export type NewsPublishStatus = 'DRAFT' | 'PUBLISHED' | 'OFFLINE';

export interface TsSpaceNewsVo {
  newsId: number | string;
  spaceId: number | string;
  spaceName?: string;
  title: string;
  summary?: string;
  coverOssId?: number | string | null;
  coverUrl?: string;
  content?: string;
  source?: string;
  author?: string;
  publishTime?: string;
  topFlag?: '0' | '1' | string;
  readCount?: number;
  publishStatus: NewsPublishStatus | string;
  createBy?: number | string;
  createByName?: string;
  createTime?: string;
  updateTime?: string;
}

export interface TsSpaceNewsBo {
  newsId?: number | string;
  spaceId?: number | string;
  title: string;
  summary?: string;
  coverOssId?: number | string | null;
  content: string;
  source?: string;
  author?: string;
  saveAsDraft?: boolean;
}

export interface TsSpaceNewsQuery extends PageQuery {
  spaceId?: number | string;
  keyword?: string;
  publishStatusList?: string[];
  topFlag?: string;
}

const BASE = '/trustspace/space/news';

const normalize = <T extends Record<string, any>>(q: T): T => {
  const out: Record<string, any> = { ...q };
  Object.keys(out).forEach((k) => {
    if (Array.isArray(out[k])) out[k] = out[k].length ? out[k].join(',') : undefined;
  });
  return out as T;
};

export const listSpaceNews = (query: TsSpaceNewsQuery): AxiosPromise<TsSpaceNewsVo[]> => request({ url: `${BASE}/list`, method: 'get', params: normalize(query) });
export const getSpaceNews = (newsId: number | string): AxiosPromise<TsSpaceNewsVo> => request({ url: `${BASE}/${newsId}`, method: 'get' });
export const addSpaceNews = (data: TsSpaceNewsBo): AxiosPromise<number | string> => request({ url: BASE, method: 'post', data });
export const updateSpaceNews = (data: TsSpaceNewsBo): AxiosPromise<void> => request({ url: BASE, method: 'put', data });
export const publishSpaceNews = (newsId: number | string): AxiosPromise<void> => request({ url: `${BASE}/${newsId}/publish`, method: 'put' });
export const offlineSpaceNews = (newsId: number | string): AxiosPromise<void> => request({ url: `${BASE}/${newsId}/offline`, method: 'put' });
export const topSpaceNews = (newsId: number | string): AxiosPromise<void> => request({ url: `${BASE}/${newsId}/top`, method: 'put' });
export const removeSpaceNews = (newsId: number | string): AxiosPromise<void> => request({ url: `${BASE}/${newsId}`, method: 'delete' });
