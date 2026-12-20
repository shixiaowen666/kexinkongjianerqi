import { defineStore } from 'pinia';
import router, { constantRoutes, dynamicRoutes } from '@/router';
import store from '@/store';
import { getRouters } from '@/api/menu';
import auth from '@/plugins/auth';
import { RouteRecordRaw } from 'vue-router';
import Layout from '@/layout/index.vue';
import ParentView from '@/components/ParentView/index.vue';
import InnerLink from '@/layout/components/InnerLink/index.vue';
import { ref } from 'vue';
import { createCustomNameComponent } from '@/utils/createCustomNameComponent';
import { resolveMenuIcon } from '@/settings/menuIcon';
import { useUserStore } from '@/store/modules/user';

// 匹配views里面所有的.vue文件（含二期 A 类 sx2a 视图）
const modules = import.meta.glob(['./../../views/**/*.vue', './../../sx2a/views/**/*.vue']);

/** 需要排除的菜单（首页、系统监控） */
// const isExcludedMenu = (route: RouteRecordRaw): boolean => {
//   const path = route.path || '';
//   const title = route.meta?.title as string;
//   const name = route.name?.toString() || '';
//   if (path === '/index' || path === 'index' || name === 'Index' || title === '首页') {
//     return true;
//   }
//   if (path === '/monitor' || path === 'monitor' || title === '系统监控') {
//     return true;
//   }
//   const component = route.component?.toString() || '';
//   if (component.includes('monitor/')) {
//     return true;
//   }
//   return false;
// };

