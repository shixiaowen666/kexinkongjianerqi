import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import { LoginData, LoginResult, VerifyCodeResult, TenantInfo } from './types';
import { UserInfo } from '@/api/system/user/types';

// pc端固定客户端授权id
const clientId = import.meta.env.VITE_APP_CLIENT_ID;

/**
 * @param data {LoginData}
 * @returns
 */
export function login(data: LoginData): AxiosPromise<LoginResult> {
  const params = {
    ...data,
    clientId: data.clientId || clientId,
    grantType: data.grantType || 'password'
  };
  return request({
    url: '/auth/login',
    headers: {
      isToken: false,
      isEncrypt: true,
      repeatSubmit: false
    },
    method: 'post',
    data: params
  });
}

/**
 * 经办人登录：切换到选中企业经办身份
 * @param agentId loginUserAgentList 中的 agentId
 */
export function switchAgentLogin(agentId: number | string): AxiosPromise<LoginResult> {
  return request({
    url: '/auth/switchAgentLogin',
    method: 'post',
    data: { agentId }
  });
}

// 注册方法
export function register(data: any) {
  const params = {
    ...data,
    clientId: clientId,
    grantType: 'password'
  };
  return request({
    url: '/auth/register',
    headers: {
      isToken: false,
      isEncrypt: true,
      repeatSubmit: false
    },
    method: 'post',
    data: params
  });
}

/**
 * 注销
 */
export function logout() {
  if (import.meta.env.VITE_APP_SSE === 'true') {
    request({
      url: '/resource/sse/close',
      method: 'get'
    });
  }
  return request({
    url: '/auth/logout',
    method: 'post'
  });
}

/**
 * 获取验证码
 */
export function getCodeImg(): AxiosPromise<VerifyCodeResult> {
  return request({
    url: '/auth/code',
    headers: {
      isToken: false
    },
    method: 'get',
    timeout: 20000
  });
}

/**
 * 发送短信验证码（登录、注册共用，不返回验证码）
 * @param phonenumber 接收验证码的手机号
 */
export function getSmsCode(phonenumber: string): AxiosPromise<null> {
  return request({
    url: '/resource/sms/code',
    headers: {
      isToken: false
    },
    method: 'get',
    params: { phonenumber }
  });
}

/**
 * 第三方登录
 */
export function callback(data: LoginData): AxiosPromise<any> {
  const LoginData = {
    ...data,
    clientId: clientId,
    grantType: 'social'
  };
  return request({
    url: '/auth/social/callback',
    method: 'post',
    data: LoginData
  });
}

// 获取用户详细信息
export function getInfo(): AxiosPromise<UserInfo> {
  return request({
    url: '/system/user/getInfo',
    method: 'get'
  });
}

/**
 * 4A 登录入口
 * @param purpose 固定 login，用于换取统一认证地址
 */
export function getUamLoginEntry(): AxiosPromise<any> {
  return request({
    url: '/auth/uam/entry',
    headers: {
      isToken: false
    },
    method: 'get',
    params: { purpose: 'login' }
  });
}

/**
 * 4A 用授权码换登录态
 * @param code 地址栏回调 code
 */
export function loginByUamCode(code: string): AxiosPromise<any> {
  return request({
    url: '/auth/uam/loginByCode',
    headers: {
      isToken: false
    },
    method: 'post',
    data: { code }
  });
}

/**
 * 4A 退出登录
 * @param redirectUrl 可选。有 code+已登录回跳场景传当前地址；右上角主动退出不传
 */
export function logoutByUam(redirectUrl?: string): AxiosPromise<any> {
  return request({
    url: '/auth/uam/logout',
    method: 'get',
    ...(redirectUrl ? { params: { redirect_url: redirectUrl } } : {})
  });
}

// 获取租户列表
export function getTenantList(isToken: boolean): AxiosPromise<TenantInfo> {
  return request({
    url: '/auth/tenant/list',
    headers: {
      isToken: isToken
    },
    method: 'get'
  });
}
