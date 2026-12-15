/**
 * 标题：      api/trustspace/demand/index.ts
 * 功能：      需求域接口（/trustspace/demand/**，与 TsDemandController 一致）
 * 说明：      列表接口 res.rows/res.total；其它 res.data；数组查询参数转逗号串；X-Space-Id 由 request.ts 自动附加。
 * 当前版本：   2.0
 * 创建信息：   AI研发（W4） 2026-12-11
 */
import request from '@sx2a/utils/request';
import type { AxiosPromise } from 'axios';
import type {
  DemandStats, TsDemandActionBo, TsDemandBo, TsDemandFollowBo, TsDemandPublishBo, TsDemandQuery, TsDemandToClueBo, TsDemandVo, TsMatchLogVo
} from './types';

const BASE = '/trustspace/demand';

const normalize = <T extends Record<string, any>>(q: T): T => {
  const out: Record<string, any> = { ...q };
  Object.keys(out).forEach((k) => {
    if (Array.isArray(out[k])) out[k] = out[k].length ? out[k].join(',') : undefined;
  });
  return out as T;
};

// ---------------------------------------------------------------- P02 需求库
export const listDemand = (query: TsDemandQuery): AxiosPromise<TsDemandVo[]> => request({ url: `${BASE}/list`, method: 'get', params: normalize(query) });
export const getDemandStats = (params?: Partial<TsDemandQuery>): AxiosPromise<DemandStats> =>
  request({ url: `${BASE}/stats`, method: 'get', params: normalize(params || {}) });
export const getDemand = (demandId: number | string): AxiosPromise<TsDemandVo> => request({ url: `${BASE}/${demandId}`, method: 'get' });
/** 查看联系人手机号明文（后端留痕） */
export const getDemandContact = (demandId: number | string): AxiosPromise<string> => request({ url: `${BASE}/${demandId}/contact`, method: 'get' });
export const addDemand = (data: TsDemandBo): AxiosPromise<number | string> => request({ url: `${BASE}/add`, method: 'post', data });
export const editDemand = (data: TsDemandBo): AxiosPromise<void> => request({ url: `${BASE}/edit`, method: 'put', data });
export const removeDemandDraft = (demandId: number | string): AxiosPromise<void> => request({ url: `${BASE}/${demandId}`, method: 'delete' });
export const followDemand = (data: TsDemandFollowBo): AxiosPromise<number | string> => request({ url: `${BASE}/follow`, method: 'post', data });
export const closeDemand = (data: TsDemandActionBo): AxiosPromise<void> => request({ url: `${BASE}/close`, method: 'post', data });

// ---------------------------------------------------------------- P03 需求超市
export const listMarketDemand = (query: TsDemandQuery): AxiosPromise<TsDemandVo[]> =>
  request({ url: `${BASE}/market/list`, method: 'get', params: normalize(query) });
export const claimDemand = (data: TsDemandActionBo): AxiosPromise<void> => request({ url: `${BASE}/claim`, method: 'post', data });
export const releaseDemand = (data: TsDemandActionBo): AxiosPromise<void> => request({ url: `${BASE}/release`, method: 'post', data });

// ---------------------------------------------------------------- 发布到需求超市（审核由 W1 shelfAudit 完成）
export const publishDemand = (data: TsDemandPublishBo): AxiosPromise<number | string> => request({ url: `${BASE}/publish`, method: 'post', data });
export const withdrawDemandPublish = (demandId: number | string): AxiosPromise<void> =>
  request({ url: `${BASE}/${demandId}/withdrawPublish`, method: 'put' });

// ---------------------------------------------------------------- 匹配 / 转线索
export const matchDemand = (demandId: number | string): AxiosPromise<TsMatchLogVo> => request({ url: `${BASE}/${demandId}/match`, method: 'post' });
export const listDemandMatchHistory = (demandId: number | string): AxiosPromise<TsMatchLogVo[]> =>
  request({ url: `${BASE}/${demandId}/match/history`, method: 'get' });
export const demandToClue = (data: TsDemandToClueBo): AxiosPromise<number | string> => request({ url: `${BASE}/toClue`, method: 'post', data });
/** 引用方案到需求（架构师已实现，POST /trustspace/reslib/solution/{id}/reference?demandId=） */
export const referenceSolutionToDemand = (solutionId: number | string, demandId: number | string): AxiosPromise<number | string> =>
  request({ url: `/trustspace/reslib/solution/${solutionId}/reference`, method: 'post', params: { demandId } });
