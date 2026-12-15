/**
 * 标题：      api/trustspace/space/index.ts
 * 功能：      行业空间管理接口（子空间 / 创建申请 / 模板）
 * 说明：      路由前缀 /trustspace/space/**，与 TsSpaceController / TsSpaceApplyController 一致。
 *             返回类型约定（RuoYi）：request() 直接 resolve 响应体；列表接口用 res.rows / res.total，单对象接口用 res.data。
 * 当前版本：   2.0
 * 创建信息：   AI研发 2026-12-11
 */
import request from '@sx2a/utils/request';
import type { AxiosPromise } from 'axios';
import type { TsSpaceApplyBo, TsSpaceApplyQuery, TsSpaceApplyVo, TsSpaceAuditBo, TsSpaceQuery, TsSpaceTemplateVo, TsSpaceVo } from './types';

const BASE = '/trustspace/space';

/** 数组参数转逗号分隔（后端 List<String> 绑定） */
const normalize = <T extends Record<string, any>>(q: T): T => {
  const out: Record<string, any> = { ...q };
  Object.keys(out).forEach((k) => {
    if (Array.isArray(out[k])) out[k] = out[k].length ? out[k].join(',') : undefined;
  });
  return out as T;
};

// ---------------------------------------------------------------- 子空间
export const listSpace = (query: TsSpaceQuery): AxiosPromise<TsSpaceVo[]> =>
  request({ url: `${BASE}/list`, method: 'get', params: normalize(query) });

export const getSpace = (spaceId: number | string): AxiosPromise<TsSpaceVo> => request({ url: `${BASE}/${spaceId}`, method: 'get' });

export const listMySpaces = (): AxiosPromise<TsSpaceVo[]> => request({ url: `${BASE}/mine`, method: 'get' });

export const listEffectiveSpaces = (): AxiosPromise<TsSpaceVo[]> => request({ url: `${BASE}/effective`, method: 'get' });

export const listSpaceTemplates = (): AxiosPromise<TsSpaceTemplateVo[]> => request({ url: `${BASE}/templates`, method: 'get' });

export const checkSpaceUnique = (params: { spaceName?: string; spaceCode?: string; excludeId?: number | string }): AxiosPromise<boolean> =>
  request({ url: `${BASE}/checkUnique`, method: 'get', params });

export const toggleSpace = (spaceId: number | string, enable: boolean): AxiosPromise<void> =>
  request({ url: `${BASE}/${spaceId}/toggle`, method: 'put', params: { enable } });

export const exportSpace = (query: TsSpaceQuery) => request({ url: `${BASE}/export`, method: 'post', params: normalize(query), responseType: 'blob' });

// ---------------------------------------------------------------- 创建申请
export const listSpaceApply = (query: TsSpaceApplyQuery): AxiosPromise<TsSpaceApplyVo[]> =>
  request({ url: `${BASE}/apply/list`, method: 'get', params: normalize(query) });

export const getSpaceApply = (applyId: number | string): AxiosPromise<TsSpaceApplyVo> => request({ url: `${BASE}/apply/${applyId}`, method: 'get' });

export const saveSpaceApplyDraft = (data: TsSpaceApplyBo): AxiosPromise<number> => request({ url: `${BASE}/apply/draft`, method: 'post', data });

export const submitSpaceApply = (data: TsSpaceApplyBo): AxiosPromise<number> => request({ url: `${BASE}/apply/submit`, method: 'post', data });

export const approveSpaceApply = (data: TsSpaceAuditBo): AxiosPromise<void> => request({ url: `${BASE}/apply/approve`, method: 'post', data });

export const rejectSpaceApply = (data: TsSpaceAuditBo): AxiosPromise<void> => request({ url: `${BASE}/apply/reject`, method: 'post', data });

export const withdrawSpaceApply = (applyId: number | string): AxiosPromise<void> => request({ url: `${BASE}/apply/${applyId}/withdraw`, method: 'put' });

export const removeSpaceApply = (applyId: number | string): AxiosPromise<void> => request({ url: `${BASE}/apply/${applyId}`, method: 'delete' });
