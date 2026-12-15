/**
 * 标题：      menu.ts
 * 功能：      动态菜单 / 登录后跳转 / 空菜单兜底
 * 说明：      无菜单或无可达菜单时退出，避免 needsRouteRecovery 与 /401 互相跳转卡死浏览器
 * 当前版本：   1.1
 * 修改记录：
 * 修改人：       沈鑫
 *   -  2026-10-29：排除 /401 等终态页的 recovery；无可用菜单统一 exitUnboundRole
 *   -  2026-11-20：修复 getNormalPath('/') 返回空串导致 needsRouteRecovery 跳过根路由兜底；登录态访问 / 时由空白根布局改为兜底跳转第一个菜单
 */
import type { RouteLocationMatched, RouteRecordRaw } from 'vue-router';
import { ElMessage } from 'element-plus/es';
import router from '@/router';
import { useUserStore } from '@/store/modules/user';
import { usePermissionStore } from '@/store/modules/permission';
import { getNormalPath } from '@/utils/ruoyi';
import { isExternal, isHttp } from '@/utils/validate';

const UNBOUND_ROLE_MESSAGE = '当前登录用户未绑定角色，请联系管理员';

/**
 * 终态页：禁止再走 needsRouteRecovery。
 * /401 等页本身没有业务 meta.title，若再 recovery → resolvePostLoginPath → /401，会无限重定向卡死标签页。
 */
const RECOVERY_SKIP_PATHS = new Set(['/401', '/404', '/login', '/oauthLoading', '/register', '/social-callback']);

/** getRouters 已返回且没有任何菜单，或有菜单但侧栏无可达叶子 */
export const isUnboundRole = (): boolean => {
  const permissionStore = usePermissionStore();
  if (!permissionStore.isRoutesLoaded()) {
    return false;
  }
  if (!permissionStore.getHasRemoteMenus()) {
    return true;
  }
  return !getFirstMenuPath(permissionStore.getSidebarRoutes());
};

let unboundRoleNotifying = false;

/**
 * 无角色、getRouters 为空时提示并退出，避免路由守卫反复刷新
 */
export const exitUnboundRole = async (): Promise<void> => {
  if (unboundRoleNotifying) return;
  unboundRoleNotifying = true;
  ElMessage.error(UNBOUND_ROLE_MESSAGE);
  const userStore = useUserStore();
  try {
    await userStore.logout();
  } catch {
    userStore.clearSession();
  } finally {
    usePermissionStore().resetRouteLoadState();
    unboundRoleNotifying = false;
  }
};

const joinPath = (basePath: string, routePath: string): string => {
  if (!routePath || isExternal(routePath) || isHttp(routePath)) {
    return routePath;
  }
  if (routePath.startsWith('/')) {
    return getNormalPath(routePath);
  }
  return getNormalPath(`${basePath}/${routePath}`);
};

const isRedirectPlaceholder = (redirect: RouteRecordRaw['redirect']): boolean => {
  return redirect === 'noRedirect' || redirect === 'noredirect';
};

const findFirstNamedRoute = (routes: RouteRecordRaw[]): RouteRecordRaw | undefined => {
  for (const route of routes) {
    if (route.name) {
      return route;
    }
    if (route.children?.length) {
      const found = findFirstNamedRoute(route.children);
      if (found) {
        return found;
      }
    }
  }
  return undefined;
};

const registerAddRoutes = (routes: RouteRecordRaw[]): void => {
  routes.forEach((route) => {
    if (!isHttp(route.path)) {
      router.addRoute(route);
    }
  });
};

const is404CatchAllMatch = (matched: RouteLocationMatched[]): boolean => {
  return matched.length > 0 && matched.every((record) => record.path.includes('pathMatch'));
};

/**
 * 获取侧边栏第一个可访问菜单路径（与 SidebarItem 展示顺序一致）
 */
