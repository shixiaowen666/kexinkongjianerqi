import { to as tos } from 'await-to-js';
import type { LocationQuery, NavigationGuardNext, RouteLocationNormalized } from 'vue-router';
import router from './router';
import NProgress from 'nprogress';
import 'nprogress/nprogress.css';
import { getToken, setToken } from '@/utils/auth';
import { getUamLoginEntry, loginByUamCode, logoutByUam } from '@/api/login';
import { isHttp, isPathMatch } from '@/utils/validate';
import { isRelogin, redirectToPortalHome, redirectToUamLogin } from '@/utils/request';
import { useUserStore } from '@/store/modules/user';
import { useSettingsStore } from '@/store/modules/settings';
import { usePermissionStore } from '@/store/modules/permission';
import { useSpaceStore } from '@/store/modules/space';
import { ElMessage } from 'element-plus/es';

NProgress.configure({ showSpinner: false });
const whiteList = [
  // 二期：子空间门户免登录
  '/space',
  '/space/**'
];

const isWhiteList = (path: string) => {
  return whiteList.some((pattern) => isPathMatch(pattern, path));
};

/* ======================== 4A 门禁（与一期 DataTradePortal 保持一致） ========================
 * 1. 未登录无 code → GET /auth/uam/entry?purpose=login（一期后端），有 url 跳 4A
 * 2. 有 code 未登录 → POST /auth/uam/loginByCode（一期后端）；成功写 token、清 code，biz_value 为路径则跳
 * 3. 有 code 已登录 → GET /auth/uam/logout?redirect_url=当前地址；带 token 调完再清本地，有 url 再跳
 * 4. 无 code 已登录 → 不拦，继续业务守卫
 * 4A 回跳可能落在白名单页面（如 /space/fin/home?code=xxx），所以 code 回调处理先于白名单放行
 * ============================================================================================ */

const pickQueryValue = (v: unknown) => String(Array.isArray(v) ? (v[0] ?? '') : (v ?? '')).trim();

const getCodeFromSearch = (s: string) => new URLSearchParams(s.startsWith('?') ? s.slice(1) : s).get('code')?.trim() || '';

/** redirect 嵌套 query 里去掉 code（解析失败则原样返回） */
const stripCodeInsideRedirect = (redirectRaw: string): string => {
  if (!redirectRaw.includes('code=')) return redirectRaw;
  try {
    const decoded = decodeURIComponent(redirectRaw);
    const i = decoded.indexOf('?');
    if (i === -1) return redirectRaw;
    const pathPart = decoded.slice(0, i);
    const params = new URLSearchParams(decoded.slice(i + 1));
    params.delete('code');
    const qs = params.toString();
    return qs ? `${pathPart}?${qs}` : pathPart;
  } catch {
    return redirectRaw;
  }
};

/** 只认路由 to，不以 window.location 兜底（避免 replace 去 code 后仍读到旧值） */
const resolveAuthCode = (to?: RouteLocationNormalized) => {
  if (!to) return '';
  const direct = pickQueryValue(to.query.code);
  if (direct) return direct;
  const redirectRaw = pickQueryValue(to.query.redirect);
  if (!redirectRaw) return '';
  try {
    const decoded = decodeURIComponent(redirectRaw);
    const i = decoded.indexOf('?');
    return i === -1 ? '' : getCodeFromSearch(decoded.slice(i + 1));
  } catch {
    return '';
  }
};

const stripAuthCodeQuery = (query: LocationQuery): LocationQuery => {
  const nextQuery: LocationQuery = { ...query };
  delete nextQuery.code;
  if (typeof nextQuery.redirect === 'string') {
    nextQuery.redirect = stripCodeInsideRedirect(nextQuery.redirect);
  }
  return nextQuery;
};

const removeAuthCodeFromAddressBar = () => {
  try {
    const url = new URL(window.location.href);
    url.searchParams.delete('code');
    const redirect = url.searchParams.get('redirect');
    if (redirect) url.searchParams.set('redirect', stripCodeInsideRedirect(redirect));
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
  } catch {
    /* ignore */
  }
};

