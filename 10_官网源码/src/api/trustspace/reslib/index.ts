/**
 * 标题：      api/trustspace/reslib/index.ts
 * 功能：      运营资源库接口（/trustspace/reslib/**）
 * 说明：      列表接口 res.rows/res.total；数组查询参数转逗号串；X-Space-Id 由 request.ts 自动附加。
 * 当前版本：   2.0
 * 创建信息：   AI研发 2026-12-11
 */
import request from '@/utils/request';
import type { AxiosPromise } from 'axios';
import type {
  CategoryNode, TsProductCardVo, TsProductDetailVo, TsProductQuery, TsResApplyBo, TsResApplyVo, TsResourceCardVo,
  TsResourceDetailVo, TsResourceQuery, TsSolutionBo, TsSolutionQuery, TsSolutionVo
} from './types';

const BASE = '/trustspace/reslib';

const normalize = <T extends Record<string, any>>(q: T): T => {
  const out: Record<string, any> = { ...q };
  Object.keys(out).forEach((k) => {
    if (Array.isArray(out[k])) out[k] = out[k].length ? out[k].join(',') : undefined;
  });
  return out as T;
};

// ---------------------------------------------------------------- 资源目录 P08/P09
export const listResources = (query: TsResourceQuery): AxiosPromise<TsResourceCardVo[]> =>
  request({ url: `${BASE}/resource/list`, method: 'get', params: normalize(query) });
export const getResourceCategoryTree = (): AxiosPromise<CategoryNode[]> => request({ url: `${BASE}/resource/categoryTree`, method: 'get' });
export const getResourceDetail = (resourceId: number | string): AxiosPromise<TsResourceDetailVo> =>
  request({ url: `${BASE}/resource/${resourceId}`, method: 'get' });
export const applyResource = (data: TsResApplyBo): AxiosPromise<string> => request({ url: `${BASE}/resource/apply`, method: 'post', data });
export const listResApplies = (params: { resourceId?: number | string; applyStatus?: string; pageNum: number; pageSize: number }): AxiosPromise<TsResApplyVo[]> =>
  request({ url: `${BASE}/resource/apply/list`, method: 'get', params });
export const presetResource = (resourceId: number | string, shelfDesc?: string): AxiosPromise<number | string> =>
  request({ url: `${BASE}/resource/${resourceId}/preset`, method: 'post', params: { shelfDesc } });

// ---------------------------------------------------------------- 产品目录 P10/P11
export const listProducts = (query: TsProductQuery): AxiosPromise<TsProductCardVo[]> =>
  request({ url: `${BASE}/product/list`, method: 'get', params: normalize(query) });
export const getProductDetail = (productId: number | string): AxiosPromise<TsProductDetailVo> =>
  request({ url: `${BASE}/product/${productId}`, method: 'get' });
export const listProductCards = (ids: (number | string)[]): AxiosPromise<TsProductCardVo[]> =>
  request({ url: `${BASE}/product/cards`, method: 'get', params: { ids: ids.join(',') } });
export const presetProduct = (productId: number | string, shelfDesc?: string): AxiosPromise<number | string> =>
  request({ url: `${BASE}/product/${productId}/preset`, method: 'post', params: { shelfDesc } });
export const setProductHeatTag = (productId: number | string, heatTag?: string): AxiosPromise<void> =>
  request({ url: `${BASE}/product/${productId}/heatTag`, method: 'put', params: { heatTag } });

// ---------------------------------------------------------------- 场景方案 P12/P13
export const listSolutions = (query: TsSolutionQuery): AxiosPromise<TsSolutionVo[]> =>
  request({ url: `${BASE}/solution/list`, method: 'get', params: normalize(query) });
export const listPublishedSolutions = (params: { industryCode?: string; limit?: number } = {}): AxiosPromise<TsSolutionVo[]> =>
  request({ url: `${BASE}/solution/published`, method: 'get', params });
export const getSolution = (solutionId: number | string): AxiosPromise<TsSolutionVo> => request({ url: `${BASE}/solution/${solutionId}`, method: 'get' });
export const addSolution = (data: TsSolutionBo): AxiosPromise<number | string> => request({ url: `${BASE}/solution`, method: 'post', data });
export const editSolution = (data: TsSolutionBo): AxiosPromise<void> => request({ url: `${BASE}/solution`, method: 'put', data });
export const publishSolution = (solutionId: number | string): AxiosPromise<void> => request({ url: `${BASE}/solution/${solutionId}/publish`, method: 'put' });
export const offlineSolution = (solutionId: number | string): AxiosPromise<void> => request({ url: `${BASE}/solution/${solutionId}/offline`, method: 'put' });
export const removeSolution = (solutionId: number | string): AxiosPromise<void> => request({ url: `${BASE}/solution/${solutionId}`, method: 'delete' });
export const referenceSolution = (solutionId: number | string, demandId: number | string): AxiosPromise<number | string> =>
  request({ url: `${BASE}/solution/${solutionId}/reference`, method: 'post', params: { demandId } });
