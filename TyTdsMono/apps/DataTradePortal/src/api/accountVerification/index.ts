/**
 * 标题：      index.ts
 * 功能：      门户主体认证状态接口
 * 说明：      仅查询 GET data-trade/user/status，供登录后跳转平台认证分流
 * 开发信息：   Created by 郭旭东 2026-09-04
 */
import request from '@/utils/request';
import type { AxiosPromise } from 'axios';
import type { UserVerificationStatusVO } from './types';

const baseUrl = 'data-trade';

/**
 * 查询当前用户认证状态
 * GET data-trade/user/status
 */
export const getUserVerificationStatus = (): AxiosPromise<UserVerificationStatusVO> => {
  return request({
    url: baseUrl + '/user/status',
    method: 'get'
  });
};
