import request from '@/utils/request';
import { AxiosPromise } from 'axios';
const baseUrl = 'data-trade';

/** 用户注册请求参数 */
export interface RegisterData {
  phonenumber: string;
  smsCode: string;
  userName: string;
  password: string;
  confirmPassword: string;
  email?: string;
}

/** 用户注册响应 */
export interface RegisterResult {
  code: number;
  msg: string;
  data: null;
}

/**
 * 用户注册
 * POST /user/userAdd
 */
export function registerUser(data: RegisterData): AxiosPromise<RegisterResult> {
  return request({
    url: baseUrl + '/user/userAdd',
    method: 'post',
    headers: {
      isToken: false,
      isEncrypt: true,
      repeatSubmit: false
    },
    data
  });
}
