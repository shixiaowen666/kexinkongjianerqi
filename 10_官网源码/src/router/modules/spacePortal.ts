/**
 * 标题：      spacePortal.ts
 * 功能：      子空间门户路由 /space/:spaceCode/*（免登录）
 * 说明：      7 个行业子空间共用 SpacePortalLayout，按 :spaceCode（fin/cul/med/ind/geo/met/log）切换主题与数据；
 *             栏目与后端 ts_space_portal_config.columns_json 的 code 对应：home / trade / demand / merchant / about / join。
 *             详情页（产品 / 资源 / 需求）为隐藏子路由，路径 /space/:spaceCode/trade/product/:id、/trade/resource/:id、/demand/:id。
 * 当前版本：   2.0
 * 创建信息：   AI研发 2026-12-11
 * 修改记录：   2026-12-11 AI研发（W2）补全门户详情页路由
 */
import type { RouteRecordRaw } from 'vue-router';
import SpacePortalLayout from '@/layout/space/SpacePortalLayout.vue';

const col = (path: string, name: string, title: string, view: string, file = 'index'): RouteRecordRaw => ({
  path,
  name,
  component: () => import(`@/views/spacePortal/${view}/${file}.vue`),
  meta: { title }
});

const routes: RouteRecordRaw[] = [
  {
    path: '/space/:spaceCode([a-z0-9]+)',
    component: SpacePortalLayout,
    redirect: (to) => `/space/${to.params.spaceCode}/home`,
    hidden: true,
    children: [
      col('home', 'SpacePortalHome', '首页', 'home'),
      col('trade', 'SpacePortalTrade', '交易大厅', 'trade'),
      col('trade/product/:id(\\d+)', 'SpacePortalProduct', '产品详情', 'trade', 'product'),
      col('trade/resource/:id(\\d+)', 'SpacePortalResource', '资源详情', 'trade', 'resource'),
      col('demand', 'SpacePortalDemand', '需求大厅', 'demand'),
      col('demand/:id(\\d+)', 'SpacePortalDemandDetail', '需求详情', 'demand', 'detail'),
      col('merchant', 'SpacePortalMerchant', '数商大厅', 'merchant'),
      col('about', 'SpacePortalAbout', '空间介绍', 'about'),
      col('join', 'SpacePortalJoin', '入驻申请', 'join')
    ]
  }
];

export default routes;
