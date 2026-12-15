/**
 * 统一身份认证登录跳转
 * 二期门户不再提供本地登录页，登录统一跳转测试环境统一登录页（与一期保持一致）。
 * 优先通过二期后端代理调用一期 /auth/uam/entry 获取当前环境配置的统一认证地址，
 * 接口不可用时再使用 VITE_APP_UNIFIED_LOGIN_URL / 默认测试环境地址兜底。
 */
const DEFAULT_UNIFIED_LOGIN_URL =
  'http://172.16.21.2:31010/YHZXAPI/oauth/authorize?client_id=2117786384364785665&redirect_uri=http%3A%2F%2F172.16.21.2%3A20086&response_type=page_code';

export const UNIFIED_LOGIN_URL = (import.meta.env.VITE_APP_UNIFIED_LOGIN_URL || DEFAULT_UNIFIED_LOGIN_URL).trim();

const UAM_RETURN_PATH_KEY = 'uam-return-path';
const UAM_ENTRY_URL = `${(import.meta.env.VITE_APP_BASE_API || '').replace(/\/+$/, '')}/auth/uam/entry?purpose=login`;

/**
 * 校验 /auth/uam/entry 返回的 4A 地址参数。
 * 4A 的 authorize 接口缺少 response_type 会返回 700「响应类型必设」，
 * 缺少 redirect_uri 会返回 700「登录跳转地址必设」；
 * 这里按测试环境门户默认参数补齐，避免后端返回异常地址时直接跳到 4A 报错页。
 */
const ensureUamLoginUrl = (rawUrl: string): string => {
  const fallback = new URL(UNIFIED_LOGIN_URL);
  let url: URL;
  try {
    url = new URL(rawUrl.trim());
  } catch {
    return UNIFIED_LOGIN_URL;
  }
  if (!url.pathname.includes('/oauth/authorize')) {
    return url.toString();
  }
  ['client_id', 'redirect_uri', 'response_type'].forEach((key) => {
    if (!url.searchParams.get(key)) {
      const fallbackValue = fallback.searchParams.get(key);
      if (fallbackValue) url.searchParams.set(key, fallbackValue);
    }
  });
  return url.toString();
};

/** 记录发起统一登录前所在的页面，换票成功后返回该页面 */
const saveUamReturnPath = (): void => {
  try {
    const url = new URL(window.location.href);
    if (url.pathname === '/' || url.pathname === '/login' || url.searchParams.has('code')) return;
    sessionStorage.setItem(UAM_RETURN_PATH_KEY, `${url.pathname}${url.search}${url.hash}`);
  } catch {
    /* ignore */
  }
};

/** 获取换票成功后应返回的页面 */
export const getUamReturnPath = (): string => {
  try {
    return sessionStorage.getItem(UAM_RETURN_PATH_KEY) || '';
  } catch {
    return '';
  }
};

/** 清除已使用的回跳页面 */
export const clearUamReturnPath = (): void => {
  try {
    sessionStorage.removeItem(UAM_RETURN_PATH_KEY);
  } catch {
    /* ignore */
  }
};

const fetchUnifiedLoginUrl = async (): Promise<string> => {
  try {
    const response = await fetch(UAM_ENTRY_URL, {
      method: 'GET',
      headers: {
        clientid: import.meta.env.VITE_APP_CLIENT_ID || '',
        'Client-Plat': 'DataTradePortal'
      }
    });
    if (response.ok) {
      const result: any = await response.json();
      const url = result?.data?.url || result?.url;
      if (typeof url === 'string' && url.trim()) return ensureUamLoginUrl(url);
    }
  } catch (e) {
    console.warn('[4A] 获取统一认证地址失败，使用兜底地址', e);
  }
  return UNIFIED_LOGIN_URL;
};

/** 跳转到统一身份认证登录页；saveReturn=false 用于换票失败重试，保留最初记录的返回页面 */
export const redirectToUnifiedLogin = async (saveReturn = true): Promise<void> => {
  if (saveReturn) saveUamReturnPath();
  const url = await fetchUnifiedLoginUrl();
  window.location.href = url;
};