/** 我的身份、经办人管理只保留买方菜单，卖方对应路由不下发到侧栏 */
const isSellerIdentityMenu = (route: RouteRecordRaw): boolean => {
  const path = (route.path || '').replace(/^\//, '').toLowerCase();
  const component = typeof route.component === 'string' ? route.component : '';
  if (path === 'mermyidentity' || path.startsWith('mermyidentity/') || path === 'merhandler' || path.startsWith('merhandler/')) {
    return true;
  }
  return component.startsWith('merchantCenter/myIdentity') || component.startsWith('merchantCenter/handlerManagement');
};

const dropSellerIdentityMenus = (routes: RouteRecordRaw[]): RouteRecordRaw[] => {
  return routes
    .filter((route) => !isSellerIdentityMenu(route))
    .flatMap((route) => {
      if (!route.children?.length) return [route];
      route.children = dropSellerIdentityMenus(route.children);
      if (route.children.length > 0) return [route];
      const component = typeof route.component === 'string' ? route.component : '';
      const isShell = component === '' || component === 'Layout' || component === 'ParentView' || component === 'InnerLink';
      return isShell ? [] : [route];
    });
};

const filterExcludedMenus = (routes: RouteRecordRaw[]): RouteRecordRaw[] => {
  return (
    routes
      // .filter((route) => !isExcludedMenu(route))
      .map((route) => {
        if (route.children?.length) {
          route.children = filterExcludedMenus(route.children);
        }
        return route;
      })
  );
};

/** 应用前端写死的svg菜单图标，见 src/settings/menuIcon.ts */
const applyMenuIcons = (routes: RouteRecordRaw[]): void => {
  routes.forEach((route) => {
    const icon = resolveMenuIcon(route.path);

    if (icon) {
      route.meta = { ...route.meta, icon };
    }
    if (route.children?.length) {
      applyMenuIcons(route.children);
    }
  });
};

// 转组件前按 component（常在 children）打标：user*=买方 mer*=卖方
const tagMenuSide = (routes: RouteRecordRaw[]): void => {
  const pick = (n: RouteRecordRaw): string => {
    const c = n.component as unknown;
    if (typeof c === 'string' && c && !['Layout', 'ParentView', 'InnerLink'].includes(c)) return c;
    for (const child of n.children || []) {
      const found = pick(child);
      if (found) return found;
    }
    return '';
  };
  routes.forEach((route) => {
    const c = pick(route);
    route.meta = {
      ...route.meta,
      menuSide: c.startsWith('user') ? 'buyer' : c.startsWith('mer') ? 'merchant' : 'other'
    };
  });
};

export const usePermissionStore = defineStore('permission', () => {
  const routes = ref<RouteRecordRaw[]>([]);
  const addRoutes = ref<RouteRecordRaw[]>([]);
  const defaultRoutes = ref<RouteRecordRaw[]>([]);
  const topbarRouters = ref<RouteRecordRaw[]>([]);
  const sidebarRouters = ref<RouteRecordRaw[]>([]);
  /** getRouters 是否已经请求过，避免空菜单时守卫反复拉取 */
  const routesLoaded = ref(false);
  /** getRouters 是否返回了菜单；无角色时为空 */
  const hasRemoteMenus = ref(false);

  const getRoutes = (): RouteRecordRaw[] => {
    return routes.value as RouteRecordRaw[];
  };
  const getDefaultRoutes = (): RouteRecordRaw[] => {
    return defaultRoutes.value as RouteRecordRaw[];
  };
  const getSidebarRoutes = (): RouteRecordRaw[] => {
    return sidebarRouters.value as RouteRecordRaw[];
  };
  const getTopbarRoutes = (): RouteRecordRaw[] => {
    return topbarRouters.value as RouteRecordRaw[];
  };
  const getAddRoutes = (): RouteRecordRaw[] => {
    return addRoutes.value as RouteRecordRaw[];
  };
  const isRoutesLoaded = (): boolean => routesLoaded.value;
  const getHasRemoteMenus = (): boolean => hasRemoteMenus.value;
  /** 退出无角色会话后清掉加载标记，下次登录重新请求 getRouters */
  const resetRouteLoadState = (): void => {
    routesLoaded.value = false;
    hasRemoteMenus.value = false;
    addRoutes.value = [];
  };

  const setRoutes = (newRoutes: RouteRecordRaw[]): void => {
    addRoutes.value = newRoutes;
    routes.value = constantRoutes.concat(newRoutes);
  };
  const setDefaultRoutes = (routes: RouteRecordRaw[]): void => {
    defaultRoutes.value = constantRoutes.concat(routes);
  };
  const setTopbarRoutes = (routes: RouteRecordRaw[]): void => {
    topbarRouters.value = routes;
  };
  const setSidebarRouters = (routes: RouteRecordRaw[]): void => {
    sidebarRouters.value = routes;
  };
  const generateRoutes = async (): Promise<RouteRecordRaw[]> => {
    const res = await getRouters();
    const data = Array.isArray(res?.data) ? res.data : [];
    hasRemoteMenus.value = data.length > 0;
    routesLoaded.value = true;
    if (!data.length) {
      setRoutes([]);
      setSidebarRouters(constantRoutes);
      setDefaultRoutes([]);
      setTopbarRoutes([]);
      return [];
    }
    const filteredData = dropSellerIdentityMenus(filterExcludedMenus(JSON.parse(JSON.stringify(data))));
    applyMenuIcons(filteredData);
    // 仅买卖双方角色并存时打标，供侧栏分组。Macilitator 按卖方
    const roles = useUserStore().roles || [];
    if (roles.includes('BuyerUser') && (roles.includes('MerchantUser') || roles.includes('Macilitator'))) {
      tagMenuSide(filteredData);
    }
    const sdata = JSON.parse(JSON.stringify(filteredData));
    const rdata = JSON.parse(JSON.stringify(filteredData));
    const defaultData = JSON.parse(JSON.stringify(filteredData));
    const sidebarRoutes = filterAsyncRouter(sdata);
    const rewriteRoutes = filterAsyncRouter(rdata, undefined, true);
    const defaultRoutes = filterAsyncRouter(defaultData);
    const asyncRoutes = filterDynamicRoutes(dynamicRoutes);
    asyncRoutes.forEach((route) => {
      router.addRoute(route);
    });
    setRoutes(rewriteRoutes);
    setSidebarRouters(constantRoutes.concat(sidebarRoutes));
    setDefaultRoutes(sidebarRoutes);
    setTopbarRoutes(defaultRoutes);
    // 路由name重复检查
    duplicateRouteChecker(asyncRoutes, sidebarRoutes);
    return new Promise<RouteRecordRaw[]>((resolve) => resolve(rewriteRoutes));
  };

  /**
   * 遍历后台传来的路由字符串，转换为组件对象
   * @param asyncRouterMap 后台传来的路由字符串
   * @param lastRouter 上一级路由
   * @param type 是否是重写路由
   */
  const filterAsyncRouter = (asyncRouterMap: RouteRecordRaw[], lastRouter?: RouteRecordRaw, type = false): RouteRecordRaw[] => {
    return asyncRouterMap.filter((route) => {
      // 后台菜单缺少路由地址时跳过：vue-router 注册子路由会读取 path[0]，path 为空会抛错并中断后续所有路由注册
      if (!route.path) {
        console.error(`菜单「${String(route.meta?.title || route.name || '')}」缺少路由地址（path），已跳过注册，请在菜单管理中补充`);
        return false;
      }
      if (type && route.children) {
        route.children = filterChildren(route.children, undefined);
      }
      const componentPath = route.component?.toString();
      if (componentPath === 'dataTrade/cockpit/index') {
        route.meta = { ...route.meta, fullscreen: true };
      }
      // Layout ParentView 组件特殊处理
      if (componentPath === 'Layout') {
        route.component = Layout;
      } else if (componentPath === 'ParentView') {
        route.component = ParentView;
      } else if (componentPath === 'InnerLink') {
        route.component = InnerLink;
      } else {
        route.component = loadView(route.component, route.name as string);
      }
      if (route.children != null && route.children && route.children.length) {
        route.children = filterAsyncRouter(route.children, route, type);
      } else {
        delete route.children;
        delete route.redirect;
      }
      return true;
    });
  };
  const filterChildren = (childrenMap: RouteRecordRaw[], lastRouter?: RouteRecordRaw): RouteRecordRaw[] => {
    let children: RouteRecordRaw[] = [];
    childrenMap.forEach((el) => {
      el.path = lastRouter ? lastRouter.path + '/' + el.path : el.path;
      if (el.children && el.children.length && el.component?.toString() === 'ParentView') {
        children = children.concat(filterChildren(el.children, el));
      } else {
        children.push(el);
      }
    });
    return children;
  };
  return {
    routes,
    topbarRouters,
    sidebarRouters,
    defaultRoutes,

    getRoutes,
    getDefaultRoutes,
    getSidebarRoutes,
    getTopbarRoutes,
    getAddRoutes,
    isRoutesLoaded,
    getHasRemoteMenus,
    resetRouteLoadState,

    setRoutes,
    generateRoutes,
    setSidebarRouters
  };
});

// 动态路由遍历，验证是否具备权限
export const filterDynamicRoutes = (routes: RouteRecordRaw[]) => {
  const res: RouteRecordRaw[] = [];
  routes.forEach((route) => {
    if (route.permissions) {
      if (auth.hasPermiOr(route.permissions)) {
        res.push(route);
      }
    } else if (route.roles) {
      if (auth.hasRoleOr(route.roles)) {
        res.push(route);
      }
    }
  });
  return res;
};

export const loadView = (view: any, name: string) => {
  let res;
  const normalize = (value: string) =>
    String(value || '')
      .replace(/\\/g, '/')
      .replace(/^\.\//, '')
      .replace(/^\/+/, '')
      .replace(/\.vue$/, '');
  const target = normalize(view);
  if (!target) return res;
  for (const path in modules) {
    const rel = normalize(path).replace(/^(?:\.\.\/)+/, '');
    const viewsIndex = rel.indexOf('views/');
    const dir = viewsIndex >= 0 ? rel.substring(viewsIndex + 6) : rel;
    if (target === rel || target === dir || target === `views/${dir}`) {
      res = createCustomNameComponent(modules[path], { name });
      return res;
    }
  }
  return res;
};

// 非setup
export const usePermissionStoreHook = () => {
  return usePermissionStore(store);
};

interface Route {
  name?: string | symbol;
  path: string;
  children?: Route[];
}

/**
 * 检查路由name是否重复
 * @param localRoutes 本地路由
 * @param routes 动态路由
 */
function duplicateRouteChecker(localRoutes: Route[], routes: Route[]) {
  // 展平
  function flatRoutes(routes: Route[]) {
    const res: Route[] = [];
    routes.forEach((route) => {
      if (route.children) {
        res.push(...flatRoutes(route.children));
      } else {
        res.push(route);
      }
    });
    return res;
  }

  const allRoutes = flatRoutes([...localRoutes, ...routes]);

  const nameList: string[] = [];
  allRoutes.forEach((route) => {
    const name = route.name.toString();
    if (name && nameList.includes(name)) {
      const message = `路由名称: [${name}] 重复, 会造成 404`;
      console.error(message);
      ElNotification({
        title: '路由名称重复',
        message,
        type: 'error'
      });
      return;
    }
    nameList.push(route.name.toString());
  });
}
