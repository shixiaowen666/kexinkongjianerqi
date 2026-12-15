/**
 * 标题：      api/oauth/index.ts
 * 功能：      基础支撑 OAuth 入站换票 / 出站 SSO
 * 说明：      loginByCode 用于入站；oauthOutbound 用于已登录用户跳转其他平台
 * 开发信息：   2026-09-11 对齐门户 / 产权登记入站 SSO
 */
import request from '@/utils/request';

/** 授权码登录本系统 */
export function loginByCode(data: {
  code: string;
  client_id: string;
  client_code: string;
  state: string;
}) {
  return request({
    url: '/auth/oauth/loginByCode',
    method: 'post',
    headers: {
      isToken: false,
      repeatSubmit: false
    },
    data
  });
}

/** 出站 SSO 请求参数 */
export interface OAuthOutboundRequest {
  client_code: string;
  redirect_uri: string;
  connector_code?: string;
  state?: string;
}

/** 出站 SSO 响应数据 */
export interface OAuthOutboundVo {
  redirect_url: string;
  code: string;
}

/** 出站 SSO 响应结果 */
export interface ROAuthOutboundVo {
  code?: number;
  msg?: string;
  data?: OAuthOutboundVo;
}

/**
 * 本端已登录用户跳转其他平台（出站 SSO）
 * POST /auth/oauth/outbound
 */
export function oauthOutbound(params: OAuthOutboundRequest): Promise<ROAuthOutboundVo> {
  return request({
    url: '/auth/oauth/outbound',
    method: 'post',
    data: params
  });
}
