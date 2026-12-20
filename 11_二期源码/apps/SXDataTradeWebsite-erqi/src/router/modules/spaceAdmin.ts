/**
 * 标题：      spaceAdmin.ts
 * 功能：      行业空间端静态路由（动态菜单的兜底 + 隐藏详情页）
 * 说明：      一级目录 /space-admin 使用管理端 Layout；工作台为默认重定向；
 *             列表页主要由后端 sys_menu 动态下发（见 gen_menu_dict.py 2000–2499 段），
 *             此处仅登记：工作台兜底、不进菜单的详情/编辑页（hidden）。
 *             Worker 在各自模块追加 children 时，path 与 sys_menu 保持一致，name 全局唯一。
 * 当前版本：   2.0
 * 创建信息：   AI研发 2026-12-11
 */
import type { RouteRecordRaw } from 'vue-router';
import Layout from '@/layout/index.vue';

const routes: RouteRecordRaw[] = [
  {
    path: '/space-admin',
    component: Layout,
    redirect: '/space-admin/workbench',
    hidden: true,
    meta: { title: '行业空间端' },
    children: [
      {
        path: 'workbench',
        name: 'SpaceWorkbench',
        component: () => import('@/views/spaceAdmin/workbench/index.vue'),
        meta: { title: '工作台', icon: 'dashboard', noCache: true }
      },
      // ---- 行业空间管理（黄金样板 P02/P03，静态登记保证无菜单权限时也可直达） ----
      {
        path: 'space/overview',
        name: 'SpaceOverview',
        component: () => import('@/views/spaceAdmin/space/overview/index.vue'),
        meta: { title: '子空间总览', activeMenu: '/space-admin/space/overview' }
      },
      {
        path: 'space/apply',
        name: 'SpaceApply',
        component: () => import('@/views/spaceAdmin/space/apply/index.vue'),
        meta: { title: '空间创建申请', activeMenu: '/space-admin/space/apply' }
      },
      // ---- 生态管理（W3）：列表页由后端菜单下发，此处静态登记保证直达 ----
      {
        path: 'eco/entry',
        name: 'EcoEntry',
        component: () => import('@/views/spaceAdmin/eco/entry/index.vue'),
        meta: { title: '入驻与资质审核', activeMenu: '/space-admin/eco/entry' }
      },
      {
        path: 'eco/partner',
        name: 'EcoPartner',
        component: () => import('@/views/spaceAdmin/eco/partner/index.vue'),
        meta: { title: '伙伴档案', activeMenu: '/space-admin/eco/partner' }
      },
      {
        path: 'eco/message',
        name: 'EcoMessage',
        component: () => import('@/views/spaceAdmin/eco/message/index.vue'),
        meta: { title: '消息中心', activeMenu: '/space-admin/eco/message' }
      },
      {
        path: 'eco/capability',
        name: 'EcoCapability',
        component: () => import('@/views/spaceAdmin/eco/capability/index.vue'),
        meta: { title: '生态能力目录', activeMenu: '/space-admin/eco/capability' }
      },
      {
        path: 'eco/partner-manage',
        name: 'EcoPartnerManage',
        component: () => import('@/views/spaceAdmin/eco/partnerManage/index.vue'),
        meta: { title: '伙伴管理', activeMenu: '/space-admin/eco/partner-manage' }
      },
      {
        path: 'eco/task',
        name: 'EcoTask',
        component: () => import('@/views/spaceAdmin/eco/task/index.vue'),
        meta: { title: '任务协同', activeMenu: '/space-admin/eco/task' }
      },
      // ---- W7 报告中心（菜单 2404；架构师按 W7 R1【需架构师】追加，ts_todo / ts_message 的 route_path 指向此处） ----
      {
        path: 'analysis/report',
        name: 'AnalysisReport',
        component: () => import('@/views/spaceAdmin/analysis/report/index.vue'),
        meta: { title: '报告中心', activeMenu: '/space-admin/analysis/report' }
      },
      {
        path: 'space/apply/detail/:applyId',
        name: 'SpaceApplyDetail',
        component: () => import('@/views/spaceAdmin/space/apply/detail.vue'),
        hidden: true,
        meta: { title: '申请详情', activeMenu: '/space-admin/space/apply' }
      },
      // ---- W1：上架（P06 审批 / P07 管理）与运营中心（P05），静态登记保证待办直达可用 ----
      // R7 W1 F-5：P06 上下架审批并入 P07。待办 route_path 仍为 /space-admin/shelf/audit?applyId=… → redirect 到上架管理并保留 query
      {
        path: 'shelf/audit',
        name: 'ShelfAudit',
        redirect: (to) => ({ path: '/space-admin/shelf/manage', query: to.query }),
        meta: { title: '上下架审批', activeMenu: '/space-admin/shelf/manage' }
      },
      {
        path: 'shelf/manage',
        name: 'ShelfManage',
        component: () => import('@/views/spaceAdmin/shelf/manage/index.vue'),
        meta: { title: '上架管理', activeMenu: '/space-admin/shelf/manage' }
      },
      // ---- R7 W1 F-3：子空间新闻管理（菜单 2015，path space-news） ----
      {
        path: 'space/space-news',
        name: 'SpaceNews',
        component: () => import('@/views/spaceAdmin/space/news/index.vue'),
        meta: { title: '子空间新闻', activeMenu: '/space-admin/space/space-news' }
      },
      {
        path: 'space/operation-center',
        name: 'SpaceOperationCenter',
        component: () => import('@/views/spaceAdmin/space/operationCenter/index.vue'),
        meta: { title: '子空间运营中心', activeMenu: '/space-admin/space/operation-center' }
      },
      // ---- W6：经营分析（P21 总览 / P22 专题 / P23 增长），component 与 gen_menu_dict 2401–2403 一致 ----
      {
        path: 'analysis/cockpit',
        name: 'AnalysisCockpit',
        component: () => import('@/views/spaceAdmin/analysis/cockpit/index.vue'),
        meta: { title: '生态经营总览', activeMenu: '/space-admin/analysis/cockpit' }
      },
      {
        path: 'analysis/topic',
        name: 'AnalysisTopic',
        component: () => import('@/views/spaceAdmin/analysis/topic/index.vue'),
        meta: { title: '深度专题分析', activeMenu: '/space-admin/analysis/topic' }
      },
      {
        path: 'analysis/scale',
        name: 'AnalysisScale',
        component: () => import('@/views/spaceAdmin/analysis/scale/index.vue'),
        meta: { title: '规模与增长', activeMenu: '/space-admin/analysis/scale' }
      }
    ]
  }
];

export default routes;
