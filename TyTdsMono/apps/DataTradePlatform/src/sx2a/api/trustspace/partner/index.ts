/**
 * 标题：      api/trustspace/partner/index.ts
 * 功能：      生态伙伴接口：入驻申请（P14/P15）、伙伴档案（P16）、伙伴管理（P18）
 * 说明：      路由前缀 /trustspace/partner/**，与 TsPartnerApplyController / TsPartnerController 一致。
 *             列表接口用 res.rows / res.total，单对象接口用 res.data；数组查询参数转逗号分隔。
 * 当前版本：   2.0
 * 创建信息：   AI研发(W3) 2026-12-11
 */
import request from '@sx2a/utils/request';
import type { AxiosPromise } from 'axios';
import type {
  TsPartnerApplyBo,
  TsPartnerApplyQuery,
  TsPartnerApplyVo,
  TsPartnerAuditBo,
  TsPartnerBo,
  TsPartnerContactVo,
  TsPartnerContributionVo,
  TsPartnerCoopLogBo,
  TsPartnerCoopLogVo,
  TsPartnerLevelBo,
  TsPartnerQualificationVo,
  TsPartnerQuery,
  TsPartnerStatusBo,
  TsPartnerVo
} from './types';

const BASE = '/trustspace/partner';

const normalize = <T extends Record<string, any>>(q: T): T => {
  const out: Record<string, any> = { ...q };
  Object.keys(out).forEach((k) => {
    if (Array.isArray(out[k])) out[k] = out[k].length ? out[k].join(',') : undefined;
  });
  return out as T;
};

// ---------------------------------------------------------------- 入驻申请 P14 / P15
export const listPartnerApply = (query: TsPartnerApplyQuery): AxiosPromise<TsPartnerApplyVo[]> =>
  request({ url: `${BASE}/apply/list`, method: 'get', params: normalize(query) });

export const getPartnerApply = (applyId: number | string): AxiosPromise<TsPartnerApplyVo> => request({ url: `${BASE}/apply/${applyId}`, method: 'get' });

export const listApplyQualifications = (applyId: number | string): AxiosPromise<TsPartnerQualificationVo[]> =>
  request({ url: `${BASE}/apply/${applyId}/qualifications`, method: 'get' });

export const downloadApplyQualifications = (applyId: number | string) =>
  request({ url: `${BASE}/apply/${applyId}/download`, method: 'get', responseType: 'blob' });

export const savePartnerApply = (data: TsPartnerApplyBo): AxiosPromise<number> => request({ url: `${BASE}/apply/save`, method: 'post', data });

export const submitPartnerApply = (data: TsPartnerApplyBo): AxiosPromise<number> => request({ url: `${BASE}/apply/submit`, method: 'post', data });

export const approvePartnerApply = (data: TsPartnerAuditBo): AxiosPromise<number> => request({ url: `${BASE}/apply/approve`, method: 'post', data });

export const rejectPartnerApply = (data: TsPartnerAuditBo): AxiosPromise<void> => request({ url: `${BASE}/apply/reject`, method: 'post', data });

export const removePartnerApply = (applyId: number | string): AxiosPromise<void> => request({ url: `${BASE}/apply/${applyId}`, method: 'delete' });

// ---------------------------------------------------------------- 伙伴档案 P16 / 伙伴管理 P18
export const listPartner = (query: TsPartnerQuery): AxiosPromise<TsPartnerVo[]> => request({ url: `${BASE}/list`, method: 'get', params: normalize(query) });

export const getPartner = (partnerId: number | string): AxiosPromise<TsPartnerVo> => request({ url: `${BASE}/${partnerId}`, method: 'get' });

/** 当前登录人绑定的伙伴（卖方 / 服务商），无则 data=null */
export const getMyPartner = (): AxiosPromise<TsPartnerVo | null> => request({ url: `${BASE}/mine`, method: 'get', headers: { silent: 'true' } });

/** 查看完整联系方式（后端留痕） */
export const getPartnerFull = (partnerId: number | string): AxiosPromise<TsPartnerContactVo> => request({ url: `${BASE}/${partnerId}/full`, method: 'get' });

export const editPartner = (data: TsPartnerBo): AxiosPromise<void> => request({ url: `${BASE}/edit`, method: 'put', data });

export const changePartnerLevel = (partnerId: number | string, data: TsPartnerLevelBo): AxiosPromise<void> =>
  request({ url: `${BASE}/${partnerId}/level`, method: 'put', data });

export const changePartnerStatus = (partnerId: number | string, data: TsPartnerStatusBo): AxiosPromise<void> =>
  request({ url: `${BASE}/${partnerId}/status`, method: 'put', data });

export const listPartnerCoop = (partnerId: number | string, logType?: string): AxiosPromise<TsPartnerCoopLogVo[]> =>
  request({ url: `${BASE}/${partnerId}/coop`, method: 'get', params: { logType } });

export const getPartnerContribution = (partnerId: number | string): AxiosPromise<TsPartnerContributionVo> =>
  request({ url: `${BASE}/${partnerId}/contribution`, method: 'get' });

export const addPartnerCoop = (partnerId: number | string, data: TsPartnerCoopLogBo): AxiosPromise<number> =>
  request({ url: `${BASE}/${partnerId}/coop`, method: 'post', data });

export const exportPartner = (query: TsPartnerQuery) => request({ url: `${BASE}/export`, method: 'post', params: normalize(query), responseType: 'blob' });
