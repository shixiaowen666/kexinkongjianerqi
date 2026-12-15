/**
 * 标题：      api/oauth/index.ts
 * 功能：      门户 OAuth 入站换票 / 出站 SSO
 * 说明：      loginByCode 用于入站；oauthOutbound 用于已登录用户跳转数据交易平台认证
 * 开发信息：   Created by 郭旭东 2026-08-18；2026-09-04 增加出站 SSO
 */
import request from '@/utils/request';

/** 授权码登录门户（与 Platform loginByCode 一致） */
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
  /** 目标客户端编码（sys_oauth_client.client_code） */
  client_code: string;
  /** 目标回调地址（签发 code 后重定向到此地址） */
  redirect_uri: string;
  /** 连接器编码（可选透传） */
  connector_code?: string;
  /** 防 CSRF 状态参数 */
  state?: string;
}

/** 出站 SSO 响应数据 */
export interface OAuthOutboundVo {
  /** 已拼好 code/state 的回调地址 */
  redirect_url: string;
  /** 一次性授权码 */
  code: string;
}

/** 出站 SSO 响应结果 */
export interface ROAuthOutboundVo {
  code?: number;
  msg?: string;
  data?: OAuthOutboundVo;
}

/**
 * 本端已登录用户跳转三方/平台（出站 SSO）
 * POST /auth/oauth/outbound
 */
export function oauthOutbound(params: OAuthOutboundRequest): Promise<ROAuthOutboundVo> {
  return request({
    url: '/auth/oauth/outbound',
    method: 'post',
    data: params
  });
}
