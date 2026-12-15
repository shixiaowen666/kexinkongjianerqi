/**
 * 标题：      api/trustspace/portal/index.ts
 * 功能：      子空间门户接口（/trustspace/portal/{slug}/** 免登录；/trustspace/portal/join/** 登录态）
 * 说明：      与 TsPortalPublicController / TsPortalJoinController 一致；匿名只读接口统一加 headers.silent='true'，
 *             失败（404 停用 / 不存在）由页面兜底渲染友好提示而不弹全局通知。
 *             列表接口用 res.rows / res.total，其它 res.data。
 * 当前版本：   2.1
 * 创建信息：   AI研发（W2） 2026-12-11
 * 修改记录：   2026-12-14 架构师：recordPortalVisit 加 repeatSubmit:false（页面重建时二次埋点被防重拦截弹错）
 *             2026-12-13 AI研发（W2）R7：新闻 3 接口（F-3，匿名）；发布需求 publish / mine（F-15，登录态）
 */
import request from '@sx2b/utils/request';
import type { AxiosPromise } from 'axios';
import type {
  PortalKnowledgeVo,
  PortalAboutVo,
  PortalConsultBo,
  PortalDemandMineVo,
  PortalDemandPublishBo,
  PortalDemandQuery,
  PortalDemandVo,
  PortalHomeVo,
  PortalJoinBo,
  PortalJoinVo,
  PortalNewsQuery,
  PortalNewsVo,
  PortalPartnerQuery,
  PortalPartnerVo,
  PortalProductDetailVo,
  PortalResourceDetailVo,
  PortalSpaceVo,
  PortalTradeItemVo,
  PortalTradeQuery,
  PortalVisitBo
} from './types';

const base = (slug: string) => `/trustspace/portal/${encodeURIComponent(slug)}`;
const SILENT = { silent: 'true' };

/** 空参数清理：''/null/undefined 不传 */
const clean = <T extends Record<string, any>>(q?: T): Record<string, any> => {
  const out: Record<string, any> = {};
  Object.entries(q || {}).forEach(([k, v]) => {
    if (v !== '' && v !== null && v !== undefined) out[k] = v;
  });
  return out;
};

export const getPortalConfig = (slug: string, preview = false): AxiosPromise<PortalSpaceVo> =>
  request({ url: `${base(slug)}/config`, method: 'get', params: preview ? { preview: true } : undefined, headers: SILENT });

export const getPortalHome = (slug: string): AxiosPromise<PortalHomeVo> => request({ url: `${base(slug)}/home`, method: 'get', headers: SILENT });

export const getPortalAbout = (slug: string): AxiosPromise<PortalAboutVo> => request({ url: `${base(slug)}/about`, method: 'get', headers: SILENT });

export const listPortalTrade = (slug: string, query: PortalTradeQuery): AxiosPromise<PortalTradeItemVo[]> =>
  request({ url: `${base(slug)}/trade`, method: 'get', params: clean(query), headers: SILENT });

export const getPortalProduct = (slug: string, productId: number | string): AxiosPromise<PortalProductDetailVo> =>
  request({ url: `${base(slug)}/product/${productId}`, method: 'get', headers: SILENT });

export const getPortalResource = (slug: string, resourceId: number | string): AxiosPromise<PortalResourceDetailVo> =>
  request({ url: `${base(slug)}/resource/${resourceId}`, method: 'get', headers: SILENT });

export const listPortalDemand = (slug: string, query: PortalDemandQuery): AxiosPromise<PortalDemandVo[]> =>
  request({ url: `${base(slug)}/demand`, method: 'get', params: clean(query), headers: SILENT });

export const getPortalDemand = (slug: string, demandId: number | string): AxiosPromise<PortalDemandVo> =>
  request({ url: `${base(slug)}/demand/${demandId}`, method: 'get', headers: SILENT });

export const listPortalMerchant = (slug: string, query: PortalPartnerQuery): AxiosPromise<PortalPartnerVo[]> =>
  request({ url: `${base(slug)}/merchant`, method: 'get', params: clean(query), headers: SILENT });

export const getPortalMerchant = (slug: string, partnerId: number | string): AxiosPromise<PortalPartnerVo> =>
  request({ url: `${base(slug)}/merchant/${partnerId}`, method: 'get', headers: SILENT });

/** 发起咨询（匿名需留资）；业务校验失败需要提示，不加 silent */
export const submitPortalConsult = (slug: string, data: PortalConsultBo): AxiosPromise<number> =>
  request({ url: `${base(slug)}/consult`, method: 'post', data });

/** 访问埋点（失败静默；幂等且已在 usePortal 按 objType:objId 去重，跳过前端防重复提交拦截） */
export const recordPortalVisit = (slug: string, data: PortalVisitBo): AxiosPromise<void> =>
  request({ url: `${base(slug)}/visit`, method: 'post', data, headers: { ...SILENT, repeatSubmit: false } });

// ---------------------------------------------------------------- W4 公开知识（政策与公告区块，@SaIgnore）
/** 公开知识列表：仅 PUBLISHED，不含正文，limit ≤20；category 空取全部 */
export const listPortalKnowledge = (spaceId: number | string | undefined, category = 'POLICY', limit = 5): AxiosPromise<PortalKnowledgeVo[]> =>
  request({ url: '/trustspace/knowledge/public/list', method: 'get', params: { spaceId, category, limit }, headers: SILENT });

/** 公开知识详情：含正文（后端 sanitize）/ 附件；阅读量 +1 */
export const getPortalKnowledge = (id: number | string, spaceId?: number | string): AxiosPromise<PortalKnowledgeVo> =>
  request({ url: `/trustspace/knowledge/public/${id}`, method: 'get', params: spaceId ? { spaceId } : undefined, headers: SILENT });

// ---------------------------------------------------------------- 入驻（登录态）
export const submitPortalJoin = (data: PortalJoinBo): AxiosPromise<number> => request({ url: '/trustspace/portal/join/submit', method: 'post', data });

export const listMyPortalJoin = (slug: string): AxiosPromise<PortalJoinVo[]> =>
  request({ url: '/trustspace/portal/join/mine', method: 'get', params: { slug }, headers: SILENT });

// ---------------- F-3 新闻中心（TsPortalNewsController，匿名） ----------------
export const listPortalNews = (slug: string, query: PortalNewsQuery): AxiosPromise<PortalNewsVo[]> =>
  request({ url: `${base(slug)}/news`, method: 'get', params: clean(query), headers: SILENT });

export const getPortalNewsTop = (slug: string, limit = 3): AxiosPromise<PortalNewsVo[]> =>
  request({ url: `${base(slug)}/news/top`, method: 'get', params: { limit }, headers: SILENT });

/** 新闻详情（含正文；后端阅读量 +1 并写 visit log，前端不再埋点） */
export const getPortalNews = (slug: string, newsId: number | string): AxiosPromise<PortalNewsVo> =>
  request({ url: `${base(slug)}/news/${newsId}`, method: 'get', headers: SILENT });

// ---------------- F-15 门户发布需求（TsPortalDemandController，登录态） ----------------
export const publishPortalDemand = (slug: string, data: PortalDemandPublishBo): AxiosPromise<number> =>
  request({ url: `${base(slug)}/demand/publish`, method: 'post', data });

export const listMyPortalDemand = (slug: string): AxiosPromise<PortalDemandMineVo[]> =>
  request({ url: `${base(slug)}/demand/mine`, method: 'get', headers: SILENT });