/** GET /auth/uam/entry?purpose=login（一期后端） */
const redirectByUamEntry = async () => {
  const res: any = await getUamLoginEntry();
  const url = res?.data?.url || res?.url;
  console.log('[4A] /auth/uam/entry?purpose=login', res);
  if (url) window.location.href = url;
};

const redirectByUamEntrySafe = async () => {
  try {
    await redirectByUamEntry();
  } catch (e) {
    console.log('[4A] /auth/uam/entry?purpose=login 失败', e);
  }
};

/** 4A 登录失败提示时长（3 秒） */
const UAM_LOGIN_ERROR_TIP_MS = 3000;

/** loginByCode 失败：展示接口 msg 3 秒，约 2 秒后经 /auth/uam/entry 跳回 4A 登录页 */
const handleUamLoginByCodeFailure = async (msg?: string) => {
  const tip = String(msg || '').trim() || '登录失败，请重新登录';
  ElMessage.error({ message: tip, duration: UAM_LOGIN_ERROR_TIP_MS });
  await new Promise<void>((resolve) => {
    window.setTimeout(resolve, 2000);
  });
  await redirectByUamEntrySafe();
};

/** POST /auth/uam/loginByCode → ok | redirect | fail */
const handleUamLoginByCode = async (to?: RouteLocationNormalized): Promise<'ok' | 'redirect' | 'fail'> => {
  const code = resolveAuthCode(to);
  if (!code) return 'fail';
  const res: any = await loginByUamCode(code);
  console.log('[4A] /auth/uam/loginByCode', { code, res });
  removeAuthCodeFromAddressBar();
  if (res?.code === 200) {
    const accessToken = res?.data?.access_token;
    if (!accessToken) {
      await handleUamLoginByCodeFailure(res?.msg);
      return 'redirect';
    }
    useUserStore().clearSession();
    setToken(accessToken);
    useUserStore().token = accessToken;
    return 'ok';
  }
  await handleUamLoginByCodeFailure(res?.msg);
  return 'redirect';
};

