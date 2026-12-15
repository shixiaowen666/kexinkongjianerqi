import { createWebHistory, createRouter, RouteRecordRaw } from 'vue-router';
import { sx2bRoutes } from '@/sx2b/router';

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
    path: '/redirect',
    component: () => import('@/layout/index.vue'),
    hidden: true,
    children: [
      {
        path: '/redirect/:path(.*)',
        component: () => import('@/views/redirect/index.vue')
      }
    ]
  },
  {
    path: '/social-callback',
    hidden: true,
    component: () => import('@/layout/components/SocialCallback/index.vue')
  },
  {
    path: '/oauthLoading',
    name: 'oauthLoading',
    hidden: true,
    component: () => import('@/views/oauth/loading.vue')
  },
  {
    // 根路径不做 redirect：未登录由 4A 门禁跳统一认证（见 permission.ts），已登录由守卫转 /home
    path: '/',
    component: () => import('@/views/index.vue'),
    hidden: true,
    children: [
      {
        path: 'home',
        name: 'PortalHome',
        component: () => import('@/views/portal/home/index.vue'),
        meta: { title: '首页' }
      },
      {
        path: 'trade-hall',
        name: 'PortalTradeHall',
        component: () => import('@/views/portal/tradingfloor/index.vue'),
        meta: { title: '交易大厅' }
      },
      {
        path: 'trade-hall/detail/:id',
        name: 'PortalTradeDetail',
        component: () => import('@/views/portal/tradingfloor/components/productDetail/index.vue'),
        meta: { title: '产品详情', hideFooter: true }
      },
      {
        path: 'trade-hall/resource-detail/:id',
        name: 'PortalTradeResourceDetail',
        component: () => import('@/views/portal/tradingfloor/components/resourceDetail/index.vue'),
        meta: { title: '资源详情', hideFooter: true }
      },
      {
        path: 'trade-hall/order/:id',
        name: 'PortalTradeOrder',
        component: () => import('@/views/portal/tradingfloor/components/order/index.vue'),
        meta: { title: '立即订购', hideFooter: true }
      },
      {
        path: 'trade-hall/cart',
        name: 'PortalTradeCart',
        component: () => import('@/views/portal/tradingfloor/components/cart/index.vue'),
        meta: { title: '购物车', hideFooter: true }
      },
      {
        path: 'trade-hall/favorite',
        name: 'PortalTradeFavorite',
        component: () => import('@/views/portal/tradingfloor/components/favorite/index.vue'),
        meta: { title: '我的收藏', hideFooter: true, activeMenu: '/trade-hall' }
      },
      {
        path: 'demand-hall',
        name: 'PortalDemandHall',
        component: () => import('@/views/portal/demandHall/index.vue'),
        meta: { title: '需求大厅' }
      },
      {
        path: 'demand-hall/detail/:id',
        name: 'PortalDemandDetail',
        component: () => import('@/views/portal/demandHall/components/detail.vue'),
        meta: { title: '需求详情', hideFooter: true }
      },
      {
        path: 'demand-hall/respond/:id',
        name: 'PortalDemandRespond',
        component: () => import('@/views/portal/demandHall/components/respond.vue'),
        meta: { title: '需求响应', hideFooter: true }
      },
      {
        path: 'demand-hall/claim',
        name: 'PortalDemandClaim',
        component: () => import('@/views/portal/demandHall/components/publish.vue'),
        meta: { title: '认领需求', hideFooter: true }
      },
      {
        path: 'merchant-hall',
        name: 'PortalMerchantHall',
        component: () => import('@/views/portal/merchantHall/index.vue'),
        meta: { title: '数商大厅' }
      },
      {
        path: 'merchant-hall/detail/:id',
        name: 'PortalMerchantDetail',
        component: () => import('@/views/portal/merchantHall/components/detail/index.vue'),
        meta: { title: '数商详情', hideFooter: true }
      },
      {
        path: 'specialArea',
        name: 'SpecialArea',
        redirect: '/specialArea/index',
        meta: { title: '特色专区' }
      },
      {
        path: 'specialArea/index',
        name: 'SpecialAreaIndex',
        component: () => import('@/views/portal/specialArea/index.vue'),
        meta: { title: '特色专区' }
      },
      {
        path: 'specialArea/detail',
        name: 'SpecialAreaDetail',
        component: () => import('@/views/portal/specialArea/Detail.vue'),
        meta: { title: '专区详情' }
      },
      {
        path: 'special-zone',
        redirect: '/specialArea/index'
      },
      {
        path: 'news',
        name: 'PortalNews',
        component: () => import('@/views/portal/news/index.vue'),
        meta: { title: '新闻中心' }
      },
      {
        path: 'news/detail/:id',
        name: 'PortalNewsDetail',
        component: () => import('@/views/portal/news/detail.vue'),
        meta: { title: '新闻详情', hideFooter: true, activeMenu: '/news' }
      },
      {
        path: 'experience',
        name: 'PortalExperience',
        component: () => import('@/views/portal/experience/index.vue'),
        meta: { title: '体验中心' }
      },
      {
        path: 'experience/data-interface/:id',
        name: 'PortalExperienceDataInterface',
        component: () => import('@/views/portal/experience/components/dataInterface/index.vue'),
        meta: { title: '数据接口体验', hideFooter: true, activeMenu: '/experience' }
      },
      {
        path: 'experience/data-set/:id',
        name: 'PortalExperienceDataSet',
        component: () => import('@/views/portal/experience/components/dataSet/index.vue'),
        meta: { title: '数据集体验', hideFooter: true, activeMenu: '/experience' }
      },
      {
        path: 'experience/data-report/:id',
        name: 'PortalExperienceDataReport',
        component: () => import('@/views/portal/experience/components/dataReport/index.vue'),
        meta: { title: '数据报告体验', hideFooter: true, activeMenu: '/experience' }
      },
      {
        path: 'publicity',
        name: 'PortalPublicity',
        component: () => import('@/views/portal/publicity/index.vue'),
        meta: { title: '公示入口' }
      },
      {
        path: 'high-quality-dataset',
        name: 'PortalHighQualityDataset',
        component: () => import('@/views/portal/highQualityDataset/index.vue'),
        meta: { title: '高质量数据集' }
      },
      {
        path: 'publicity/objection',
        name: 'PortalPublicityObjection',
        component: () => import('@/views/portal/publicity/components/Objection.vue'),
        meta: { title: '提异议' }
      },
      {
        path: 'publicity/detail/:id',
        name: 'PortalPublicityDetail',
        component: () => import('@/views/portal/publicity/components/Detail.vue'),
        meta: { title: '公示详情', hideFooter: true }
      },
      {
        path: 'publicity/registrationQuery',
        name: 'PortalPublicityRegistrationQuery',
        component: () => import('@/views/portal/publicity/components/RegistrationQuery.vue'),
        meta: { title: '登记查询' }
      },
      {
        path: 'publicity/certificateVerify',
        name: 'PortalPublicityCertificateVerify',
        component: () => import('@/views/portal/publicity/components/CertificateVerify.vue'),
        meta: { title: '证书核验' }
      }
    ]
  },
  {
    path: '/login',
    component: () => import('@/views/login.vue'),
    hidden: true
  },
  {
    path: '/register',
    component: () => import('@/views/register.vue'),
    hidden: true
  },
  // 二期 B 类：7 个行业子空间门户（独立目录 @sx2b，路由表见 src/sx2b/router/index.ts）
  ...sx2bRoutes,
  {
    path: '/:pathMatch(.*)*',
    component: () => import('@/views/error/404.vue'),
    hidden: true
  },
  {
    path: '/401',
    component: () => import('@/views/error/401.vue'),
    hidden: true
  }
  // {
  //   path: '',
  //   component: Layout,
  //   redirect: '/index',
  //   children: [
  //     {
  //       path: '/index',
  //       component: () => import('@/views/index.vue'),
  //       name: 'Index',
  //       meta: { title: '首页', icon: 'dashboard', affix: true }
  //     }
  //   ]
  // },
  // {
  //   path: '/user',
  //   component: Layout,
  //   hidden: true,
  //   redirect: 'noredirect',
  //   children: [
  //     {
  //       path: 'profile',
  //       component: () => import('@/views/system/user/profile/index.vue'),
  //       name: 'Profile',
  //       meta: { title: '个人中心', icon: 'user' }
  //     }
  //   ]
  // }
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
