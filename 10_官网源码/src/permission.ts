import { to as tos } from 'await-to-js';
import router from './router';
import NProgress from 'nprogress';
import 'nprogress/nprogress.css';
import { getToken } from '@/utils/auth';
import { isHttp, isPathMatch } from '@/utils/validate';
import { isRelogin } from '@/utils/request';
import { useUserStore } from '@/store/modules/user';
import { useSettingsStore } from '@/store/modules/settings';
import { usePermissionStore } from '@/store/modules/permission';
import { useSpaceStore } from '@/store/modules/space';
import { ElMessage } from 'element-plus/es';

NProgress.configure({ showSpinner: false });
const whiteList = [
  '/home',
  '/login',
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

router.beforeEach(async (to, from, next) => {
  NProgress.start();
  if (getToken()) {
    to.meta.title && useSettingsStore().setTitle(to.meta.title as string);
    /* has token*/
    if (to.path === '/login') {
      next();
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
      // 二期：管理端（空间管理端 / 生态管理端）未登录直接去登录页，登录后回跳；其余仍回总门户首页（一期行为）
      if (to.path.startsWith('/space-admin') || to.path.startsWith('/eco-admin')) {
        next(`/login?redirect=${redirect}`);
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
