/**
 * 标题：      api/trustspace/opportunity/index.ts
 * 功能：      P11 商机管理接口（/trustspace/opportunity/**，与 TsOpportunityController 一致）
 * 当前版本：   2.0
 * 创建信息：   AI研发 2026-12-12
 */
import request from '@sx2a/utils/request';
import type { AxiosPromise } from 'axios';
import { normalizeQuery } from '../clue';
import type {
  P1OrderVo,
  TsOpportunityBo,
  TsOpportunityFollowBo,
  TsOpportunityLinkOrderBo,
  TsOpportunityLoseBo,
  TsOpportunityMemberBo,
  TsOpportunityQuery,
  TsOpportunityStageBo,
  TsOpportunityVo,
  TsOpportunityWinBo
} from './types';

const BASE = '/trustspace/opportunity';

export const listOpportunity = (query: TsOpportunityQuery): AxiosPromise<TsOpportunityVo[]> =>
  request({ url: `${BASE}/list`, method: 'get', params: normalizeQuery(query) });

export const boardOpportunity = (query: Omit<TsOpportunityQuery, 'pageNum' | 'pageSize'>): AxiosPromise<TsOpportunityVo[]> =>
  request({ url: `${BASE}/board`, method: 'get', params: normalizeQuery(query) });

export const getOpportunity = (opportunityId: number | string): AxiosPromise<TsOpportunityVo> => request({ url: `${BASE}/${opportunityId}`, method: 'get' });

export const addOpportunity = (data: TsOpportunityBo): AxiosPromise<number> => request({ url: `${BASE}/add`, method: 'post', data });

export const editOpportunity = (data: TsOpportunityBo): AxiosPromise<void> => request({ url: `${BASE}/edit`, method: 'put', data });

export const changeOpportunityStage = (data: TsOpportunityStageBo): AxiosPromise<void> => request({ url: `${BASE}/stage`, method: 'post', data });

export const followOpportunity = (data: TsOpportunityFollowBo): AxiosPromise<void> => request({ url: `${BASE}/follow`, method: 'post', data });

export const setOpportunityMembers = (data: TsOpportunityMemberBo): AxiosPromise<void> => request({ url: `${BASE}/member`, method: 'put', data });

export const linkOpportunityOrder = (data: TsOpportunityLinkOrderBo): AxiosPromise<void> => request({ url: `${BASE}/linkOrder`, method: 'post', data });

/** 赢单：返回自动生成的项目 ID */
export const winOpportunity = (data: TsOpportunityWinBo): AxiosPromise<number> => request({ url: `${BASE}/win`, method: 'post', data });

export const loseOpportunity = (data: TsOpportunityLoseBo): AxiosPromise<void> => request({ url: `${BASE}/lose`, method: 'post', data });

export const searchP1Orders = (keyword?: string): AxiosPromise<P1OrderVo[]> => request({ url: `${BASE}/orders/search`, method: 'get', params: { keyword } });

export const exportOpportunity = (query: TsOpportunityQuery) => request({ url: `${BASE}/export`, method: 'post', params: normalizeQuery(query), responseType: 'blob' });
