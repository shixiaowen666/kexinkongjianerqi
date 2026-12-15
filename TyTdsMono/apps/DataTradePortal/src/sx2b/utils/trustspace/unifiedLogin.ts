import { getUamLoginEntry } from '@/api/login';

/** 测试环境统一身份认证登录页（与一期保持一致） */
export const UNIFIED_LOGIN_URL =
  'http://172.16.21.2:31010/YHZXAPI/oauth/authorize?client_id=2117786384364785665&redirect_uri=http%3A%2F%2F172.16.21.2%3A20086&response_type=page_code';

/**
 * 与一期门户登录一致：优先通过 /auth/uam/entry 获取统一认证地址并整页跳转；
 * 接口不可用时兜底跳转到测试环境统一登录页，不再跳转站内 /login。
 */
export async function redirectToUnifiedLogin(): Promise<void> {
  try {
    const res: any = await getUamLoginEntry();
    const url = res?.data?.url || res?.url;
    if (url) {
      window.location.href = url;
      return;
    }
  } catch (e) {
    console.log('[4A] /auth/uam/entry?purpose=login 失败', e);
  }
  window.location.href = UNIFIED_LOGIN_URL;
}
