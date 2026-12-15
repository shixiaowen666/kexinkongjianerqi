/**
 * 二期 B 类路由：7 个行业子空间门户（/space/:spaceCode/*），基于一期门户 app 独立目录 @sx2b。
 * 独立于 A 类后台路由，不与一期后台合并；由 portal router/index.ts 插入到 404 兜底路由之前。
 * 路由 name 与 usePortal.ts 的 COLUMN_OF_ROUTE 保持一致（SpacePortalTrade / SpacePortalDemandDetail ...）。
 */
import { RouteRecordRaw } from 'vue-router';
import SpacePortalLayout from '@sx2b/layout/space/SpacePortalLayout.vue';
import '@sx2b/styles/portal-page.scss';

export const sx2bRoutes: RouteRecordRaw[] = [
  {
    path: '/space',
    hidden: true,
    redirect: '/home'
  },
  {
    path: '/space/:spaceCode',
    component: SpacePortalLayout,
    redirect: (to) => `/space/${to.params.spaceCode}/home`,
    name: 'SpacePortalRoot',
    hidden: true,
    children: [
      { path: 'home', component: () => import('@sx2b/views/spacePortal/home/index.vue'), name: 'SpacePortalHome', meta: { title: '首页', noCache: true } },
      { path: 'trade', component: () => import('@sx2b/views/spacePortal/trade/index.vue'), name: 'SpacePortalTrade', meta: { title: '交易大厅', noCache: true } },
      {
        path: 'trade/product/:id',
        component: () => import('@sx2b/views/spacePortal/trade/product.vue'),
        name: 'SpacePortalProduct',
        meta: { title: '数据产品', noCache: true }
      },
      {
        path: 'trade/resource/:id',
        component: () => import('@sx2b/views/spacePortal/trade/resource.vue'),
        name: 'SpacePortalResource',
        meta: { title: '数据资源', noCache: true }
      },
      { path: 'demand', component: () => import('@sx2b/views/spacePortal/demand/index.vue'), name: 'SpacePortalDemand', meta: { title: '需求大厅', noCache: true } },
      {
        path: 'demand/:id',
        component: () => import('@sx2b/views/spacePortal/demand/detail.vue'),
        name: 'SpacePortalDemandDetail',
        meta: { title: '需求详情', noCache: true }
      },
      { path: 'merchant', component: () => import('@sx2b/views/spacePortal/merchant/index.vue'), name: 'SpacePortalMerchant', meta: { title: '数商大厅', noCache: true } },
      { path: 'news', component: () => import('@sx2b/views/spacePortal/news/index.vue'), name: 'SpacePortalNews', meta: { title: '新闻中心', noCache: true } },
      {
        path: 'news/:id',
        component: () => import('@sx2b/views/spacePortal/news/detail.vue'),
        name: 'SpacePortalNewsDetail',
        meta: { title: '新闻详情', noCache: true }
      },
      { path: 'about', component: () => import('@sx2b/views/spacePortal/about/index.vue'), name: 'SpacePortalAbout', meta: { title: '空间介绍', noCache: true } },
      { path: 'join', component: () => import('@sx2b/views/spacePortal/join/index.vue'), name: 'SpacePortalJoin', meta: { title: '入驻申请', noCache: true } }
    ]
  }
];
