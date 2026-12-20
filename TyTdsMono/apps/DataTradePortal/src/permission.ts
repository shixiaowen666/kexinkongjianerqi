/**
 * 标题：      permission.ts
 * 功能：      门户全局路由守卫
 * 说明：      登录态下同步 enrollType；原逻辑为未完成认证则 SSO 跳转数据交易平台认证页，
 *             2026-11-24 路由守卫中的认证跳转分流已临时注释（状态同步保留），恢复时见下方各处「临时注释」
 * 开发信息：   基于原 permission；2026-09-04 增加主体认证分流
 * 当前版本：   1.2
 * 创建信息：   基于原 permission 创建
 * 修改记录：
 *   - 2026-09-24：高质量数据集加入未登录白名单，登录/未登录均可访问（修改人：郭旭东）
 * 修改人：       沈鑫
 *   -  2026-11-24：临时注释路由守卫 3 处「未完成认证跳转平台认证页」分流逻辑，保留 enrollType 状态同步
 *   -  2026-11-25：loginByCode 返回 code != 200 时展示接口 msg 3 秒，约 2 秒后经 /auth/uam/entry 跳回 4A 登录页（修改人：yaolei）
 *   -  2026-12-11：未登录白名单新增 /data-product、/data-resource（数据市场拆分后的两个列表页）
 * 修改人：       yaolei
 *   -  2026-12-18：登录态失效（getInfo 失败）改为回门户首页，不再跳 4A
 */
import { to as tos } from 'await-to-js';
import type { LocationQuery, NavigationGuardNext, RouteLocationNormalized } from 'vue-router';
import router from './router';
import NProgress from 'nprogress';
import 'nprogress/nprogress.css';
import { getToken, setToken } from '@/utils/auth';
import { getUamLoginEntry, loginByUamCode, logoutByUam } from '@/api/login';
import { isHttp, isPathMatch } from '@/utils/validate';
import { isRelogin, redirectToPortalHome } from '@/utils/request';
import { useUserStore } from '@/store/modules/user';
import { useSettingsStore } from '@/store/modules/settings';
import { usePermissionStore } from '@/store/modules/permission';
import { useSubjectIdentityStore } from '@/store/modules/subjectIdentity';
import { syncSubjectIdentityStatus } from '@/utils/subjectIdentity';
// 临时注释：路由守卫认证跳转分流暂缓，恢复时一并放开
// import { needsAccountVerification } from '@/utils/subjectIdentity';
// import { jumpToPlatformAuth } from '@/utils/jumpToPlatformAuth';
import { ElMessage } from 'element-plus/es';

NProgress.configure({ showSpinner: false });
const whiteList = [
  '/home',
  '/data-product',
  '/data-resource',
  '/trade-hall',
  '/trade-hall/**',
  '/demand-hall',
  '/demand-hall/**',
  '/merchant-hall',
  '/merchant-hall/**',
  '/specialArea',
  '/specialArea/**',
  '/special-zone',
  '/news',
  '/news/**',
  '/publicity',
  '/publicity/**',
  '/high-quality-dataset',
  '/high-quality-dataset/**',
  '/experience',
  '/experience/**',
  '/login',
  '/register',
  '/social-callback',
  '/oauthLoading',
  '/space',
  '/space/**',
  '/register*',
  '/register/*',
  '/publicity',
  '/publicity/**'
];

/** 跳转平台认证过程中不拦截的路径 */
const skipVerificationJumpPaths = ['/login', '/register', '/oauthLoading', '/social-callback'];

const isWhiteList = (path: string) => {
  return whiteList.some((pattern) => isPathMatch(pattern, path));
};

const shouldSkipVerificationJump = (path: string) => {
  return skipVerificationJumpPaths.some((p) => path === p || path.startsWith(`${p}/`));
};

const abortNavigation = (next: NavigationGuardNext) => {
  next(false);
  NProgress.done();
};

/* ======================== 4A 门禁（与数据交易平台 4A 对接一致） ========================
 * 1. 未登录无 code → GET /auth/uam/entry?purpose=login，有 url 跳 4A
 * 2. 有 code 未登录 → POST /auth/uam/loginByCode；成功写 token、清 code，biz_value 为路径则跳，否则走正常守卫；失败有 url 则跳
 * 3. 有 code 已登录 → GET /auth/uam/logout?redirect_url=当前地址（带 token 调完再清本地），有 url 再跳；回跳带 code 走第 2 步
 * 4. 无 code 已登录 → 不拦，继续业务守卫
 * 白名单（门户公开页 + /login 本地登录）不进本门禁
 * ======================================================== */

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

/** GET /auth/uam/entry?purpose=login */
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

/**
 * loginByCode 失败（code != 200 / 缺 access_token）：展示接口 msg 3 秒，
 * 约 2 秒后经 /auth/uam/entry 换取的地址跳回 4A 登录页重新认证
 */
const handleUamLoginByCodeFailure = async (msg?: string) => {
  const tip = String(msg || '').trim() || '登录失败，请重新登录';
  ElMessage.error({ message: tip, duration: UAM_LOGIN_ERROR_TIP_MS });
  // 提示先展示约 2 秒，再跳回 4A 登录页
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
    setToken(accessToken);
    useUserStore().token = accessToken;
    return 'ok';
  }
  await handleUamLoginByCodeFailure(res?.msg);
  return 'redirect';
};

