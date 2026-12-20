/**
 * 标题：      api/trustspace/shelf/index.ts
 * 功能：      上架模块接口（/trustspace/shelf/**），URL 与 06-接口契约总表一致
 * 说明：      列表接口 res.rows/res.total；数组查询参数转逗号串；X-Space-Id 由 request.ts 自动附加；导出用 proxy.download。
 * 当前版本：   2.0
 * 创建信息：   AI研发（W1） 2026-12-12
 */
import request from '@/utils/request';
import type { AxiosPromise } from 'axios';
import type {
  TsDemandShelfAuditBo, TsDemandShelfQuery, TsDemandShelfVo, TsShelfApplyDetailVo, TsShelfApplyQuery, TsShelfApplyVo, TsShelfAuditBo,
  TsShelfCandidateQuery, TsShelfCandidateVo, TsShelfItemDetailVo, TsShelfItemQuery, TsShelfItemVo, TsShelfSubmitBo, TsShelfOffPayload
} from './types';

const BASE = '/trustspace/shelf';

export const normalizeShelfQuery = <T extends Record<string, any>>(q: T): T => {
  const out: Record<string, any> = { ...q };
  Object.keys(out).forEach((k) => {
    if (Array.isArray(out[k])) out[k] = out[k].length ? out[k].join(',') : undefined;
  });
  return out as T;
};

// ---------------------------------------------------------------- 上下架申请（P06 / P07）
export const listShelfApply = (query: TsShelfApplyQuery): AxiosPromise<TsShelfApplyVo[]> =>
  request({ url: `${BASE}/apply/list`, method: 'get', params: normalizeShelfQuery(query) });
export const getShelfApply = (applyId: number | string): AxiosPromise<TsShelfApplyDetailVo> =>
  request({ url: `${BASE}/apply/${applyId}`, method: 'get' });
export const submitShelfApply = (data: TsShelfSubmitBo): AxiosPromise<(number | string)[]> =>
  request({ url: `${BASE}/apply/submit`, method: 'post', data });
export const approveShelfApply = (data: TsShelfAuditBo): AxiosPromise<void> => request({ url: `${BASE}/apply/approve`, method: 'post', data });
export const batchApproveShelfApply = (data: TsShelfAuditBo): AxiosPromise<number> => request({ url: `${BASE}/apply/batchApprove`, method: 'post', data });
export const rejectShelfApply = (data: TsShelfAuditBo): AxiosPromise<void> => request({ url: `${BASE}/apply/reject`, method: 'post', data });
export const withdrawShelfApply = (applyId: number | string): AxiosPromise<void> => request({ url: `${BASE}/apply/${applyId}/withdraw`, method: 'put' });
export const SHELF_APPLY_EXPORT_URL = `${BASE}/apply/export`;

// ---------------------------------------------------------------- 在架对象（P07）
export const listShelfItem = (query: TsShelfItemQuery): AxiosPromise<TsShelfItemVo[]> =>
  request({ url: `${BASE}/item/list`, method: 'get', params: normalizeShelfQuery(query) });
export const getShelfItem = (itemId: number | string): AxiosPromise<TsShelfItemDetailVo> => request({ url: `${BASE}/item/${itemId}`, method: 'get' });
/** 发起下架申请；U-03/E-14：reasonCode（字典 ts_off_reason）+ planOffTime（yyyy-MM-dd HH:mm:ss）+ reason 补充说明，均可空 */
export const offShelfItem = (itemId: number | string, payload?: TsShelfOffPayload): AxiosPromise<number | string> =>
  request({ url: `${BASE}/item/${itemId}/off`, method: 'put', params: { reasonCode: payload?.reasonCode, planOffTime: payload?.planOffTime, reason: payload?.reason } });
export const SHELF_ITEM_EXPORT_URL = `${BASE}/item/export`;

// ---------------------------------------------------------------- 候选检索（经一期 Gateway）
export const listShelfCandidates = (objType: 'RESOURCE' | 'PRODUCT', query: TsShelfCandidateQuery): AxiosPromise<TsShelfCandidateVo[]> =>
  request({ url: `${BASE}/candidate/${objType === 'PRODUCT' ? 'products' : 'resources'}`, method: 'get', params: normalizeShelfQuery(query) });

// ---------------------------------------------------------------- 需求超市上架审核
export const listDemandShelf = (query: TsDemandShelfQuery): AxiosPromise<TsDemandShelfVo[]> =>
  request({ url: `${BASE}/demand/list`, method: 'get', params: normalizeShelfQuery(query) });
export const getDemandShelf = (shelfId: number | string): AxiosPromise<TsDemandShelfVo> => request({ url: `${BASE}/demand/${shelfId}`, method: 'get' });
export const approveDemandShelf = (data: TsDemandShelfAuditBo): AxiosPromise<void> => request({ url: `${BASE}/demand/approve`, method: 'post', data });
export const rejectDemandShelf = (data: TsDemandShelfAuditBo): AxiosPromise<void> => request({ url: `${BASE}/demand/reject`, method: 'post', data });
/** 需求下架（立即生效）；U-03/E-14：与资源 / 产品下架弹窗共用 reasonCode + reason */
export const offlineDemandShelf = (shelfId: number | string, payload?: TsShelfOffPayload): AxiosPromise<void> =>
  request({ url: `${BASE}/demand/${shelfId}/offline`, method: 'put', params: { reasonCode: payload?.reasonCode, reason: payload?.reason } });
