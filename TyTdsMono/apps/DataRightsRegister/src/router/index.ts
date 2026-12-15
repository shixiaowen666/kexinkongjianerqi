import { createWebHistory, createRouter, RouteRecordRaw } from 'vue-router';
/* Layout */
import Layout from '@/layout/index.vue';
import PortalLayout from '@/layout/PortalLayout.vue';

/**
 * Note: 路由配置项
 *
 * hidden: true                     // 当设置 true 的时候该路由不会再侧边栏出现 如401，login等页面，或者如一些编辑页面/edit/1
 * alwaysShow: true                 // 当你一个路由下面的 children 声明的路由大于1个时，自动会变成嵌套的模式--如组件页面
 *                                  // 只有一个时，会将那个子路由当做根路由显示在侧边栏--如引导页面
 *                                  // 若你想不管路由下面的 children 声明的个数都显示你的根路由
 *                                  // 你可以设置 alwaysShow: true，这样它就会忽略之前定义的规则，一直显示根路由
 * redirect: noRedirect             // 当设置 noRedirect 的时候该路由在面包屑导航中不可被点击
 * name:'router-name'               // 设定路由的名字，一定要填写不然使用<keep-alive>时会出现各种问题
 * query: '{"id": 1, "name": "ry"}' // 访问路由的默认传递参数
 * roles: ['admin', 'common']       // 访问路由的角色权限
 * permissions: ['a:a:a', 'b:b:b']  // 访问路由的菜单权限
 * meta : {
    noCache: true                   // 如果设置为true，则不会被 <keep-alive> 缓存(默认 false)
    title: 'title'                  // 设置该路由在侧边栏和面包屑中展示的名字
    icon: 'svg-name'                // 设置该路由的图标，对应路径src/assets/icons/svg
    breadcrumb: false               // 如果设置为false，则不会在breadcrumb面包屑中显示
    activeMenu: '/system/user'      // 当路由设置了该属性，则会高亮相对应的侧边栏。
  }
 */

