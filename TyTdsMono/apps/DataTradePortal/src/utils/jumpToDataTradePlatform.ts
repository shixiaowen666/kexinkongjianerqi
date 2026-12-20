/**
 * 标题：      jumpToDataTradePlatform.ts
 * 功能：      门户 SSO 跳转数据交易平台（按环境字典选地址）
 * 说明：      已登录走 oauthOutbound → 平台 oauthLoading；未认证则走认证跳转；失败降级直开平台
 * 当前版本：     1.1
 * 开发信息：   Created by 郭旭东 on 2026-09-10
 * 修改记录：
 *   - 2026-09-11：平台地址改为异步读取 dev/test 字典
 * 修改人：       沈鑫
 *   -  2026-12-08：未登录跳转改用临时 a 标签打开平台，移除 noopener 导致 window.open 恒返回 null 的误报提示
 */
import { ElMessage } from 'element-plus';
import { oauthOutbound } from '@/api/oauth';
import { getWorkbenchPlatformUrl } from '@/config/workbenchPlatform';
import { getToken } from '@/utils/auth';
import { jumpToPlatformAuth } from '@/utils/jumpToPlatformAuth';
import { needsAccountVerification, syncSubjectIdentityStatus } from '@/utils/subjectIdentity';
import { useSubjectIdentityStore } from '@/store/modules/subjectIdentity';

/** 平台入站 SSO 客户端编码（与平台 oauth/loading 换票一致） */
const PLATFORM_OAUTH_CLIENT_CODE = 'trustspace_business_client_code';

/** 防重复点击 */
let jumping = false;

const normalizePlatformOrigin = (url: string): string => {
  return url.replace(/\/+$/, '');
};

/**
 * 未登录时新标签页打开交易平台根地址，由平台路由守卫调 /auth/uam/entry（带 DataTransaction 标识）
 * 勿在门户调 getUamLoginEntry，否则 4A 回跳仍进入门户
 */
export const redirectToDataTradePlatformUamLogin = async (): Promise<boolean> => {
  const base = await getWorkbenchPlatformUrl('data-trade');
  if (!base) {
    ElMessage.error('未配置数据交易平台地址');
    return false;
  }
  const targetUrl = `${normalizePlatformOrigin(base)}/`;
  // noopener 会让 window.open 始终返回 null，无法据此判断是否被拦截；改用临时 a 标签打开新标签页
  // target="_blank" 在现代浏览器中已隐含 noopener 行为，显式 rel 保留 noreferrer 的安全效果
  const link = document.createElement('a');
  link.href = targetUrl;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return true;
};

/**
 * SSO 跳转数据交易平台首页（新窗口）
 * @returns 'need-login' 未登录；true 已发起跳转；false 未能跳转
 */
export const jumpToDataTradePlatform = async (): Promise<boolean | 'need-login'> => {
  if (jumping) {
    return true;
  }

  const base = await getWorkbenchPlatformUrl('data-trade');
  if (!base) {
    ElMessage.error('未配置数据交易平台地址');
    return false;
  }

  if (!getToken()) {
    return 'need-login';
  }

  if (!useSubjectIdentityStore().statusLoaded) {
    await syncSubjectIdentityStatus();
  }
  if (needsAccountVerification()) {
    return jumpToPlatformAuth();
  }

  jumping = true;
  const redirectUri = `${normalizePlatformOrigin(base)}/oauthLoading`;

  try {
    const res = await oauthOutbound({
      client_code: PLATFORM_OAUTH_CLIENT_CODE,
      redirect_uri: redirectUri,
      state: String(Date.now())
    });
    const redirectUrl = res?.data?.redirect_url;
    if (!redirectUrl) {
      throw new Error(res?.msg || '获取平台跳转地址失败');
    }
    window.open(redirectUrl, '_blank');
    return true;
  } catch (error: any) {
    console.error('门户跳转数据交易平台 SSO 失败，降级直开平台:', error);
    ElMessage.warning(error?.message || error?.msg || '单点登录失败，已为您打开数据交易平台');
    window.open(base, '_blank');
    return true;
  } finally {
    jumping = false;
  }
};