/** 地址栏 biz_value 为路径态（含 /，非 http）时返回可跳转 path */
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
    path: to.path,
    query: cleanQuery,
    hash: to.hash,
    replace: true
  });
};

let uamLogoutInFlight = false;
const uamLogoutHandledCodes = new Set<string>();

/** GET /auth/uam/logout：带 token 调完 → clearSession（门户守卫按 roles 重新拉路由）→ 有 url 则跳 */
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
  if (isWhiteList(to.path)) return false;

  const code = resolveAuthCode(to);
  const hasToken = !!getToken();

  // 1. 无 code + 未登录 → entry
  if (!code) {
    if (hasToken) return false;
    await redirectByUamEntrySafe();
    abortNavigation(next);
    return true;
  }

  // 2. 有 code + 未登录 → loginByCode
  if (!hasToken) {
    try {
      const outcome = await handleUamLoginByCode(to);
      if (outcome === 'ok') {
        nextAfterUamLoginByCodeOk(to, next);
        NProgress.done();
        return true;
      }
      if (outcome === 'redirect') {
        abortNavigation(next);
        return true;
      }
    } catch (e) {
      console.log('[4A] /auth/uam/loginByCode 失败', e);
      const errMsg = (e as { msg?: string; message?: string })?.msg || (e as Error)?.message;
      await handleUamLoginByCodeFailure(errMsg);
    }
    abortNavigation(next);
    return true;
  }

  // 3. 有 code + 已登录 → logout
  try {
    await handleUamLogout(code);
  } catch (e) {
    console.log('[4A] /auth/uam/logout 失败', e);
  }
  abortNavigation(next);
  return true;
};

// 临时注释：未完成认证时跳转平台并取消当前导航（分流暂缓，恢复时放开）
// const redirectToPlatformAuth = async (next: (arg?: false) => void) => {
//   next(false);
//   NProgress.done();
//   await jumpToPlatformAuth();
// };

router.beforeEach(async (to, from, next) => {
  NProgress.start();
  // 访问根路径（IP 直达）一律进门户首页：home 在白名单，未登录可匿名浏览，不触发 4A 门禁
  // 但 4A 回调会 302 回根路径并携带 code（/?code=xxx），此时不能重定向丢 code，
  // 需先交给 4A 门禁换票（对齐数据交易/基础支撑：两者均无根路径重定向）
  if (to.path === '/' && !resolveAuthCode(to)) {
    next({ path: '/home', replace: true });
    NProgress.done();
    return;
  }
  // /login 恢复本地登录页（白名单放行）；门户「登录」按钮仍走 4A（见 index.vue goLogin）
  if (await handleUamAuthGate(to, next)) return;
  if (getToken()) {
    to.meta.title && useSettingsStore().setTitle(to.meta.title as string);

    if (to.path === '/login') {
      if (!useSubjectIdentityStore().statusLoaded && useUserStore().roles.length > 0) {
        await syncSubjectIdentityStatus();
      }
      if (useUserStore().roles.length === 0) {
        const [err] = await tos(useUserStore().getInfo());
        if (!err) {
          await syncSubjectIdentityStatus();
        }
      } else if (!useSubjectIdentityStore().statusLoaded) {
        await syncSubjectIdentityStatus();
      }

      // 临时注释：已登录访问 /login 时不再强制跳平台认证
      // if (needsAccountVerification()) {
      //   await redirectToPlatformAuth(next);
      //   return;
      // }
      next({ path: '/home' });
      NProgress.done();
      return;
    }

    if (shouldSkipVerificationJump(to.path)) {
      next();
      return;
    }

    if (useUserStore().roles.length === 0) {
      isRelogin.show = true;
      const [err] = await tos(useUserStore().getInfo());
      if (err) {
        isRelogin.show = false;
        try {
          await useUserStore().logout();
        } catch {
          useUserStore().clearSession();
        }
        const errMsg = (err as { msg?: string; message?: string })?.msg || (err as Error)?.message || '登录状态已过期';
        ElMessage.error(errMsg);
        redirectToPortalHome();
        abortNavigation(next);
      } else {
        isRelogin.show = false;
        await syncSubjectIdentityStatus();
        // 临时注释：首次进入路由时不再强制跳平台认证
        // if (needsAccountVerification()) {
        //   await redirectToPlatformAuth(next);
        //   return;
        // }
        const accessRoutes = await usePermissionStore().generateRoutes();
        accessRoutes.forEach((route) => {
          if (!isHttp(route.path)) {
            router.addRoute(route);
          }
        });
        // @ts-expect-error hack方法 确保addRoutes已完成
        next({ path: to.path, replace: true, params: to.params, query: to.query, hash: to.hash, name: to.name as string });
      }
    } else {
      if (!useSubjectIdentityStore().statusLoaded) {
        await syncSubjectIdentityStatus();
      }
      // 临时注释：后续每次导航不再强制跳平台认证
      // if (needsAccountVerification()) {
      //   await redirectToPlatformAuth(next);
      //   return;
      // }
      next();
    }
  } else {
    useSubjectIdentityStore().reset();
    // 没有token：白名单（门户公开页 + /login）直接进入；其余已被 4A 门禁处理，此处兜底拦断
    if (isWhiteList(to.path)) {
      next();
    } else {
      next(false);
      NProgress.done();
    }
  }
});

router.afterEach(() => {
  NProgress.done();
});