// 公共路由
export const constantRoutes: RouteRecordRaw[] = [
  {
    path: '/social-callback',
    hidden: true,
    component: () => import('@/layout/components/SocialCallback/index.vue')
  },
  {
    path: '/login',
    component: () => import('@/views/login.vue'),
    hidden: true
  },
  {
    path: '/oauthLoading',
    name: 'oauthLoading',
    hidden: true,
    component: () => import('@/views/oauth/loading.vue'),
    meta: { title: '认证处理中' }
  },
  {
    path: '/register',
    component: () => import('@/views/register.vue'),
    hidden: true
  },
  {
    // 数据产权证书扫码核验页：证书二维码扫码直达，无 Layout 独立单页；
    // 免登录（见 permission.ts whiteList），通过 query 传参 certificateNo
    path: '/propertyCertificateVerify',
    component: () => import('@/views/propertyCertificateVerify/index.vue'),
    name: 'PropertyCertificateVerify',
    hidden: true,
    meta: { title: '数据产权证书核验', noCache: true }
  },
  {
    path: '/portal',
    component: PortalLayout,
    hidden: true,
    redirect: '/portal/home',
    children: [
      {
        path: 'home',
        component: () => import('@/views/portal/home.vue'),
        name: 'PortalHome',
        meta: { title: '数据产权登记门户' }
      },
      {
        path: 'publicHall',
        component: () => import('@/views/portal/publicHall/index.vue'),
        name: 'PortalPublicHall',
        meta: { title: '公示大厅' }
      },
      {
        path: 'registrationQuery',
        component: () => import('@/views/portal/registrationQuery/index.vue'),
        name: 'PortalRegistrationQuery',
        meta: { title: '登记查询' }
      },
      {
        path: 'certificateVerify',
        component: () => import('@/views/portal/certificateVerify/index.vue'),
        name: 'PortalCertificateVerify',
        meta: { title: '证书检验' }
      },
      {
        path: 'myDispute',
        component: () => import('@/views/portal/myDispute/index.vue'),
        name: 'PortalMyDispute',
        meta: { title: '我的异议' }
      },
      {
        path: 'myDispute/create',
        component: () => import('@/views/portal/myDispute/create.vue'),
        name: 'PortalMyDisputeCreate',
        meta: { title: '提异议' }
      },
      {
        path: 'myDispute/detail/:id',
        component: () => import('@/views/portal/myDispute/detail.vue'),
        name: 'PortalMyDisputeDetail',
        meta: { title: '异议详情' }
      },
      {
        path: 'helpCenter',
        component: () => import('@/views/portal/helpCenter/index.vue'),
        name: 'PortalHelpCenter',
        meta: { title: '帮助中心' }
      }
    ]
  },
  {
    path: '/401',
    component: () => import('@/views/error/401.vue'),
    hidden: true
  },
  // {
  //   path: '',
  //   component: Layout,
  //   redirect: '/demoIndex',
  //   children: [
  //     {
  //       path: '/demoIndex',
  //       component: () => import('@/views/demoIndex/index.vue'),
  //       name: 'demoIndex',
  //       meta: { title: '测试demo', icon: 'dashboard', affix: true }
  //     }
  //   ]
  // },
  {
    path: '/user',
    component: Layout,
    hidden: true,
    redirect: 'noredirect',
    children: [
      {
        path: 'profile',
        component: () => import('@/views/system/user/profile/index.vue'),
        name: 'Profile',
        meta: { title: '个人中心', icon: 'user' }
      }
    ]
  },
  {
    path: '/dataPropertyApprovalDetail',
    component: Layout,
    hidden: true,
    redirect: '/dataPropertyApproval',
    meta: { title: '数据产权审批' },
    children: [
      {
        path: 'dataPropertyApprovalDetail/:id',
        component: () => import('@/views/dataProperty/approval/approvalDetail.vue'),
        name: 'dataPropertyApprovalDetail',
        meta: { title: '数据产权审批详情', icon: 'user', activeMenu: '/dataPropertyApproval' }
      }
    ]
  },
  {
    path: '/dataPropertyPublicDetail',
    component: Layout,
    hidden: true,
    redirect: '/publicManage',
    meta: { title: '公示管理' },
    children: [
      {
        path: 'dataPropertyPublicDetail/:id',
        component: () => import('@/views/dataProperty/publicManage/publicDetail.vue'),
        name: 'dataPropertyPublicDetail',
        meta: { title: '公示管理详情', icon: 'user', activeMenu: '/publicManage' }
      }
    ]
  },
  {
    path: '/dataPropertyObjectionDetail',
    component: Layout,
    hidden: true,
    redirect: '/publicManage',
    meta: { title: '公示管理' },
    children: [
      {
        path: 'dataPropertyObjectionDetail/:id',
        component: () => import('@/views/dataProperty/publicManage/objectionDetail.vue'),
        name: 'dataPropertyObjectionDetail',
        meta: { title: '异议详情', icon: 'user', activeMenu: '/publicManage' }
      }
    ]
  },
  {
    path: '/dataPropertyRegistrationDetail',
    component: Layout,
    hidden: true,
    redirect: '/dataProperty-registration',
    meta: { title: '数据产权登记' },
    children: [
      {
        path: 'dataPropertyRegistrationDetail/:id',
        component: () => import('@/views/dataProperty/registration/registrationDetail.vue'),
        name: 'dataPropertyRegistrationDetail',
        meta: { title: '数据产权登记详情', icon: 'user', activeMenu: '/dataProperty-registration' }
      }
    ]
  },
  {
    path: '/dataPropertyMyDisputeDetail',
    component: Layout,
    hidden: true,
    redirect: '/dataProperty-myDispute',
    meta: { title: '我的异议' },
    children: [
      {
        path: 'dataPropertyMyDisputeDetail/:id',
        component: () => import('@/views/dataProperty/myDispute/myDisputeDetail.vue'),
        name: 'dataPropertyMyDisputeDetail',
        meta: { title: '异议详情', icon: 'user', activeMenu: '/dataProperty-myDispute' }
      }
    ]
  },
  {
    path: '/dataPropertyCertificateDetail',
    component: Layout,
    hidden: true,
    redirect: '/dataProperty-certificateManage',
    meta: { title: '证书管理' },
    children: [
      {
        path: 'dataPropertyCertificateDetail/:id',
        component: () => import('@/views/dataProperty/certificateManage/certificateDetail.vue'),
        name: 'dataPropertyCertificateDetail',
        meta: { title: '证书详情', icon: 'user', activeMenu: '/dataProperty-certificateManage' }
      }
    ]
  },
  // 管理员证书管理（临时路由，用于前端模拟展示，后续由后端菜单接管后删除）
  // {
  //   path: '/admin-certificateManage',
  //   component: Layout,
  //   hidden: false,
  //   redirect: 'noredirect',
  //   meta: { title: '证书管理（管理员）', icon: 'dataProperty-certificateManage' },
  //   children: [
  //     {
  //       path: '',
  //       component: () => import('@/views/dataProperty/certificateManage/admin/index.vue'),
  //       name: 'AdminCertificateManage',
  //       meta: { title: '证书管理（管理员）' }
  //     }
  //   ]
  // },
  {
    path: '/adminCertificateDetail',
    component: Layout,
    hidden: true,
    redirect: '/adminCertificateManage',
    meta: { title: '管理员证书管理' },
    children: [
      {
        path: 'adminCertificateDetail/:id',
        component: () => import('@/views/dataProperty/certificateManage/admin/certificateDetail.vue'),
        name: 'adminCertificateDetail',
        meta: { title: '证书详情', icon: 'user', activeMenu: '/adminCertificateManage' }
      }
    ]
  },
  {
    path: '/:pathMatch(.*)*',
    component: () => import('@/views/error/404.vue'),
    hidden: true
  }
];

// 动态路由，基于用户权限动态去加载
export const dynamicRoutes: RouteRecordRaw[] = [];

/**
 * 创建路由
 */
const router = createRouter({
  history: createWebHistory(import.meta.env.VITE_APP_CONTEXT_PATH),
  routes: constantRoutes,
  // 刷新时，滚动条位置还原
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition;
    }
    return { top: 0 };
  }
});

export default router;
