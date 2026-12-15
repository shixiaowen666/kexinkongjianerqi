/**
 * 标题：      index.ts
 * 功能：      基础支撑平台路由表
 * 说明：      constantRoutes 为公共路由（含免登录白名单页）；dynamicRoutes 由后端菜单动态生成
 * 当前版本：  1.1
 * 创建信息：  存量文件补充 Info
 * 修改记录：
 * 修改人：        沈鑫
 *   -  2026-11-06：新增免登录证书核验单页：资源证书 /certificateResources、产品证书 /certificateProduct，均无 Layout
 */
import { createWebHistory, createRouter, RouteRecordRaw } from 'vue-router';
/* Layout */
import Layout from '@/layout/index.vue';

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
    path: '/thirdAuthLoading',
    name: 'thirdAuthLoading',
    hidden: true,
    component: () => import('@/views/thirdTest/loading.vue'),
    meta: { title: '认证处理中' }
  },
  {
    path: '/oauthLoading',
    name: 'oauthLoading',
    hidden: true,
    component: () => import('@/views/oauth/loading.vue'),
    meta: { title: '认证处理中' }
  },
  {
    path: '/login',
    component: () => import('@/views/login.vue'),
    hidden: true
  },
  {
    // 资源证书核验页：无 Layout 独立单页，免登录（permission.ts whiteList 白名单），供证书二维码扫码直达
    path: '/certificateResources',
    component: () => import('@/views/certificateVerify/resources.vue'),
    hidden: true,
    meta: { title: '资源证书核验' }
  },
  {
    // 产品证书核验页：无 Layout 独立单页，免登录白名单，供产品证书二维码扫码直达
    path: '/certificateProduct',
    component: () => import('@/views/certificateVerify/product.vue'),
    hidden: true,
    meta: { title: '产品证书核验' }
  },
  {
    path: '/register',
    component: () => import('@/views/register.vue'),
    hidden: true
  },
  {
    path: '/401',
    component: () => import('@/views/error/401.vue'),
    hidden: true
  },
  // {
  //   path: '',
  //   component: Layout,
  //   redirect: '/index',
  //   children: [
  //     {
  //       path: '/index',
  //       component: () => import('@/views/home/index.vue'),
  //       name: '首页',
  //       meta: { title: '首页11', icon: 'dashboard', affix: true }
  //     }
  //   ]
  // },
  {
    path: '',
    component: Layout,
    hidden: true,
    redirect: '/identity/userInfo',
    meta: {
      title: '用户信息管理',
      icon: 'tree-table',
      parentTitle: '身份管理'
    },
    children: [
      {
        path: '/userInfoDetail',
        component: () => import('@/views/identity/UserInfoDetail/index.vue'),
        name: 'userInfoDetail',
        meta: { title: '详情', icon: '', activeMenu: '/identity/userInfo' }
      }
    ]
  },
  {
    path: '',
    component: Layout,
    hidden: true,
    redirect: '/evidence/logmanagement',
    meta: {
      title: '日志存证管理',
      icon: 'tree-table',
      parentTitle: '存证服务管理'
    },
    children: [
      {
        path: '/evidenceLogManagementDetail',
        component: () => import('@/views/evidence/logmanagement/detail/index.vue'),
        name: 'evidenceLogManagementDetail',
        meta: { title: '详情', icon: '', activeMenu: '/evidence/logmanagement' }
      }
    ]
  },
  {
    path: '',
    component: Layout,
    hidden: true,
    redirect: '/evidence/lifecycle',
    meta: {
      title: '存证全生命周期管理',
      icon: 'tree-table',
      parentTitle: '存证服务管理'
    },
    children: [
      {
        path: '/evidenceLifecycleDetail',
        component: () => import('@/views/evidence/lifecycle/detail/index.vue'),
        name: 'evidenceLifecycleDetail',
        meta: { title: '详情', icon: '', activeMenu: '/evidence/lifecycle' }
      }
    ]
  },
  {
    path: '',
    component: Layout,
    hidden: true,
    redirect: '/evidence/search',
    meta: {
      title: '存证检索与分析',
      icon: 'tree-table',
      parentTitle: '存证服务管理'
    },
    children: [
      {
        path: '/evidenceSearchDetail',
        component: () => import('@/views/evidence/search/detail/index.vue'),
        name: 'evidenceSearchDetail',
        meta: { title: '详情', icon: '', activeMenu: '/evidence/search' }
      }
    ]
  },
  {
    path: '',
    component: Layout,
    hidden: true,
    redirect: '/evidence/synchronous',
    meta: {
      title: '存证同步与协同',
      icon: 'tree-table',
      parentTitle: '存证服务管理'
    },
    children: [
      {
        path: '/evidenceSynchronousDetail',
        component: () => import('@/views/evidence/synchronous/detail/index.vue'),
        name: 'evidenceSynchronousDetail',
        meta: { title: '详情', icon: '', activeMenu: '/evidence/synchronous' }
      }
    ]
  },
  {
    path: '',
    component: Layout,
    hidden: true,
    redirect: '/identity/userAuth',
    meta: {
      title: '用户认证管理',
      icon: 'tree-table',
      parentTitle: '身份管理'
    },
    children: [
      {
        path: '/userAuthDetail',
        component: () => import('@/views/identity/UserAuthDetail/index.vue'),
        name: 'userAuthDetail',
        meta: { title: '详情', approvalTitle: '审核', icon: '', activeMenu: '/identity/userAuth' }
      }
    ]
  },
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
  // 角色管理 → 分配用户：hidden 子路由，activeMenu 高亮「角色管理」，面包屑「系统管理 / 角色管理 / 分配用户」
  {
    path: '/system/role-auth',
    component: Layout,
    hidden: true,
    redirect: '/system/role',
    meta: { title: '角色管理', parentTitle: '系统管理' },
    children: [
      {
        path: 'user/:roleId',
        component: () => import('@/views/system/role/authUser.vue'),
        name: 'AuthUser',
        meta: { title: '分配用户', activeMenu: '/system/role', noCache: true }
      }
    ]
  },
  // 用户管理 → 分配角色：hidden 子路由，activeMenu 高亮「用户管理」，面包屑「系统管理 / 用户管理 / 分配角色」
  {
    path: '/system/user-auth',
    component: Layout,
    hidden: true,
    redirect: '/system/user',
    meta: { title: '用户管理', parentTitle: '系统管理' },
    children: [
      {
        path: 'role/:userId',
        component: () => import('@/views/system/user/authRole.vue'),
        name: 'AuthRole',
        meta: { title: '分配角色', activeMenu: '/system/user', noCache: true }
      }
    ]
  },
  {
    path: '/connectorInfoDetail',
    component: Layout,
    hidden: true,
    redirect: '/connector/connectorInfo',
    meta: {
      title: '连接器信息管理',
      icon: 'tree-table',
      parentTitle: '连接器管理'
    },
    children: [
      {
        // 追加 :id 动态参数
        path: 'connectorInfoDetail/:id',
        component: () => import('@/views/connector/info/components/connectorInfoDetail.vue'),
        name: 'connectorInfoDetail',
        meta: { title: '连接器详细信息', icon: 'user', activeMenu: '/connector/connectorInfo' }
      }
    ]
  },
  {
    path: '/connectorAuthDetail',
    component: Layout,
    hidden: true,
    redirect: '/connector/connectorAuth',
    meta: {
      title: '连接器认证管理',
      icon: 'tree-table',
      parentTitle: '连接器管理'
    },
    children: [
      {
        // 追加 :id 动态参数
        path: 'connectorAuthDetail/:id',
        component: () => import('@/views/connector/auth/components/connectorAuthDetail.vue'),
        name: 'connectorAuthDetail',
        meta: { title: '认证申请资料详情', icon: 'user', activeMenu: '/connector/connectorAuth' }
      }
    ]
  },
  {
    path: '/connectorInfoForm',
    component: Layout,
    hidden: true,
    redirect: '/connector/connectorInfo',
    meta: {
      title: '连接器信息管理',
      parentTitle: '连接器管理'
    },
    children: [
      {
        path: 'connectorInfoForm',
        component: () => import('@/views/connector/info/components/connectorInfoForm.vue'),
        name: 'connectorInfoForm',
        meta: { title: '新增连接器', icon: 'user', activeMenu: '/connector/connectorInfo' }
      }
    ]
  },
  {
    path: '/businessNodeForm',
    component: Layout,
    hidden: true,
    redirect: '/businessNode/businessNodeInfo',
    meta: {
      title: '业务节点信息管理',
      icon: 'tree-table',
      parentTitle: '业务节点管理'
    },
    children: [
      {
        path: 'businessNodeForm/:id',
        component: () => import('@/views/businessNode/info/components/businessNodeForm.vue'),
        name: 'businessNodeForm',
        meta: { title: '新建业务节点', icon: 'user', activeMenu: '/businessNode/businessNodeInfo' }
      }
    ]
  },
  {
    path: '/businessNodeDetail',
    component: Layout,
    hidden: true,
    redirect: '/businessNode/businessNodeInfo',
    meta: {
      title: '业务节点信息管理',
      icon: 'tree-table',
      parentTitle: '业务节点管理'
    },
    children: [
      {
        path: 'businessNodeDetail/:id',
        component: () => import('@/views/businessNode/info/components/businessNodeDetail.vue'),
        name: 'businessNodeDetail',
        meta: { title: '业务节点详情', icon: 'user', activeMenu: '/businessNode/businessNodeInfo' }
      }
    ]
  },
  {
    path: '/businessNodeAuthDetail',
    component: Layout,
    hidden: true,
    redirect: '/businessNode/businessNodeAuth',
    // 父路由meta
    meta: {
      title: '业务节点认证管理',
      icon: 'tree-table',
      parentTitle: '业务节点管理'
    },
    children: [
      {
        path: 'businessNodeAuthDetail/:id',
        component: () => import('@/views/businessNode/auth/components/businessNodeAuthDetail.vue'),
        name: 'businessNodeAuthDetail',
        meta: { title: '业务节点认证详情', icon: 'user', activeMenu: '/businessNode/businessNodeAuth' }
      }
    ]
  },
  {
    path: '/ProductDetail',
    component: Layout,
    hidden: true,
    redirect: '/directory/product',
    meta: {
      title: '数据产品目录',
      icon: 'tree-table',
      parentTitle: '目录管理'
    },
    children: [
      {
        path: 'ProductDetail/:id',
        component: () => import('@/views/directory/product/components/ProductDetail.vue'),
        name: 'ProductDetail',
        meta: { title: '数据产品目录详情', icon: 'user', activeMenu: '/directory/product' }
      }
    ]
  },
  {
    path: '/ListingCatalogDetail',
    component: Layout,
    hidden: true,
    redirect: '/directory/listingCatalog',
    meta: {
      title: '产品上架目录',
      icon: 'tree-table',
      parentTitle: '目录管理'
    },
    children: [
      {
        path: 'ListingDetail/:id',
        component: () => import('@/views/directory/listingCatalog/ListingDetail.vue'),
        name: 'ListingCatalogDetail',
        meta: { title: '数据产品详情', icon: 'user', activeMenu: '/directory/listingCatalog' }
      }
    ]
  },
  {
    path: '',
    component: Layout,
    hidden: true,
    redirect: '/dataResource/approval',
    meta: {
      title: '数据资源审核',
      icon: 'tree-table',
      parentTitle: '数据资源管理'
    },
    children: [
      {
        path: '/certificateDetail/:id',
        component: () => import('@/views/dataResource/approval/components/certificateDetail.vue'),
        name: 'CertificateDetail',
        meta: { title: '详情', icon: 'user', activeMenu: '/dataResource/approval' }
      },
      {
        path: '/approvalDetail/:id',
        component: () => import('@/views/dataResource/approval/components/approvalDetail.vue'),
        name: 'ApprovalDetail',
        meta: { title: '审批', icon: 'user', activeMenu: '/dataResource/approval' }
      }
    ]
  },
  {
    path: '',
    component: Layout,
    hidden: true,
    redirect: '/dataResource/certificate',
    meta: {
      title: '资源证书管理',
      icon: 'tree-table',
      parentTitle: '数据资源管理'
    },
    children: [
      {
        path: '/certificateManageDetail/:id',
        component: () => import('@/views/dataResource/certificate/components/certificateDetail.vue'),
        name: 'CertificateManageDetail',
        meta: { title: '详情', icon: 'user', activeMenu: '/dataResource/certificate' }
      }
    ]
  },
  {
    path: '',
    component: Layout,
    hidden: true,
    redirect: '/dataResource/productApproval',
    meta: {
      title: '数据产品审核',
      icon: 'tree-table',
      parentTitle: '数据资源管理'
    },
    children: [
      {
        path: '/productApproval/:id',
        component: () => import('@/views/dataResource/productApproval/components/approvalDetail.vue'),
        name: 'ProductApproval',
        meta: { title: '审核', icon: 'user', activeMenu: '/dataResource/productApproval' }
      },
      {
        path: '/dataProductDetail/:id',
        component: () => import('@/views/dataResource/productApproval/components/certificateDetail.vue'),
        name: 'DataProductDetail',
        meta: { title: '详情', icon: 'user', activeMenu: '/dataResource/productApproval' }
      }
    ]
  },
  {
    path: '',
    component: Layout,
    hidden: true,
    redirect: '/dataResource/productCertificate',
    meta: {
      title: '产品证书管理',
      icon: 'tree-table',
      parentTitle: '数据资源管理'
    },
    children: [
      {
        path: '/productCertificateDetail/:id',
        component: () => import('@/views/dataResource/productCertificate/productCertificateDetail.vue'),
        name: 'ProductCertificateDetail',
        meta: { title: '详情', icon: 'user', activeMenu: '/dataResource/productCertificate' }
      }
    ]
  },

  {
    path: '/ResourceDetail',
    component: Layout,
    hidden: true,
    redirect: '/directory/resource',
    meta: {
      title: '数据资源目录',
      icon: 'tree-table',
      parentTitle: '目录管理'
    },
    children: [
      {
        path: 'ResourceDetail/:id',
        component: () => import('@/views/directory/DataResource/ResourceDetail.vue'),
        name: 'ResourceDetail',
        meta: { title: '数据资源目录详情', icon: 'user', activeMenu: '/directory/resource' }
      }
    ]
  },
  {
    path: '/directory',
    component: Layout,
    hidden: true,
    redirect: '/directory/global',
    meta: { title: '全域目录', icon: 'user', parentTitle: '目录管理' },
    children: [
      {
        path: 'dataresources/:id',
        component: () => import('@/views/directory/global/components/DataResources.vue'),
        name: 'dataresources',
        meta: { title: '全域数据资源详情', icon: 'user', activeMenu: '/directory/global' }
      },
      {
        path: 'dataproduct/:id',
        component: () => import('@/views/directory/global/components/DataProduct.vue'),
        name: 'dataproduct',
        meta: { title: '全域数据产品详情', icon: 'user', activeMenu: '/directory/global' }
      }
    ]
  },
  {
    path: '/discpute',
    component: Layout,
    hidden: true,
    redirect: '/dataResource/dispute',
    meta: { title: '资源公示管理', icon: 'user', parentTitle: '数据资源管理' },
    children: [
      {
        path: 'maindetail/:id',
        component: () => import('@/views/dataResource/dispute/components/mainDetail.vue'),
        name: 'maindetail',
        meta: { title: '详情', icon: 'user', activeMenu: '/dataResource/dispute' }
      },
      {
        path: 'subtabledetail/:id',
        component: () => import('@/views/dataResource/dispute/components/subtableDetail.vue'),
        name: 'subtabledetail',
        meta: { title: '资源公示管理子表详情', icon: 'user', activeMenu: '/dataResource/dispute' }
      },
      {
        path: 'subtableprocess',
        component: () => import('@/views/dataResource/dispute/components/subtableProcess.vue'),
        name: 'subtableprocess',
        meta: { title: '资源公示管理子表处理', icon: 'user', activeMenu: '/dataResource/dispute' }
      }
    ]
  },
  {
    path: '/productDispute',
    component: Layout,
    hidden: true,
    redirect: '/dataResource/productDispute',
    meta: { title: '产品公示管理', icon: 'user', parentTitle: '数据资源管理' },
    children: [
      {
        path: 'maindetail/:id',
        component: () => import('@/views/dataResource/productDispute/components/MainDetail.vue'),
        name: 'productMaindetail',
        meta: { title: '详情', icon: 'user', activeMenu: '/dataResource/productDispute' }
      },
      {
        path: 'subtabledetail/:id',
        component: () => import('@/views/dataResource/productDispute/components/SubtableDetail.vue'),
        name: 'productSubtabledetail',
        meta: { title: '产品公示', icon: 'user', activeMenu: '/dataResource/productDispute' }
      },
      {
        path: 'subtableprocess',
        component: () => import('@/views/dataResource/productDispute/components/SubtableProcess.vue'),
        name: 'productSubtableprocess',
        meta: { title: '产品公示管理子表处理', icon: 'user', activeMenu: '/dataResource/productDispute' }
      }
    ]
  },
  {
    path: '',
    component: Layout,
    hidden: true,
    redirect: '/dataResource/listingApproval',
    meta: {
      title: '数据产品上架审核',
      icon: 'tree-table',
      parentTitle: '数据资源管理'
    },
    children: [
      {
        path: '/listingApprovalDetail',
        component: () => import('@/views/dataResource/listingApproval/detail/index.vue'),
        name: 'listingApprovalDetail',
        meta: { title: '详情', approvalTitle: '审核', icon: '', activeMenu: '/dataResource/listingApproval' }
      }
    ]
  },
  {
    path: '',
    component: Layout,
    hidden: true,
    redirect: '/dataAnalysis/participant',
    meta: {
      title: '参与主体分析',
      icon: 'tree-table',
      parentTitle: '数据分析管理'
    },
    children: [
      {
        path: '/participantAuthDetail',
        component: () => import('@/views/dataAnalysis/participant/detail/index.vue'),
        name: 'ParticipantAuthDetail',
        meta: { title: '详情', icon: '', activeMenu: '/dataAnalysis/participant' }
      }
    ]
  },
  {
    path: '',
    component: Layout,
    hidden: true,
    redirect: '/dataAnalysis/dataResourceRegister',
    meta: {
      title: '数据资源登记分析',
      icon: 'tree-table',
      parentTitle: '数据分析管理'
    },
    children: [
      {
        path: '/resourceRegisterDetail',
        component: () => import('@/views/dataAnalysis/dataResourceRegister/detail/index.vue'),
        name: 'ResourceRegisterDetail',
        meta: { title: '详情', icon: '', activeMenu: '/dataAnalysis/dataResourceRegister' }
      }
    ]
  },
  {
    path: '',
    component: Layout,
    hidden: true,
    redirect: '/dataAnalysis/connectorAccess',
    meta: {
      title: '连接器接入分析',
      icon: 'tree-table',
      parentTitle: '数据分析管理'
    },
    children: [
      {
        path: '/connectorAccessDetail',
        component: () => import('@/views/dataAnalysis/connectorAccess/detail/index.vue'),
        name: 'ConnectorAccessDetail',
        meta: { title: '详情', icon: '', activeMenu: '/dataAnalysis/connectorAccess' }
      }
    ]
  },
  {
    path: '',
    component: Layout,
    hidden: true,
    redirect: '/dataAnalysis/dataProductRegister',
    meta: {
      title: '数据产品登记分析',
      icon: 'tree-table',
      parentTitle: '数据分析管理'
    },
    children: [
      {
        path: '/productRegisterDetail',
        component: () => import('@/views/dataAnalysis/dataProductRegister/detail/index.vue'),
        name: 'ProductRegisterDetail',
        meta: { title: '详情', icon: '', activeMenu: '/dataAnalysis/dataProductRegister' }
      }
    ]
  },
  {
    path: '/message',
    component: Layout,
    hidden: true,
    children: [
      {
        path: 'center',
        component: () => import('@/views/message/center/index.vue'),
        name: 'MessageCenter',
        meta: { title: '消息中心', icon: 'message' }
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