export const getFirstMenuPath = (routes: RouteRecordRaw[], basePath = ''): string | undefined => {
  for (const route of routes) {
    if (route.hidden) {
      continue;
    }
    if (isHttp(route.path) || isExternal(route.path)) {
      continue;
    }

    const currentPath = joinPath(basePath, route.path);
    const visibleChildren = (route.children || []).filter((child) => !child.hidden);

    if (visibleChildren.length === 1 && !route.alwaysShow) {
      const child = visibleChildren[0];
      const childVisibleChildren = (child.children || []).filter((item) => !item.hidden);
      if (childVisibleChildren.length === 0 && child.meta) {
        return joinPath(currentPath, child.path);
      }
    }

    if (visibleChildren.length > 0) {
      const nestedPath = getFirstMenuPath(visibleChildren, currentPath);
      if (nestedPath) {
        return nestedPath;
      }
      continue;
    }

    if (route.meta && !isRedirectPlaceholder(route.redirect)) {
      return currentPath;
    }
  }

  return undefined;
};

/** 动态路由是否已注册到 Vue Router */
export const isDynamicRoutesRegistered = (): boolean => {
  const permissionStore = usePermissionStore();
  const addRoutes = permissionStore.getAddRoutes();
  if (addRoutes.length === 0) {
    return false;
  }

  const namedRoute = findFirstNamedRoute(addRoutes);
  if (namedRoute?.name && router.hasRoute(namedRoute.name as string)) {
    return true;
  }

  const firstPath = getFirstMenuPath(permissionStore.getSidebarRoutes());
  if (!firstPath) {
    return false;
  }

  const resolved = router.resolve(firstPath);
  return resolved.matched.length > 0 && !is404CatchAllMatch(resolved.matched);
};

/**
 * 当前目标路由是否需要兜底到默认页
 *
 * 注意：/401、/login 等终态页必须跳过，否则会与 resolvePostLoginPath 形成死循环。
 */
export const needsRouteRecovery = (to: { path: string; matched: RouteLocationMatched[] }): boolean => {
  // 注意：getNormalPath 会去掉尾部斜杠，getNormalPath('/') 返回 ''，
  // 会导致 '/' 被误判为空路径而跳过兜底，页面停在无 redirect 的根 Layout（空白）；
  // 因此根路径需先归一回 '/' 再判断
  const path = !to.path ? '' : getNormalPath(to.path) || '/';
  if (!path || RECOVERY_SKIP_PATHS.has(path)) {
    return false;
  }
  if (path === '/') {
    return true;
  }
  if (!to.matched.length) {
    return true;
  }
  if (is404CatchAllMatch(to.matched)) {
    return true;
  }
  return !to.matched.some((record) => record.meta?.title);
};

/** 拉取用户信息并注册动态路由，返回是否发生了路由恢复 */
export const ensureDynamicRoutes = async (): Promise<boolean> => {
  const userStore = useUserStore();
  const permissionStore = usePermissionStore();

  if (userStore.roles.length === 0) {
    await userStore.getInfo();
  }

  if (permissionStore.getAddRoutes().length === 0) {
    if (permissionStore.isRoutesLoaded() && !permissionStore.getHasRemoteMenus()) {
      return false;
    }
    const accessRoutes = await permissionStore.generateRoutes();
    registerAddRoutes(accessRoutes);
    return accessRoutes.length > 0;
  }

  if (!isDynamicRoutesRegistered()) {
    registerAddRoutes(permissionStore.getAddRoutes());
    return true;
  }

  return false;
};

/** 登录后默认跳转：有 redirect 用 redirect，否则取第一个菜单；无可用菜单则退出登录 */
export const resolvePostLoginPath = async (redirect?: string): Promise<string> => {
  if (redirect && redirect !== '/' && redirect !== '/login' && !RECOVERY_SKIP_PATHS.has(getNormalPath(redirect))) {
    return redirect;
  }

  await ensureDynamicRoutes();
  if (isUnboundRole()) {
    await exitUnboundRole();
    return '/login';
  }
  const firstPath = getFirstMenuPath(usePermissionStore().getSidebarRoutes());
  if (!firstPath) {
    await exitUnboundRole();
    return '/login';
  }
  return firstPath;
};
