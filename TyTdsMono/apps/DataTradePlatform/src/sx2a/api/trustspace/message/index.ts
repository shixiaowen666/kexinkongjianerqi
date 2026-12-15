/**
 * 标题：      api/trustspace/message/index.ts
 * 功能：      消息中心接口（收件箱 / 已读 / 全部已读 / 未读数 / 发布）
 * 说明：      路由前缀 /trustspace/message/**，与 TsMessageController 一致；unreadCount 为探测类请求（silent）。
 * 当前版本：   2.0
 * 创建信息：   AI研发(W3) 2026-12-11
 */
import request from '@sx2a/utils/request';
import type { AxiosPromise } from 'axios';
import type { TsMessagePublishBo, TsMessageQuery, TsMessageVo } from './types';

const BASE = '/trustspace/message';

const normalize = <T extends Record<string, any>>(q: T): T => {
  const out: Record<string, any> = { ...q };
  Object.keys(out).forEach((k) => {
    if (Array.isArray(out[k])) out[k] = out[k].length ? out[k].join(',') : undefined;
  });
  return out as T;
};

export const listMessage = (query: TsMessageQuery): AxiosPromise<TsMessageVo[]> => request({ url: `${BASE}/list`, method: 'get', params: normalize(query) });

export const getMessage = (messageId: number | string): AxiosPromise<TsMessageVo> => request({ url: `${BASE}/${messageId}`, method: 'get' });

export const readMessage = (messageId: number | string): AxiosPromise<void> => request({ url: `${BASE}/${messageId}/read`, method: 'put' });

export const readAllMessage = (): AxiosPromise<number> => request({ url: `${BASE}/readAll`, method: 'put' });

export const getUnreadCount = (): AxiosPromise<number> => request({ url: `${BASE}/unreadCount`, method: 'get', headers: { silent: 'true' } });

export const publishMessage = (data: TsMessagePublishBo): AxiosPromise<number> => request({ url: `${BASE}/publish`, method: 'post', data });
