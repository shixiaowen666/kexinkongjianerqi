/**
 * 标题：      jumpToPlatformAuth.ts
 * 功能：      门户未完成认证时 SSO 跳转数据交易平台认证页
 * 说明：      优先 oauthOutbound；失败则降级打开平台登录并带 redirect
 * 开发信息：   Created by 郭旭东 2026-09-04
 * 修改记录：
 *   - 2026-09-11：平台地址改为异步读取 dev/test 字典
 */
import { ElMessage } from 'element-plus';
import { oauthOutbound } from '@/api/oauth';
import { getWorkbenchPlatformUrl } from '@/config/workbenchPlatform';
import { useSubjectIdentityStore } from '@/store/modules/subjectIdentity';
import { useUserStore } from '@/store/modules/user';

/** 平台入站 SSO 使用的客户端编码（与平台 oauth/loading 换票一致） */
const PLATFORM_OAUTH_CLIENT_CODE = 'trustspace_business_client_code';

/** 平台 oauth 入站目标 route key，对应平台 ALLOWED_ROUTES.accountVerification */
const PLATFORM_VERIFICATION_ROUTE_KEY = 'accountVerification';

/** 防重入：同一会话内避免守卫反复触发跳转 */
let jumping = false;

const normalizePlatformOrigin = (url: string): string => {
  return url.replace(/\/+$/, '');
};

/** 拼平台 oauthLoading 回调地址 */
export const buildPlatformAuthRedirectUri = async (): Promise<string | undefined> => {
  const base = await getWorkbenchPlatformUrl('data-trade');
  if (!base) {
    return undefined;
  }
  return `${normalizePlatformOrigin(base)}/oauthLoading?route=${PLATFORM_VERIFICATION_ROUTE_KEY}`;
};

/** 降级：打开平台登录页，登录后由平台分流到认证 */
const fallbackOpenPlatformLogin = async () => {
  const base = await getWorkbenchPlatformUrl('data-trade');
  if (!base) {
    ElMessage.error('未配置数据交易平台地址，无法跳转认证');
    return;
  }
  const loginUrl = `${normalizePlatformOrigin(base)}/login?redirect=${encodeURIComponent('/accountVerification')}`;
  window.location.href = loginUrl;
};

/**
 * SSO 跳转平台认证页
 * @returns true 表示已发起跳转（或降级跳转）；false 表示未能跳转
 */
export const jumpToPlatformAuth = async (): Promise<boolean> => {
  if (jumping) {
    return true;
  }
  jumping = true;

  const redirectUri = await buildPlatformAuthRedirectUri();
  if (!redirectUri) {
    jumping = false;
    ElMessage.error('未配置数据交易平台地址，无法跳转认证');
    return false;
  }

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

    // 跳转前清理门户本地会话，避免审批期间仍以「已登录」停留门户
    useSubjectIdentityStore().reset();
    useUserStore().clearSession();
    window.location.href = redirectUrl;
    return true;
  } catch (error: any) {
    console.error('门户跳转平台认证 SSO 失败，降级打开平台登录:', error);
    ElMessage.warning(error?.message || error?.msg || '单点登录失败，请在平台重新登录完成认证');
    useSubjectIdentityStore().reset();
    useUserStore().clearSession();
    await fallbackOpenPlatformLogin();
    return true;
  }
};
