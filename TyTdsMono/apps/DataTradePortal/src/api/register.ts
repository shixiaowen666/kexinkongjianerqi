/**
 * 标题：      api/register.ts
 * 功能：      数据交易门户账号注册接口
 * 说明：      与数据交易平台一致，对接 POST data-trade/user/userAdd
 * 当前版本：  1.0
 * 创建信息：  Created by 郭旭东 on 2026-09-03
 */
import request from '@/utils/request';
import { AxiosPromise } from 'axios';

const baseUrl = 'data-trade';

/** 用户注册请求参数 */
export interface RegisterData {
  /** 手机号 */
  phonenumber: string;
  /** 短信验证码 */
  smsCode: string;
  /** 账号名称 */
  userName: string;
  /** 密码 */
  password: string;
  /** 确认密码 */
  confirmPassword: string;
  /** 邮箱（可选） */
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
