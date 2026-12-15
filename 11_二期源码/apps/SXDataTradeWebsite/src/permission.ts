import { to as tos } from 'await-to-js';
import type { LocationQuery, NavigationGuardNext, RouteLocationNormalized } from 'vue-router';
import router from './router';
import NProgress from 'nprogress';
import 'nprogress/nprogress.css';
import { getToken, setToken } from '@/utils/auth';
import { loginByUamCode } from '@/api/login';
import { isHttp, isPathMatch } from '@/utils/validate';
import { isRelogin } from '@/utils/request';
import { useUserStore } from '@/store/modules/user';
import { useSettingsStore } from '@/store/modules/settings';
import { usePermissionStore } from '@/store/modules/permission';
import { useSpaceStore } from '@/store/modules/space';
import { ElMessage } from 'element-plus/es';
import { clearUamReturnPath, getUamReturnPath, redirectToUnifiedLogin } from '@/utils/trustspace/unifiedLogin';

NProgress.configure({ showSpinner: false });
const whiteList = [
  '/home',
  '/register',
  '/social-callback',
  '/register*',
  '/register/*',
  '/portal',
  '/portal/*',
  '/portal/home',
  '/portal/party',
  '/portal/trade',
  '/portal/notice',
  '/portal/notice/*',
  '/portal/about',
  // 二期：子空间门户免登录
  '/space',
  '/space/**'
];

const isWhiteList = (path: string) => {
  return whiteList.some((pattern) => isPathMatch(pattern, path));
};

/* ======================== 4A 统一认证回调换票 ======================== */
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

/** 4A 回调授权码：支持直接 query.code 和 redirect 嵌套 query 里的 code */
const resolveAuthCode = (to: RouteLocationNormalized): string => {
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

const UAM_LOGIN_ERROR_TIP_MS = 3000;

const handleUamLoginFailure = async (msg?: string) => {
  const tip = String(msg || '').trim() || '登录失败，请重新登录';
  ElMessage.error({ message: tip, duration: UAM_LOGIN_ERROR_TIP_MS });
  await new Promise<void>((resolve) => {
    window.setTimeout(resolve, 2000);
  });
  await redirectToUnifiedLogin(false);
};

/** 4A 回调 code 换 token，成功返回 true 并完成后续跳转 */
const handleUamCodeCallback = async (to: RouteLocationNormalized, next: NavigationGuardNext): Promise<boolean> => {
  const code = resolveAuthCode(to);
  if (!code) return false;
  try {
    const res: any = await loginByUamCode(code);
    removeAuthCodeFromAddressBar();
    const accessToken = res?.data?.access_token;
    if (res?.code !== 200 || !accessToken) {
      await handleUamLoginFailure(res?.msg);
      next(false);
      NProgress.done();
      return true;
    }
    // 重新登录：先清理旧会话再写入新 token
    useUserStore().clearSession();
    setToken(accessToken);
    useUserStore().token = accessToken;

    const cleanQuery = stripAuthCodeQuery(to.query);
    const bizPath = resolveBizValuePathAfterCodeCleared();
    if (bizPath) {
      const nextQuery: LocationQuery = { ...cleanQuery };
      delete nextQuery.biz_value;
      next({ path: bizPath, query: nextQuery, replace: true });
      NProgress.done();
      return true;
    }

    // 优先回到发起统一登录前记录的页面（如行业子空间页面）
    const savedPath = getUamReturnPath();
    if (savedPath) {
      clearUamReturnPath();
      try {
        const resolved = router.resolve(savedPath);
        if (resolved?.path) {
          next({ path: resolved.path, query: resolved.query, hash: resolved.hash, replace: true });
          NProgress.done();
          return true;
        }
      } catch {
        /* ignore invalid saved path */
      }
    }

    const targetPath = to.path === '/' ? '/portal/home' : to.path;
    next({
      path: targetPath,
      query: cleanQuery,
      hash: to.path === '/' ? '' : to.hash,
      replace: true
    });
    NProgress.done();
    return true;
  } catch (e) {
    const errMsg = (e as { msg?: string; message?: string })?.msg || (e as Error)?.message;
    await handleUamLoginFailure(errMsg);
    next(false);
    NProgress.done();
    return true;
  }
};

router.beforeEach(async (to, from, next) => {
  NProgress.start();
  // 4A 回调带 code：先换票并回跳原页面，再进入后续守卫（白名单页面同样需要处理 code）
  if (await handleUamCodeCallback(to, next)) {
    return;
  }
  // 二期已清除本地登录页：登录统一跳转统一身份认证登录页
  if (to.path === '/login') {
    if (getToken()) {
      next('/portal/home');
    } else {
      redirectToUnifiedLogin();
      next(false);
    }
    NProgress.done();
    return;
  }
  if (getToken()) {
    to.meta.title && useSettingsStore().setTitle(to.meta.title as string);
    /* has token*/
    if (isWhiteList(to.path)) {
      next();
    } else {
      if (useUserStore().roles.length === 0) {
        isRelogin.show = true;
        // 判断当前用户是否已拉取完user_info信息
        const [err] = await tos(useUserStore().getInfo());
        if (err) {
          await useUserStore().logout();
          ElMessage.error(err);
          next({ path: '/' });
        } else {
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
          next({ path: to.path, replace: true, params: to.params, query: to.query, hash: to.hash, name: to.name as string }); // hack方法 确保addRoutes已完成
        }
      } else {
        next();
      }
    }
  } else {
    // 没有token
    if (isWhiteList(to.path)) {
      // 在免登录白名单，直接进入
      next();
    } else {
      const redirect = encodeURIComponent(to.fullPath || '/');
      // 二期：管理端（空间管理端 / 生态管理端）未登录直接跳统一身份认证登录页；其余仍回总门户首页（一期行为）
      if (to.path.startsWith('/space-admin') || to.path.startsWith('/eco-admin')) {
        redirectToUnifiedLogin();
        next(false);
      } else {
        next(`/portal/home?redirect=${redirect}`); // 重定向到门户首页
      }
      NProgress.done();
    }
  }
});

router.afterEach(() => {
  NProgress.done();
});
