/*
 * 标题：      permission.ts
 * 功能：      产品交付平台全局路由守卫
 * 说明：      鉴权、动态路由；切菜单时清理 PageQueryForm 查询条件缓存
 * 当前版本：   1.1
 * 开发信息：   存量文件补充 Info
 * 修改记录：
 * 修改人：        郭旭东
 * 修改时间：      2026-09-15
 * 修改内容：      接入 clearPageQueryCacheOnMenuSwitch；切菜单同步踢 keep-alive
 * 修改人：        Auto
 * 修改时间：      2026-10-29
 * 修改内容：      空菜单 /401 兜底与 needsRouteRecovery 死循环修复（见 utils/menu.ts）
 * 修改人：        yaolei
 * 修改时间：      2026-11-25
 * 修改内容：      loginByCode 返回 code != 200 时展示接口 msg 3 秒，约 2 秒后经 /auth/uam/entry 跳回 4A 登录页
 */
import { to as tos } from 'await-to-js';
import type { LocationQuery, NavigationGuardNext, RouteLocationNormalized } from 'vue-router';
import { clearPageQueryCacheOnMenuSwitch, resolvePageQueryMenuKey } from '@trustspace/components';
import router from './router';
import NProgress from 'nprogress';
import 'nprogress/nprogress.css';
import { getToken, setToken } from '@/utils/auth';
import { getUamLoginEntry, loginByUamCode, logoutByUam } from '@/api/login';
import { isHttp, isPathMatch } from '@/utils/validate';
import { isRelogin } from '@/utils/request';
import { useUserStore } from '@/store/modules/user';
import { useSettingsStore } from '@/store/modules/settings';
import { usePermissionStore, loadView } from '@/store/modules/permission';
import { useAppStore } from '@/store/modules/app';
import { useTagsViewStore } from '@/store/modules/tagsView';
import { ElMessage } from 'element-plus/es';
import { resolvePostLoginPath, ensureDynamicRoutes, needsRouteRecovery, isUnboundRole, exitUnboundRole } from '@/utils/menu';

NProgress.configure({ showSpinner: false });
const whiteList = ['/login', '/social-callback', '/register', '/oauthLoading', '/thirdAuthLoading']; // 不重定向白名单

const isThirdAuth = (path: string, name?: string | symbol | null) => name === 'thirdAuth' || path.includes('thirdAuth');

const ensureThirdAuthRoute = () => {
  const { matched } = router.resolve('/thirdAuth');
  if (matched.length && !matched.every((r) => r.path.includes('pathMatch'))) return false;
  if (router.hasRoute('thirdAuth')) router.removeRoute('thirdAuth');
  const component = loadView('thirdTest/index', 'thirdAuth');
  if (!component) return false;
  router.addRoute({ path: '/thirdAuth', name: 'thirdAuth', component });
  return true;
};

/**
 * 切菜单时清查询 session，并踢掉离开业务流列表的 keep-alive，避免内存里仍留着旧筛选
 */
const clearQueryCacheOnMenuSwitch = (to: RouteLocationNormalized, from: RouteLocationNormalized) => {
  if (!clearPageQueryCacheOnMenuSwitch(to, from)) return;
  const tagsViewStore = useTagsViewStore();
  const fromMenu = resolvePageQueryMenuKey(from);
  for (const view of tagsViewStore.getVisitedViews()) {
    if (view.path === fromMenu || resolvePageQueryMenuKey(view) === fromMenu) {
      void tagsViewStore.delCachedView(view);
    }
  }
};

const isWhiteList = (path: string) => {
  return whiteList.some((pattern) => isPathMatch(pattern, path));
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
 * 白名单（含 /login 本地登录）与 thirdAuth 不进本门禁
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

/** GET /auth/uam/logout：带 token 调完 → clearSession + 重置路由加载态 → 有 url 则跳 */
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
    usePermissionStore().resetRouteLoadState();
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
  if (isWhiteList(to.path) || isThirdAuth(to.path, to.name)) return false;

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

router.beforeEach(async (to, from, next) => {
  NProgress.start();
  // 切菜单清查询缓存；列表↔详情（同 activeMenu）保留
  clearQueryCacheOnMenuSwitch(to, from);
  // 4A 门禁：未登录跳 4A / 回调换票 / 换账号先登出
  if (await handleUamAuthGate(to, next)) return;
  if (isThirdAuth(to.path, to.name)) {
    getToken() && to.meta.title && useSettingsStore().setTitle(to.meta.title as string);
    const added = ensureThirdAuthRoute();
    added ? next({ path: to.fullPath, replace: true, query: to.query, hash: to.hash }) : next();
    return;
  }
  if (getToken()) {
    to.meta.title && useSettingsStore().setTitle(to.meta.title as string);
    /* has token*/
    if (to.path === '/login') {
      const targetPath = await resolvePostLoginPath(typeof to.query.redirect === 'string' ? decodeURIComponent(to.query.redirect) : undefined);
      next({ path: targetPath, replace: true });
      NProgress.done();
    } else if (isWhiteList(to.path)) {
      next();
    } else {
      if (useUserStore().roles.length === 0) {
        isRelogin.show = true;
        // 判断当前用户是否已拉取完user_info信息
        const [err] = await tos(useUserStore().getInfo());
        if (err) {
          await useUserStore().logout();
          ElMessage.error(err);
          await redirectByUamEntrySafe();
          abortNavigation(next);
        } else {
          isRelogin.show = false;
          const accessRoutes = await usePermissionStore().generateRoutes();
          if (isUnboundRole()) {
            await exitUnboundRole();
            await redirectByUamEntrySafe();
            abortNavigation(next);
            return;
          }
          // 根据roles权限生成可访问的路由表
          accessRoutes.forEach((route) => {
            if (!isHttp(route.path)) {
              router.addRoute(route); // 动态添加可访问路由表
            }
          });
          // @ts-expect-error hack方法 确保addRoutes已完成
          next({ path: to.path, replace: true, params: to.params, query: to.query, hash: to.hash, name: to.name as string }); // hack方法 确保addRoutes已完成
        }
      } else {
        const restored = await ensureDynamicRoutes();
        if (isUnboundRole()) {
          await exitUnboundRole();
          await redirectByUamEntrySafe();
          abortNavigation(next);
          return;
        }
        const resolved = router.resolve(to.fullPath);

        if (needsRouteRecovery(resolved)) {
          const targetPath = await resolvePostLoginPath(undefined);
          next({ path: targetPath, replace: true });
          NProgress.done();
          return;
        }

        if (restored) {
          // @ts-expect-error hack方法 确保 addRoutes 已完成
          next({ path: to.path, replace: true, params: to.params, query: to.query, hash: to.hash, name: to.name as string });
          return;
        }

        next();
      }
    }
  } else {
    // 没有token：白名单（含 /login 本地登录）直接进入；其余已被 4A 门禁处理，此处兜底拦断
    if (isWhiteList(to.path)) {
      // 在免登录白名单，直接进入
      next();
    } else {
      next(false);
      NProgress.done();
    }
  }
});

router.afterEach((to) => {
  if (to.name && !to.meta?.noCache && !to.meta?.hidden && !to.matched.some((r) => r.meta?.hidden)) {
    useTagsViewStore().addCachedView(to);
  }
  useAppStore().toggleSideBarHide(isThirdAuth(to.path, to.name));
  NProgress.done();
});
