/**
 * 标题：      api/trustspace/member/index.ts
 * 功能：      子空间运营中心接口：概览卡 + 成员管理 + 咨询/订购意向（/trustspace/space/opcenter/*、/trustspace/space/member/*、/trustspace/space/consult/*）
 * 说明：      空间由 X-Space-Id 自动附加，也可显式传 spaceId。
 * 当前版本：   2.0
 * 创建信息：   AI研发（W1） 2026-12-12
 */
import request from '@sx2a/utils/request';
import type { AxiosPromise } from 'axios';
import type { MemberRole, TsOpCenterOverviewVo, TsSpaceConsultQuery, TsSpaceConsultVo, TsSpaceMemberBo, TsSpaceMemberVo } from './types';
import type { PageQuery, TableDataInfo } from '../types';

const BASE = '/trustspace/space';

export const getOpCenterOverview = (spaceId?: number | string): AxiosPromise<TsOpCenterOverviewVo> =>
  request({ url: `${BASE}/opcenter/overview`, method: 'get', params: { spaceId } });
export const listSpaceMembers = (params: { spaceId?: number | string; keyword?: string; memberRole?: MemberRole | '' } = {}): AxiosPromise<TsSpaceMemberVo[]> =>
  request({ url: `${BASE}/member/list`, method: 'get', params });
export const addSpaceMember = (data: TsSpaceMemberBo): AxiosPromise<number | string> => request({ url: `${BASE}/member/add`, method: 'post', data });
export const toggleSpaceMember = (memberId: number | string, enable: boolean): AxiosPromise<void> =>
  request({ url: `${BASE}/member/${memberId}/toggle`, method: 'put', params: { enable } });
export const removeSpaceMember = (memberId: number | string): AxiosPromise<void> => request({ url: `${BASE}/member/remove/${memberId}`, method: 'delete' });

/** 咨询 / 订购意向分页（排序白名单 createTime / replyTime / status；联系人脱敏） */
export const listSpaceConsults = (params: TsSpaceConsultQuery & PageQuery): AxiosPromise<TsSpaceConsultVo[]> =>
  request({ url: `${BASE}/consult/list`, method: 'get', params }) as unknown as AxiosPromise<TsSpaceConsultVo[]> & TableDataInfo<TsSpaceConsultVo>;
/** 回复（仅 PENDING）：写 reply_content / reply_time，status → REPLIED */
export const replySpaceConsult = (consultId: number | string, replyContent: string): AxiosPromise<void> =>
  request({ url: `${BASE}/consult/${consultId}/reply`, method: 'put', data: { replyContent } });
