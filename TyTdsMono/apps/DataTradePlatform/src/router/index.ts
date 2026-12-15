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
  // 二期 A 类「行业空间 / 生态管理」菜单改由二期后端菜单表下发，经“需求管理”挂载；
  // 这里仅保留静态隐藏路由（详情/跳转兼容）
  {
    path: '/sx2/industry-space/demand/pool',
    hidden: true,
    redirect: '/sx2/eco-management/demand/market'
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
    component: () => import('@/views/oauth/loading.vue'),
    meta: { title: '认证处理中' }
  },
  {
    path: '/thirdAuthLoading',
    name: 'thirdAuthLoading',
    hidden: true,
    component: () => import('@/views/thirdTest/loading.vue'),
    meta: { title: '认证处理中' }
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
  {
    path: '/system/role-auth',
    component: Layout,
    hidden: true,
    redirect: '/system/role',
    permissions: ['system:role:edit'],
    meta: { title: '角色管理', parentTitle: '系统管理' },
    children: [
      {
        path: 'user/:roleId(\\d+)',
        component: () => import('@/views/system/role/authUser.vue'),
        name: 'AuthUser',
        meta: { title: '分配用户', activeMenu: '/system/role' }
      }
    ]
  },
  {
    path: '/system/user-auth',
    component: Layout,
    hidden: true,
    redirect: '/system/user',
    permissions: ['system:user:edit'],
    meta: { title: '用户管理', parentTitle: '系统管理' },
    children: [
      {
        path: 'role/:userId(\\d+)',
        component: () => import('@/views/system/user/authRole.vue'),
        name: 'AuthRole',
        meta: { title: '分配角色', activeMenu: '/system/user' }
      }
    ]
  },
  {
    path: '/system/oss-config',
    component: Layout,
    hidden: true,
    permissions: ['system:ossConfig:list'],
    children: [
      {
        path: 'index',
        component: () => import('@/views/system/oss/config.vue'),
        name: 'OssConfig',
        meta: { title: '配置管理', activeMenu: '/system/oss' }
      }
    ]
  },
  {
    path: '/:pathMatch(.*)*',
    component: () => import('@/views/error/404.vue'),
    hidden: true
  },
  {
    path: '/401',
    component: () => import('@/views/error/401.vue'),
    hidden: true
  },
  {
    path: '',
    component: Layout,
    hidden: true,
    children: [
      {
        path: '/accountVerification',
        component: () => import('@/views/accountVerification/index.vue'),
        name: 'AccountVerification',
        meta: { title: '账号核验', icon: '', hideSidebar: true }
      },
      {
        path: '/accountVerification/individualEntityVerification',
        component: () => import('@/views/accountVerification/individualEntityVerification/index.vue'),
        name: 'IndividualEntityVerification',
        meta: { title: '个人认证', icon: '', activeMenu: '/accountVerification', hideSidebar: true }
      },
      {
        path: '/accountVerification/enterpriseEntityVerification',
        component: () => import('@/views/accountVerification/EnterpriseEntityVerification/index.vue'),
        name: 'EnterpriseEntityVerification',
        meta: { title: '企业认证', icon: '', activeMenu: '/accountVerification', hideSidebar: true }
      },
      {
        path: '/accountVerification/placeholder',
        component: () => import('@/views/accountVerification/placeholder/index.vue'),
        name: 'VerificationPlaceholder',
        meta: { title: '主体认证', icon: '', activeMenu: '/accountVerification', hideSidebar: true }
      },
      {
        path: '/accountVerification/approvalStatus',
        component: () => import('@/views/accountVerification/approvalStatus/index.vue'),
        name: 'VerificationApprovalStatus',
        meta: {
          title: '审批状态',
          icon: '',
          activeMenu: '/accountVerification',
          hideSidebar: true,
          /** 状态页禁止缓存，避免驳回再提交后仍展示旧审批态 */
          noCache: true
        }
      }
    ]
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
    path: '',
    component: Layout,
    hidden: true,
    redirect: '/userOrderManage',
    meta: {
      title: '订单管理',
      icon: 'tree-table'
    },
    children: [
      {
        path: '/orderManageDetail/:id',
        component: () => import('@/views/userCenter/orderManage/components/OrderDetail.vue'),
        name: 'OrderManageDetail',
        meta: { title: '详情', icon: 'user', activeMenu: '/userOrderManage' }
      },
      {
        path: '/orderContractSign/:id',
        component: () => import('@/views/userCenter/orderManage/components/ContractSign.vue'),
        name: 'OrderContractSign',
        meta: { title: '签订合同', icon: 'user', activeMenu: '/userOrderManage' }
      },
      {
        path: '/orderElectronicContract/:id',
        component: () => import('@/views/userCenter/orderManage/components/ElectronicContract.vue'),
        name: 'OrderElectronicContract',
        meta: { title: '签订合同', icon: 'user', activeMenu: '/userOrderManage' }
      },
      {
        path: '/orderUploadPayment/:id',
        component: () => import('@/views/userCenter/orderManage/components/UploadPaymentPage.vue'),
        name: 'OrderUploadPayment',
        meta: { title: '上传支付凭证', icon: 'user', activeMenu: '/userOrderManage' }
      },
      {
        path: '/digitalContractDetail/:contractNo',
        component: () => import('@/views/userCenter/orderManage/DigitalContractDetail.vue'),
        name: 'DigitalContractDetail',
        meta: { title: '数字合约详情', icon: 'user', activeMenu: '/userOrderManage' }
      }
    ]
  },
  {
    path: '/dataTradeExperienceReviewDetail',
    component: Layout,
    hidden: true,
    redirect: '/dataTradeAudit/productexperiencereview',
    meta: {
      title: '体验产品审核',
      icon: 'tree-table',
      parentTitle: '审核管理'
    },
    children: [
      {
        path: 'detail/:id',
        component: () => import('@/views/dataTrade/productexperiencereview/detail.vue'),
        name: 'ProductExperienceReviewDetail',
        meta: { title: '详情', icon: 'user', activeMenu: '/dataTradeAudit/productexperiencereview' }
      }
    ]
  },
  {
    path: '/dataTradeExperienceProductManagementDetail',
    component: Layout,
    hidden: true,
    redirect: '/experienceProductManagement',
    meta: {
      title: '体验产品管理',
      parentTitle: '体验中心'
    },
    children: [
      {
        path: '/experienceProductManagement/detail/:prodId',
        component: () => import('@/views/dataTrade/experiencecenter/productmanagement/detail.vue'),
        name: 'DataTradeExperienceProductDetail',
        meta: { title: '详情', icon: 'user', activeMenu: '/experienceProductManagement' }
      }
    ]
  },
  {
    path: '',
    component: Layout,
    hidden: true,
    redirect: '/dataTradeAudit/dataProductsReview',
    meta: {
      title: '数据产品登记审核',
      icon: 'tree-table',
      parentTitle: '审核管理'
    },
    children: [
      {
        path: '/dataProductAuditPage/:id',
        component: () => import('@/views/dataTrade/dataProductsReview/components/productAuditPage.vue'),
        name: 'DataProductAuditPage',
        meta: { title: '审核', icon: 'user', activeMenu: '/dataTradeAudit/dataProductsReview' }
      },
      {
        path: '/dataProductAuditDetail/:id',
        component: () => import('@/views/dataTrade/dataProductsReview/components/productAuditDetail.vue'),
        name: 'DataProductAuditDetail',
        meta: { title: '详情', icon: 'user', activeMenu: '/dataTradeAudit/dataProductsReview' }
      }
    ]
  },
  {
    path: '',
    component: Layout,
    hidden: true,
    redirect: '/userContractManage',
    meta: {
      title: '合同管理',
      icon: 'tree-table'
    },
    children: [
      {
        path: '/userContractDetail',
        component: () => import('@/views/userCenter/contractManage/components/contractDetail.vue'),
        name: 'UserContractDetail',
        meta: { title: '详情', icon: 'user', activeMenu: '/userContractManage' }
      }
    ]
  },
  {
    path: '',
    component: Layout,
    hidden: true,
    redirect: '/productManage',
    meta: {
      title: '产品管理',
      icon: 'tree-table'
    },
    children: [
      {
        path: '/productManageDetail/:id',
        component: () => import('@/views/dataTrade/dataProduct/dataProductDetail.vue'),
        name: 'ProductManageDetail',
        meta: { title: '产品详情', icon: 'user', activeMenu: '/productManage' }
      }
    ]
  },
  {
    path: '',
    component: Layout,
    hidden: true,
    redirect: '/dataTradeAudit/dataResourcesReview',
    meta: {
      title: '数据资源登记审核',
      icon: 'tree-table',
      parentTitle: '审核管理'
    },
    children: [
      // {
      //   path: '/dataResourceDetail/:id',
      //   component: () => import('@/views/dataTrade/dataResourcesReview/DataResourceDetail.vue'),
      //   name: 'DataResourceDetail',
      //   meta: { title: '详情', icon: 'user', activeMenu: '/dataTradeAudit/dataResourcesReview' }
      // },
      {
        path: '/dataResourceAuditPage/:id',
        component: () => import('@/views/dataTrade/dataResourcesReview/DataResourceAuditPage.vue'),
        name: 'DataResourceAuditPage',
        meta: {
          title: '详情',
          icon: 'user',
          activeMenu: '/dataTradeAudit/dataResourcesReview',
          noCache: true
        }
      }
    ]
  },
  {
    path: '',
    component: Layout,
    hidden: true,
    redirect: '/dataTradeAudit/productLaunch',
    meta: {
      title: '数据产品上架审核',
      icon: 'tree-table',
      parentTitle: '审核管理'
    },
    children: [
      {
        path: '/productLaunchDetail/:id',
        component: () => import('@/views/dataTrade/productLaunch/AuditDetail.vue'),
        name: 'ProductLaunchDetail',
        meta: { title: '详情', icon: 'user', activeMenu: '/dataTradeAudit/productLaunch' }
      },
      {
        path: '/productLaunchAuditPage/:id',
        component: () => import('@/views/dataTrade/productLaunch/AuditDetail.vue'),
        name: 'ProductLaunchAuditPage',
        meta: { title: '审核', icon: 'user', activeMenu: '/dataTradeAudit/productLaunch' }
      }
    ]
  },
  {
    path: '',
    component: Layout,
    hidden: true,
    redirect: '/userDemandManage',
    meta: {
      title: '需求管理',
      icon: 'tree-table'
    },
    children: [
      {
        path: '/userAddDemandForm',
        component: () => import('@/views/userCenter/demandManage/demandForm.vue'),
        name: 'UserAddDemandForm',
        meta: { title: '创建需求', icon: 'user', activeMenu: '/userDemandManage' }
      },
      {
        path: '/userEditDemandForm/:id',
        component: () => import('@/views/userCenter/demandManage/demandForm.vue'),
        name: 'UserEditDemandForm',
        meta: { title: '编辑需求', icon: 'user', activeMenu: '/userDemandManage' }
      },
      {
        path: '/userDemandFormDeatil/:id',
        component: () => import('@/views/userCenter/demandManage/demandForm.vue'),
        name: 'UserDemandFormDeatil',
        meta: { title: '需求详情', icon: 'user', activeMenu: '/userDemandManage' }
      },
      {
        path: '/responseAuditDetail/:id',
        component: () => import('@/views/userCenter/demandManage/responseAuditDetail.vue'),
        name: 'ResponseAuditDetail',
        meta: { title: '需求详情', icon: 'user', activeMenu: '/userDemandManage' }
      },
      {
        path: '/userDemandManage/relatedProductDetail/:id',
        component: () => import('@/views/dataTrade/demandManage/relatedProductDetail.vue'),
        name: 'UserRelatedProductDetail',
        meta: { title: '产品详情', icon: 'user', activeMenu: '/userDemandManage' }
      },
      {
        path: '/demandProductOrder/:id',
        component: () => import('@/views/userCenter/demandManage/productOrder.vue'),
        name: 'DemandProductOrder',
        meta: { title: '订购产品', icon: 'user', activeMenu: '/userDemandManage' }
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
  {
    path: '',
    component: Layout,
    hidden: true,
    children: [
      {
        path: 'favoriteManageOrder/:id', // 空路径，默认显示
        component: () => import('@/views/userCenter/favoriteManage/order.vue'),
        name: 'FavoriteManageOrder',
        meta: { title: '收藏管理-订购产品', icon: 'user' }
      }
    ]
  },

  {
    path: '/dataTradeDemandAuditDetail',
    component: Layout,
    hidden: true,
    redirect: '/dataTradeAudit/audit',
    meta: {
      title: '订单审核',
      icon: 'tree-table',
      parentTitle: '审核管理'
    },
    children: [
      {
        path: 'orderDetail/:id',
        component: () => import('@/views/dataTrade/audit/orderDetail.vue'),
        name: 'dataTradeAuditDetail',
        meta: { title: '详情', icon: 'user', activeMenu: '/dataTradeAudit/audit' }
      },
      {
        path: 'digitalContractDetail/:contractNo',
        component: () => import('@/views/userCenter/orderManage/DigitalContractDetail.vue'),
        name: 'dataTradeAuditDigitalContractDetail',
        meta: { title: '数字合约详情', icon: 'user', activeMenu: '/dataTradeAudit/audit' }
      }
    ]
  },
  {
    path: '/dataTradeAuditDetail',
    component: Layout,
    hidden: true,
    redirect: '/dataTradeAudit/demandAudit',
    meta: {
      title: '需求审核',
      icon: 'tree-table',
      parentTitle: '审核管理'
    },
    children: [
      {
        path: 'demandAudit',
        component: () => import('@/views/dataTrade/demandAudit/index.vue'),
        name: 'DataTradeDemandAuditPage',
        meta: { title: '需求审核', icon: 'user', activeMenu: '/dataTradeAudit/demandAudit' }
      },
      {
        path: 'demandAuditDetail/:id',
        component: () => import('@/views/dataTrade/demandAudit/demandDetail.vue'),
        name: 'DataTradeDemandAuditDetail',
        meta: { title: '详情', icon: 'user', activeMenu: '/dataTradeAudit/demandAudit' }
      },
      {
        path: 'relatedProductDetail/:id',
        component: () => import('@/views/dataTrade/demandManage/relatedProductDetail.vue'),
        name: 'DataTradeDemandAuditRelatedProductDetail',
        meta: { title: '产品详情', icon: 'user', activeMenu: '/dataTradeAudit/demandAudit' }
      }
    ]
  },
  {
    path: '/dataTradeBillAuditDetail',
    component: Layout,
    hidden: true,
    redirect: '/dataTradeAudit/billAudit',
    meta: {
      title: '账单审核',
      icon: 'tree-table',
      parentTitle: '审核管理'
    },
    children: [
      {
        path: 'detail/:id',
        component: () => import('@/views/dataTrade/billAudit/detail.vue'),
        name: 'DataTradeBillAuditDetail',
        meta: { title: '详情', icon: 'user', activeMenu: '/dataTradeAudit/billAudit' }
      }
    ]
  },
  {
    path: '',
    component: Layout,
    hidden: true,
    redirect: '/traOrderManage',
    meta: {
      title: '订单管理',
      icon: 'tree-table'
    },
    children: [
      {
        path: '/traOrderManage/orderDetail/:id',
        component: () => import('@/views/dataTrade/orderManage/components/OrderDetail.vue'),
        name: 'dataTradeOrderDetail',
        meta: { title: '详情', icon: 'user', activeMenu: '/traOrderManage' }
      },
      {
        path: '/traOrderManage/digitalContractDetail/:contractNo',
        component: () => import('@/views/userCenter/orderManage/DigitalContractDetail.vue'),
        name: 'PlatformDigitalContractDetail',
        meta: { title: '数字合约详情', icon: 'user', activeMenu: '/traOrderManage' }
      }
    ]
  },
  {
    path: '',
    component: Layout,
    hidden: true,
    redirect: '/infoNewManage',
    meta: {
      title: '新闻中心',
      icon: 'tree-table'
    },
    children: [
      {
        path: '/infoNewManage/infoDetail/:id',
        component: () => import('@/views/dataTrade/infoManage/infoDetail.vue'),
        name: 'infoDetail',
        meta: { title: '新闻详情', icon: 'user', activeMenu: '/infoNewManage' }
      }
    ]
  },
  // {
  //   path: '',
  //   component: Layout,
  //   hidden: false,
  //   redirect: '/dataProduct',
  //   meta: {
  //     title: '数据产品',
  //     icon: 'product',
  //     parentTitle: '交易后台管理',
  //     breadcrumb: false
  //   },
  //   children: [
  //     {
  //       path: '/dataProduct',
  //       component: () => import('@/views/dataTrade/dataProduct/index.vue'),
  //       name: 'DataTradeDataProduct',
  //       meta: { title: '数据产品', icon: 'product' }
  //     }
  //   ]
  // },
  {
    path: '/dataProductDetail',
    component: Layout,
    hidden: true,
    redirect: '/dataProduct',
    meta: {
      title: '数据产品',
      icon: 'tree-table'
    },
    children: [
      {
        path: 'detail/:id',
        component: () => import('@/views/dataTrade/dataProduct/dataProductDetail.vue'),
        name: 'DataProductDetail',
        meta: { title: '详情', icon: 'user', activeMenu: '/dataProduct' }
      }
    ]
  },
  {
    path: '/dataTradeContractDetail',
    component: Layout,
    hidden: true,
    redirect: '/dataContract/checkList',
    meta: {
      title: '合同清单',
      icon: 'tree-table',
      parentTitle: '合同管理'
    },
    children: [
      {
        path: 'contractDetail/:id',
        component: () => import('@/views/dataTrade/contract/manifest/contractDetail.vue'),
        name: 'dataTradeContractDetail',
        meta: { title: '详情', icon: 'user', activeMenu: '/dataContract/checkList' }
      },
      {
        path: 'orderDetail/:id',
        component: () => import('@/views/dataTrade/orderManage/components/OrderDetail.vue'),
        name: 'dataTradeContractOrderDetail',
        meta: { title: '订单详情', icon: 'user', activeMenu: '/dataContract/checkList' }
      },
      {
        path: 'digitalContractDetail/:contractNo',
        component: () => import('@/views/userCenter/orderManage/DigitalContractDetail.vue'),
        name: 'dataTradeContractDigitalContractDetail',
        meta: { title: '数字合约详情', icon: 'user', activeMenu: '/dataContract/checkList' }
      }
    ]
  },
  {
    path: '/dataTradeTemplateDetail',
    component: Layout,
    hidden: true,
    redirect: '/dataContract/dataTemplate',
    meta: {
      title: '合同模版',
      icon: 'tree-table',
      parentTitle: '合同管理'
    },
    children: [
      {
        path: 'templateDetail/:id',
        component: () => import('@/views/dataTrade/contract/template/components/templateDetail.vue'),
        name: 'DataTradeTemplateDetail',
        meta: { title: '详情', icon: 'user', activeMenu: '/dataContract/dataTemplate', redirect: '/dataContract/dataTemplate' }
      }
    ]
  },
  {
    path: '',
    component: Layout,
    hidden: true,
    redirect: '/traDemandManage',
    meta: {
      title: '需求管理',
      icon: 'tree-table'
      // parentTitle: '交易后台管理'
    },
    children: [
      {
        path: '/traDemandManage/demandDetail/:id',
        component: () => import('@/views/dataTrade/demandManage/demandDetail.vue'),
        name: 'dataTradeDemandDetail',
        meta: { title: '需求详情', icon: '', activeMenu: '/traDemandManage' }
      },
      {
        path: '/traDemandManage/relatedProductDetail/:id',
        component: () => import('@/views/dataTrade/demandManage/relatedProductDetail.vue'),
        name: 'dataTradeRelatedProductDetail',
        meta: { title: '产品详情', icon: '', activeMenu: '/traDemandManage' }
      }
    ]
  },
  {
    path: '',
    component: Layout,
    hidden: true,
    redirect: '/specialZone',
    meta: {
      title: '专区管理',
      icon: 'tree-table'
      // parentTitle: '交易后台管理'
    },
    children: [
      {
        path: '/geoSpatialDetail/:id',
        component: () => import('@/views/dataTrade/specialZone/components/productDetail.vue'),
        name: 'geoSpatialZoneDetail',
        meta: { title: '专区详情', icon: '', activeMenu: '/specialZone' }
      },
      {
        path: '/specialZoneDataProductDetail/:id',
        component: () => import('@/views/dataTrade/dataProduct/dataProductDetail.vue'),
        name: 'SpecialZoneDataProductDetail',
        meta: { title: '数据产品详情', icon: 'user', activeMenu: '/specialZone' }
      },
      {
        path: '/addProductDialog/:zoneId',
        component: () => import('@/views/dataTrade/specialZone/components/AddProductDialog.vue'),
        name: 'AddProductDialog',
        meta: { title: '添加数据产品', icon: '', activeMenu: '/specialZone' }
      }
    ]
  },
  {
    path: '/connectorAuthDetail',
    component: Layout,
    hidden: true,
    redirect: '/dataTradeAudit/connectorDataAuth',
    meta: {
      title: '连接器认证审核',
      icon: 'tree-table',
      parentTitle: '审核管理'
    },
    children: [
      {
        // 追加 :id 动态参数
        path: 'connectorAuthDetail/:id',
        component: () => import('@/views/dataTrade/connector/auth/components/connectorAuthDetail.vue'),
        name: 'connectorAuthDetail',
        meta: { title: '详情', icon: 'user', activeMenu: '/dataTradeAudit/connectorDataAuth' }
      }
    ]
  },
  {
    path: '/dataManagement',
    component: Layout,
    hidden: true,
    redirect: '/listingManagement',
    meta: {
      title: '上架管理',
      icon: 'tree-table',
      parentTitle: ''
    },
    children: [
      {
        path: 'listingDetail/:id',
        component: () => import('@/views/merchantCenter/listingManagement/ListingDetail.vue'),
        name: 'listingdetail',
        meta: { title: '上架详情', icon: 'user', activeMenu: '/listingManagement' }
      }
    ]
  },
  {
    path: '/dataTrade',
    component: Layout,
    hidden: true,
    redirect: '/dataTradeAudit/dataTrade/IdentityVerification',
    meta: {
      title: '身份审核',
      icon: 'tree-table',
      parentTitle: '审核管理'
    },
    children: [
      {
        path: 'identityVerificationDetails',
        component: () => import('@/views/dataTrade/IdentityVerification/IdentityVerificationDetails.vue'),
        name: 'identityVerificationDetails',
        meta: {
          title: '详情',
          approvalTitle: '审核',
          icon: 'user',
          activeMenu: '/dataTradeAudit/dataTrade/IdentityVerification'
        }
      }
    ]
  },
  {
    path: '',
    component: Layout,
    hidden: true,
    redirect: '/drivenoperations',
    meta: {
      title: '数商运营管理',
      icon: 'tree-table'
    },
    children: [
      {
        path: '/drivenOperationsDetail',
        component: () => import('@/views/dataTrade/drivenoperations/detail/index.vue'),
        name: 'DrivenOperationsDetail',
        meta: { title: '详情', icon: 'user', noCache: true, activeMenu: '/drivenoperations' }
      }
    ]
  },
  {
    path: '',
    component: Layout,
    hidden: true,
    redirect: '/tenantoperations',
    meta: {
      title: '租户运营管理',
      icon: 'tree-table'
    },
    children: [
      {
        path: '/tenantOperationsDetail',
        component: () => import('@/views/dataTrade/tenantoperations/detail/index.vue'),
        name: 'TenantOperationsDetail',
        meta: { title: '详情', icon: 'user', noCache: true, activeMenu: '/tenantoperations' }
      }
    ]
  },
  {
    path: '',
    component: Layout,
    hidden: true,
    redirect: '/userpersona',
    meta: {
      title: '用户画像管理',
      icon: 'tree-table'
    },
    children: [
      {
        path: '/userPersonaDetail',
        component: () => import('@/views/dataTrade/userpersona/detail/index.vue'),
        name: 'UserPersonaDetail',
        meta: { title: '详情', icon: 'user', noCache: true, activeMenu: '/userpersona' }
      }
    ]
  },
  {
    path: '',
    component: Layout,
    hidden: true,
    redirect: '/merDemandManage',
    meta: {
      title: '需求管理',
      icon: 'tree-table',
      parentTitle: '卖方中心'
    },
    children: [
      {
        path: '/merDemandManage/responseAuditDetail',
        component: () => import('@/views/merchantCenter/demandManage/responseAuditDetail.vue'),
        name: 'MerResponseAuditDetail',
        meta: { title: '详情', icon: 'user', activeMenu: '/merDemandManage' }
      },
      {
        path: '/merDemandManage/relatedProductDetail/:id',
        component: () => import('@/views/dataTrade/demandManage/relatedProductDetail.vue'),
        name: 'MerRelatedProductDetail',
        meta: { title: '产品详情', icon: 'user', activeMenu: '/merDemandManage' }
      },
      {
        path: '/merDemandManage/acceptEvaluation',
        component: () => import('@/views/merchantCenter/demandManage/acceptEvaluation.vue'),
        name: 'AcceptEvaluation',
        meta: { title: '数商承接评估', icon: 'user', activeMenu: '/merDemandManage' }
      }
    ]
  },
  {
    path: '',
    component: Layout,
    hidden: true,
    redirect: '/merOrderManage',
    meta: {
      title: '订单管理',
      icon: 'tree-table',
      parentTitle: ''
    },
    children: [
      {
        path: '/merOrderManage/merchantOrderDetail',
        component: () => import('@/views/merchantCenter/orderManagement/components/OrderDetail.vue'),
        name: 'merchantOrderDetail',
        meta: { title: '详情', icon: 'user', activeMenu: '/merOrderManage' }
      },
      {
        path: '/merOrderManage/SignContract',
        component: () => import('@/views/merchantCenter/orderManagement/components/SignContract.vue'),
        name: 'SignContract',
        meta: { title: '签订合同', icon: 'user', activeMenu: '/merOrderManage' }
      },
      {
        path: '/merOrderManage/uploadPayment/:id',
        component: () => import('@/views/merchantCenter/orderManagement/components/UploadPaymentPage.vue'),
        name: 'MerchantUploadPayment',
        meta: { title: '上传支付凭证', icon: 'user', activeMenu: '/merOrderManage' }
      },
      {
        path: '/merOrderManage/digitalContractDetail/:contractNo',
        component: () => import('@/views/userCenter/orderManage/DigitalContractDetail.vue'),
        name: 'MerDigitalContractDetail',
        meta: { title: '数字合约详情', icon: 'user', activeMenu: '/merOrderManage' }
      }
    ]
  },
  {
    path: '',
    component: Layout,
    hidden: true,
    meta: {
      title: '合同清单',
      icon: 'tree-table',
      parentTitle: ''
    },
    children: [
      {
        path: '/merContractManage/contractDetail',
        component: () => import('@/views/merchantCenter/contractManage/contractList/components/contractDetail.vue'),
        name: 'merchantContractDetail',
        meta: { title: '合同详情', icon: 'user', activeMenu: '/contractManage/contractList' }
      },
      {
        path: '/merContractManage/orderDetail',
        component: () => import('@/views/merchantCenter/orderManagement/components/OrderDetail.vue'),
        name: 'MerchantContractOrderDetail',
        meta: { title: '订单详情', icon: 'user', activeMenu: '/contractManage/contractList' }
      },
      {
        path: '/merContractManage/digitalContractDetail/:contractNo',
        component: () => import('@/views/userCenter/orderManage/DigitalContractDetail.vue'),
        name: 'MerchantDigitalContractDetail',
        meta: { title: '数字合约详情', icon: 'user', activeMenu: '/contractManage/contractList' }
      },
      {
        path: '/merContractManage/templateDetail/:id',
        component: () => import('@/views/merchantCenter/contractManage/contractTemplate/components/templateDetail.vue'),
        name: 'merchantContractTemplateDetail',
        meta: { title: '模版详情', icon: 'user', activeMenu: '/contractManage/contractTemplate' }
      }
    ]
  },
  {
    path: '',
    component: Layout,
    hidden: true,
    redirect: '/userMyIdentity',
    meta: {
      title: '我的身份',
      icon: 'tree-table'
    },
    children: [
      {
        path: '/userMyIdentity/edit',
        component: () => import('@/views/userCenter/myIdentity/components/PersonBasicInfoEdit.vue'),
        name: 'userMyIdentityEdit',
        meta: { title: '编辑身份信息', icon: 'user', activeMenu: '/userMyIdentity' }
      },
      {
        path: '/userMyIdentity/companyEdit',
        component: () => import('@/views/userCenter/myIdentity/components/CompanyBasicInfoEdit.vue'),
        name: 'userMyIdentityCompanyEdit',
        meta: { title: '编辑企业身份信息', icon: 'user', activeMenu: '/userMyIdentity' }
      },
      {
        path: '/userMyIdentity/registerConnector',
        component: () => import('@/views/userCenter/myIdentity/components/RegisterConnector.vue'),
        name: 'userMyIdentityRegisterConnector',
        meta: {
          title: '注册个人连接器',
          icon: 'user',
          activeMenu: '/userMyIdentity',
          subjectCategory: '0'
        }
      },
      {
        path: '/userMyIdentity/companyRegisterConnector',
        component: () => import('@/views/userCenter/myIdentity/components/RegisterConnector.vue'),
        name: 'userMyIdentityCompanyRegisterConnector',
        meta: {
          title: '注册企业连接器',
          icon: 'user',
          activeMenu: '/userMyIdentity',
          subjectCategory: '1'
        }
      },
      {
        path: '/userMyIdentity/openProvider',
        component: () => import('@/views/userCenter/myIdentity/components/OpenProviderIdentity.vue'),
        name: 'userMyIdentityOpenProvider',
        meta: { title: '数据提供方开通', icon: 'user', activeMenu: '/userMyIdentity', identityType: 'provider' }
      },
      {
        path: '/userMyIdentity/openService',
        component: () => import('@/views/userCenter/myIdentity/components/OpenProviderIdentity.vue'),
        name: 'userMyIdentityOpenService',
        meta: { title: '数据服务商开通', icon: 'user', activeMenu: '/userMyIdentity', identityType: 'service' }
      },
      {
        path: '/userMyIdentity/openConsumer',
        component: () => import('@/views/userCenter/myIdentity/components/OpenProviderIdentity.vue'),
        name: 'userMyIdentityOpenConsumer',
        meta: { title: '数据使用方开通', icon: 'user', activeMenu: '/userMyIdentity', identityType: 'consumer' }
      },
      {
        path: '/userMyIdentity/connectorProgress',
        component: () => import('@/views/userCenter/myIdentity/components/ConnectorRegisterProgress.vue'),
        name: 'userMyIdentityConnectorProgress',
        meta: { title: '连接器申请记录', icon: 'user', activeMenu: '/userMyIdentity' }
      },
      {
        path: '/userMyIdentity/platformProgress',
        component: () => import('@/views/userCenter/myIdentity/components/PlatformIdentityProgress.vue'),
        name: 'userMyIdentityPlatformProgress',
        meta: { title: '身份开通申请进度', icon: 'user', activeMenu: '/userMyIdentity' }
      }
    ]
  },
  {
    path: '',
    component: Layout,
    hidden: true,
    redirect: '/userBillManage',
    meta: {
      title: '账单管理',
      icon: 'tree-table'
    },
    children: [
      {
        path: '/userBillManage/detail',
        component: () => import('@/views/userCenter/billManage/components/BillDetail.vue'),
        name: 'userBillManageDetail',
        meta: { title: '账单明细', icon: 'user', activeMenu: '/userBillManage' }
      }
    ]
  },
  {
    path: '',
    component: Layout,
    hidden: true,
    redirect: '/merBillManage',
    meta: {
      title: '账单管理',
      icon: 'tree-table'
    },
    children: [
      {
        path: '/merBillManage/detail',
        component: () => import('@/views/merchantCenter/billManage/components/BillDetail.vue'),
        name: 'merBillManageDetail',
        meta: { title: '账单明细', icon: 'user', activeMenu: '/merBillManage' }
      }
    ]
  },
  {
    path: '/merchantExperienceProductManagementDetail',
    component: Layout,
    hidden: true,
    redirect: '/experienceProductManagement',
    meta: {
      title: '体验产品管理',
      parentTitle: '体验中心'
    },
    children: [
      {
        path: 'detail/:prodId',
        component: () => import('@/views/merchantCenter/experiencecenter/productmanagement/detail.vue'),
        name: 'MerchantExperienceProductDetail',
        meta: { title: '详情', icon: 'user', activeMenu: '/experienceProductManagement' }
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
