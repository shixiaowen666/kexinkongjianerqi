/**
 * 标题：      ecoAdmin.ts
 * 功能：      生态管理端静态路由（动态菜单的兜底 + 隐藏详情页）
 * 说明：      一级目录 /eco-admin 使用管理端 Layout；列表页由后端 sys_menu 动态下发（3000–3399 段）。
 *             Worker（W5 需求域 / W6 CRM / W7 支撑）在此追加 hidden 详情页 children。
 * 当前版本：   2.0
 * 创建信息：   AI研发 2026-12-11
 */
import type { RouteRecordRaw } from 'vue-router';
import Layout from '@/layout/index.vue';

const routes: RouteRecordRaw[] = [
  {
    path: '/eco-admin',
    component: Layout,
    redirect: '/eco-admin/workbench',
    hidden: true,
    meta: { title: '生态管理端' },
    children: [
      {
        path: 'workbench',
        name: 'EcoWorkbench',
        component: () => import('@/views/ecoAdmin/workbench/index.vue'),
        meta: { title: '工作台', icon: 'dashboard', noCache: true }
      },
      {
        // W3：伙伴侧「我的任务」（角色 15/16；ts_todo / ts_message 的 route_path 指向此处）
        // 架构师 R3 决策：作为跳转目标页保留静态 hidden 路由，不走菜单下发（无需侧栏入口、无按钮权限）
        path: 'task/my',
        name: 'EcoMyTask',
        component: () => import('@/views/ecoAdmin/task/my/index.vue'),
        hidden: true,
        meta: { title: '我的任务', icon: 'job', noCache: true }
      },
      // ---- W4 需求域 / 支撑：hidden 详情页 ----
      {
        path: 'support/knowledge/:id',
        name: 'KnowledgeDetail',
        component: () => import('@/views/ecoAdmin/support/knowledge/detail.vue'),
        hidden: true,
        meta: { title: '知识详情', activeMenu: '/eco-admin/support/knowledge', noCache: true }
      },
      // ---- W7 洞察 / 画像 / 业绩 / 看板 / 项目统计（菜单 3103 / 3104 / 3303 / 3304 / 3307）----
      // 架构师按 W7 R1【需架构师】追加。静态路由是直接 import，视图不存在会导致 vite build 失败，
      // 因此只登记已落地的 demand/insight；demand/customer、crm/performance、crm/dashboard、crm/project-stat
      // 四条由 W7 第 2 轮随页面一起追加（架构师已授予 W7 对本文件「仅追加这 4 个 children」的白名单例外）。
      {
        path: 'demand/insight',
        name: 'DemandInsight',
        component: () => import('@/views/ecoAdmin/demand/insight/index.vue'),
        meta: { title: '需求洞察', activeMenu: '/eco-admin/demand/insight' }
      },
      // ---- W7 R3 追加（白名单例外：仅追加以下 4 条，不改既有项）----
      {
        path: 'demand/customer',
        name: 'DemandCustomer',
        component: () => import('@/views/ecoAdmin/demand/customer/index.vue'),
        meta: { title: '客户需求画像', activeMenu: '/eco-admin/demand/customer' }
      },
      {
        path: 'crm/performance',
        name: 'CrmPerformance',
        component: () => import('@/views/ecoAdmin/crm/performance/index.vue'),
        meta: { title: '业绩分析', activeMenu: '/eco-admin/crm/performance' }
      },
      {
        path: 'crm/dashboard',
        name: 'CrmDashboard',
        component: () => import('@/views/ecoAdmin/crm/dashboard/index.vue'),
        meta: { title: '多维分析看板', activeMenu: '/eco-admin/crm/dashboard' }
      },
      {
        path: 'crm/project-stat',
        name: 'CrmProjectStat',
        component: () => import('@/views/ecoAdmin/crm/projectStat/index.vue'),
        meta: { title: '项目统计', activeMenu: '/eco-admin/crm/project-stat' }
      }
    ]
  }
];

export default routes;
