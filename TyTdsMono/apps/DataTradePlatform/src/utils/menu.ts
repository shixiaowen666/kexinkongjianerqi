import type { RouteLocationMatched, RouteRecordRaw } from 'vue-router';
import { ElMessage } from 'element-plus/es';
import router from '@/router';
import { useUserStore } from '@/store/modules/user';
import { usePermissionStore } from '@/store/modules/permission';
import { getNormalPath } from '@/utils/ruoyi';
import { isExternal, isHttp } from '@/utils/validate';
import { isAccountVerificationRoute, needsAccountVerification, shouldLoadBusinessRoutes } from '@/utils/subjectIdentity';

const UNBOUND_ROLE_MESSAGE = '当前登录用户未绑定角色，请联系管理员';

/** getRouters 已返回且没有任何菜单 */
export const isUnboundRole = (): boolean => {
  const permissionStore = usePermissionStore();
  return permissionStore.isRoutesLoaded() && !permissionStore.getHasRemoteMenus();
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

/**
 * 菜单与动态路由工具
 *
 * 与 subjectIdentity.ts 配合：
 * - 正常账号（enrollType=0）：通过 generateRoutes → getRouters 拉取侧栏菜单
 * - 认证账号（enrollType=1/2/3）：跳过 getRouters，仅使用 constantRoutes 中的认证页
 */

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
 * 当前目标路由是否需要兜底到默认页（仅正常账号生效）
 *
 * 认证账号直接返回 false，避免在 /accountVerification/** 上误判后
 * 又去 resolvePostLoginPath → getRouters → /401 的死循环。
 */
export const needsRouteRecovery = (to: { path: string; matched: RouteLocationMatched[] }): boolean => {
  if (!shouldLoadBusinessRoutes()) {
    return false;
  }

  const path = getNormalPath(to.path);
  if (!path || path === '/') {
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

/**
 * 确保业务动态路由已注册（内部会调用 getRouters）
 *
 * 认证账号直接返回 false，不发起网络请求。
 * 正常账号：必要时 getInfo + generateRoutes + router.addRoute。
 */
export const ensureDynamicRoutes = async (): Promise<boolean> => {
  if (!shouldLoadBusinessRoutes()) {
    return false;
  }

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

/**
 * 登录后加载业务路由的统一入口
 *
 * 应在 syncSubjectIdentityStatus 之后调用：
 * - 认证账号：返回 []，不调 getRouters
 * - 正常账号：首次 generateRoutes，后续复用 permissionStore 缓存
 */
export const loadBusinessRoutes = async (): Promise<RouteRecordRaw[]> => {
  if (!shouldLoadBusinessRoutes()) {
    return [];
  }

  const permissionStore = usePermissionStore();
  if (permissionStore.isRoutesLoaded() && !permissionStore.getHasRemoteMenus()) {
    return [];
  }
  if (permissionStore.getAddRoutes().length > 0) {
    registerAddRoutes(permissionStore.getAddRoutes());
    return permissionStore.getAddRoutes();
  }

  const accessRoutes = await permissionStore.generateRoutes();
  registerAddRoutes(accessRoutes);
  return accessRoutes;
};

/** 侧栏置顶的「我的身份」 */
const isMyIdentityMenu = (route: RouteRecordRaw): boolean => {
  const path = (route.path || '').replace(/^\//, '').toLowerCase();
  if (path === 'usermyidentity' || path.startsWith('usermyidentity/')) return true;
  const titles = [route.meta?.title, ...(route.children || []).map((child) => child.meta?.title)];
  return titles.some((title) => String(title || '') === '我的身份');
};

/**
 * 登录后默认跳转路径
 *
 * 1. 有合法 redirect → 使用 redirect
 * 2. 认证账号 → 返回 '/'（实际跳转由 resolveAccountVerificationRoute 处理，此处不触发 getRouters）
 * 3. 正常账号 → 侧栏第一个菜单；买卖双方共同身份优先「我的身份」；无菜单时 /401
 */
export const resolvePostLoginPath = async (redirect?: string): Promise<string> => {
  const normalizedRedirect = redirect ? getNormalPath(redirect) : undefined;
  if (
    normalizedRedirect &&
    normalizedRedirect !== '/' &&
    normalizedRedirect !== '/login' &&
    (!isAccountVerificationRoute(normalizedRedirect) || needsAccountVerification())
  ) {
    return normalizedRedirect;
  }

  if (!shouldLoadBusinessRoutes()) {
    return '/';
  }

  await ensureDynamicRoutes();
  if (isUnboundRole()) {
    await exitUnboundRole();
    return '/login';
  }
  const sidebarRoutes = usePermissionStore().getSidebarRoutes();
  const roles = useUserStore().roles || [];
  if (roles.includes('BuyerUser') && (roles.includes('MerchantUser') || roles.includes('Macilitator'))) {
    const identityPath = getFirstMenuPath(sidebarRoutes.filter(isMyIdentityMenu));
    if (identityPath) return identityPath;
  }
  return getFirstMenuPath(sidebarRoutes) || '/401';
};