/** 地址栏 biz_value 为路径态（含 /，非 http）时返回可跳转 path（一期同款：仅取 path） */
const resolveBizValuePathAfterCodeCleared = (): string => {
  let raw = '';
  try {
    raw = new URL(window.location.href).searchParams.get('biz_value')?.trim() || '';
  } catch {
    raw = '';
  }
  if (!raw) return '';
  try {
    raw = decodeURIComponent(raw);
  } catch {
    /* 保持原值 */
  }
  raw = raw.trim();
  if (!raw.includes('/') || /^https?:\/\//i.test(raw) || raw.startsWith('//')) return '';
  const pathOnly = raw.split(/[?#]/)[0] || '';
  if (!pathOnly.includes('/')) return '';
  return pathOnly.startsWith('/') ? pathOnly : `/${pathOnly}`;
};

/** loginByCode 成功后：有路径态 biz_value 则跳，否则回当前 path（无 code） */
const nextAfterUamLoginByCodeOk = (to: RouteLocationNormalized, next: NavigationGuardNext) => {
  const cleanQuery = stripAuthCodeQuery(to.query);
  const bizPath = resolveBizValuePathAfterCodeCleared();
  if (bizPath) {
    const nextQuery: LocationQuery = { ...cleanQuery };
    delete nextQuery.biz_value;
    console.log('[4A] 清 code 后按 biz_value 跳转', bizPath);
    next({ path: bizPath, query: nextQuery, replace: true });
    return;
  }
  next({
    path: to.path === '/' ? '/space/fin/home' : to.path,
    query: cleanQuery,
    hash: to.hash,
    replace: true
  });
};

let uamLogoutInFlight = false;
const uamLogoutHandledCodes = new Set<string>();

/** GET /auth/uam/logout（一期后端）：带 token 调完 → clearSession → 有 url 则跳 */
const handleUamLogout = async (authCode: string) => {
  if (!authCode || uamLogoutHandledCodes.has(authCode) || uamLogoutInFlight) {
    console.log('[4A] /auth/uam/logout 跳过重复调用', { authCode, uamLogoutInFlight });
    return;
  }
  uamLogoutInFlight = true;
  uamLogoutHandledCodes.add(authCode);
  const redirectUrl = window.location.href;
  try {
    const res: any = await logoutByUam(redirectUrl);
    console.log('[4A] /auth/uam/logout', { redirect_url: redirectUrl, res });
    useUserStore().clearSession();
    const url = res?.data?.url || res?.url;
    if (url) window.location.href = url;
  } finally {
    uamLogoutInFlight = false;
  }
};

/**
 * 4A 门禁。返回 true 表示本次导航已处理完，调用方应直接 return
 */
const handleUamAuthGate = async (to: RouteLocationNormalized, next: NavigationGuardNext): Promise<boolean> => {
  const code = resolveAuthCode(to);
  const hasToken = !!getToken();

  if (code) {
    // 1. 有 code + 未登录 → loginByCode（白名单页面也处理，4A 回跳常落 /space/fin/home）
    if (!hasToken) {
      try {
        const outcome = await handleUamLoginByCode(to);
        if (outcome === 'ok') {
          nextAfterUamLoginByCodeOk(to, next);
          NProgress.done();
          return true;
        }
        if (outcome === 'redirect') {
          next(false);
          NProgress.done();
          return true;
        }
      } catch (e) {
        console.log('[4A] /auth/uam/loginByCode 失败', e);
        const errMsg = (e as { msg?: string; message?: string })?.msg || (e as Error)?.message;
        await handleUamLoginByCodeFailure(errMsg);
      }
      next(false);
      NProgress.done();
      return true;
    }

    // 2. 有 code + 已登录 → logout（带 token 调完再清本地）
    try {
      await handleUamLogout(code);
    } catch (e) {
      console.log('[4A] /auth/uam/logout 失败', e);
    }
    next(false);
    NProgress.done();
    return true;
  }

  if (isWhiteList(to.path)) return false;

  // 3. 无 code + 未登录 → entry（一期后端）
  if (!hasToken) {
    await redirectByUamEntrySafe();
    next(false);
    NProgress.done();
    return true;
  }
  return false;
};

router.beforeEach(async (to, from, next) => {
  NProgress.start();

  // 4A 回调带 code：先换票并回跳原页面，再进入后续守卫（白名单页面同样需要处理 code）
  if (await handleUamAuthGate(to, next)) return;

  if (to.path === '/login') {
    if (getToken()) {
      next('/space/fin/home');
    } else {
      await redirectToUamLogin();
      next(false);
    }
    NProgress.done();
    return;
  }

  if (getToken()) {
    to.meta.title && useSettingsStore().setTitle(to.meta.title as string);
    /* has token */
    if (isWhiteList(to.path)) {
      next();
    } else {
      if (useUserStore().roles.length === 0) {
        isRelogin.show = true;
        // 判断当前用户是否已拉取完 user_info 信息
        const [err] = await tos(useUserStore().getInfo());
        if (err) {
          isRelogin.show = false;
          useUserStore().clearSession();
          const errMsg = (err as { msg?: string; message?: string })?.msg || (err as Error)?.message || '登录状态已过期';
          ElMessage.error(errMsg);
          // 参考一期：登录态失效回门户首页，不再自动拉 4A 造成循环
          redirectToPortalHome();
          next(false);
          NProgress.done();
          return;
        }
        isRelogin.show = false;
        // 二期：登录后统一加载「我的空间」，保证管理端任意页面首个请求即携带 X-Space-Id（失败不阻断导航）
        await tos(useSpaceStore().loadMySpaces());
        const accessRoutes = await usePermissionStore().generateRoutes();
        // 根据roles权限生成可访问的路由表
        accessRoutes.forEach((route) => {
          if (!isHttp(route.path)) {
            router.addRoute(route); // 动态添加可访问路由表
          }
        });
        // @ts-expect-error hack方法 确保addRoutes已完成
        next({ path: to.path, replace: true, params: to.params, query: to.query, hash: to.hash, name: to.name as string });
      } else {
        next();
      }
    }
  } else {
    // 没有 token
    if (isWhiteList(to.path)) {
      // 在免登录白名单，直接进入
      next();
    } else {
      // 门禁已处理；此处兜底拦断
      next(false);
      NProgress.done();
    }
  }
});

router.afterEach(() => {
  NProgress.done();
});
