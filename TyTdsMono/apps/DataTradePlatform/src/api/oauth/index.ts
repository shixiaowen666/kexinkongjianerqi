import request from '@/utils/request';

/** 授权码登录平台 */
export function loginByCode(data: { code: string; client_id: string; client_code: string; state: string }) {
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

// ==================== 出站 SSO（跳转三方平台）====================

/**
 * 出站 SSO 请求参数
 */
export interface OAuthOutboundRequest {
  /** 目标三方客户端编码（sys_oauth_client.client_code），如 jingdong_client_code / anheng_client_code */
  client_code: string;
  /** 三方平台回调地址（签发 code 后重定向到此地址） */
  redirect_uri: string;
  /** 连接器编码（可选透传） */
  connector_code?: string;
  /** 防 CSRF 状态参数（原样回传三方） */
  state?: string;
}

/**
 * 出站 SSO 响应数据
 */
export interface OAuthOutboundVo {
  /** 已拼好 code/state 的三方回调地址，前端直接跳转即可 */
  redirect_url: string;
  /** 一次性授权码（短时有效，三方用其调用 /oauth/token） */
  code: string;
}

/**
 * 出站 SSO 响应结果
 */
export interface ROAuthOutboundVo {
  code?: number;
  msg?: string;
  data?: OAuthOutboundVo;
}

/**
 * 本平台已登录用户跳转三方平台（出站 SSO）
 * @description 请求需携带本平台登录 Token；签发一次性 code 后返回 redirect_url，前端跳转该地址；三方再 POST /oauth/token 用 code 换 access_token。
 * @param params 出站 SSO 请求参数
 * @returns 包含 redirect_url 的响应对象
 */
export function oauthOutbound(params: OAuthOutboundRequest): Promise<ROAuthOutboundVo> {
  return request({
    url: '/auth/oauth/outbound',
    method: 'post',
    data: params
  });
}
