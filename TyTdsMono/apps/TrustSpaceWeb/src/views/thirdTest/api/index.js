/**
 * 标题：      thirdTest/api/index.js
 * 功能：      统一身份认证相关接口
 * 说明：      authenticate 响应可含 authorizeUrl / access_token / needSelectAgent / loginUserAgentList
 * 当前版本：   1.2
 * 修改记录：
 *   - 2026-09-11：说明补充经办人相关响应字段
 *   - 2026-09-11：弹窗触发字段改为 needSelectAgent
 *   - 2026-09-11：支持 authSession 二次认证换 authorizeUrl
 */
import request from '@/utils/request';

/** 账号密码认证，换取授权跳转地址 */
export function authenticate(data) {
  return request.post('/auth/oauth/authenticate', data);
}

/** 授权码换取登录令牌 */
export function loginByCode(data) {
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
