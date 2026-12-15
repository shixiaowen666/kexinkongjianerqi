/**
 * 二期 A 类路由：行业空间 / 生态管理两个后台一级菜单（各自 3 级菜单）。
 * 独立目录 @sx2a + 独立路由表，由一期 platform router/index.ts 在 constantRoutes 中合并加载。
 * 路径约定 /sx2/industry-space/** 与 /sx2/eco-management/**，与二期后端 sys_menu 根目录 path 对应。
 */
import { RouteRecordRaw } from 'vue-router';
import Layout from '@/layout/index.vue';
import ParentView from '@/components/ParentView/index.vue';
import '@sx2a/styles/admin-page.scss';

export const sx2aRoutes: RouteRecordRaw[] = [
  {
    path: '/sx2/industry-space',
    component: Layout,
    redirect: '/sx2/industry-space/workbench',
    name: 'Sx2IndustrySpace',
    alwaysShow: true,
    permissions: ['ts:workbench:list', 'ts:space:list', 'ts:shelf:list', 'ts:shelfAudit:list'],
    meta: { title: '行业空间', icon: 'guide' },
    children: [
      {
        path: 'workbench',
        component: ParentView,
        redirect: '/sx2/industry-space/workbench/index',
        name: 'Sx2SpaceWorkbenchGroup',
        alwaysShow: true,
        meta: { title: '工作台', icon: 'dashboard' },
        children: [
          { path: 'index', component: () => import('@sx2a/views/spaceAdmin/workbench/index.vue'), name: 'Sx2SpaceWorkbench', meta: { title: '运营工作台', icon: 'dashboard' } }
        ]
      },
      {
        path: 'space',
        component: ParentView,
        name: 'Sx2SpaceManageGroup',
        alwaysShow: true,
        meta: { title: '空间运营', icon: 'tree' },
        children: [
          { path: 'overview', component: () => import('@sx2a/views/spaceAdmin/space/overview/index.vue'), name: 'Sx2SpaceOverview', meta: { title: '空间总览', icon: 'list' } },
          { path: 'apply', component: () => import('@sx2a/views/spaceAdmin/space/apply/index.vue'), name: 'Sx2SpaceApply', meta: { title: '入驻申请', icon: 'form' } },
          {
            path: 'apply/detail/:applyId',
            component: () => import('@sx2a/views/spaceAdmin/space/apply/detail.vue'),
            name: 'Sx2SpaceApplyDetail',
            hidden: true,
            meta: { title: '申请详情', activeMenu: '/sx2/industry-space/space/apply' }
          },
          { path: 'portal-config', component: () => import('@sx2a/views/spaceAdmin/space/portalConfig/index.vue'), name: 'Sx2SpacePortalConfig', meta: { title: '门户配置', icon: 'color' } },
          { path: 'space-news', component: () => import('@sx2a/views/spaceAdmin/space/news/index.vue'), name: 'Sx2SpaceNews', meta: { title: '新闻公告', icon: 'message' } },
          { path: 'operation-center', component: () => import('@sx2a/views/spaceAdmin/space/operationCenter/index.vue'), name: 'Sx2SpaceOperationCenter', meta: { title: '运营中心', icon: 'monitor' } }
        ]
      },
      {
        path: 'reslib',
        component: ParentView,
        name: 'Sx2ReslibGroup',
        alwaysShow: true,
        meta: { title: '资源库', icon: 'component' },
        children: [
          { path: 'resource', component: () => import('@sx2a/views/spaceAdmin/reslib/resource/index.vue'), name: 'Sx2ReslibResource', meta: { title: '数据资源', icon: 'list' } },
          { path: 'product', component: () => import('@sx2a/views/spaceAdmin/reslib/product/index.vue'), name: 'Sx2ReslibProduct', meta: { title: '数据产品', icon: 'product' } },
          { path: 'solution', component: () => import('@sx2a/views/spaceAdmin/reslib/solution/index.vue'), name: 'Sx2ReslibSolution', meta: { title: '解决方案', icon: 'star' } }
        ]
      },
      {
        path: 'shelf',
        component: ParentView,
        name: 'Sx2ShelfGroup',
        alwaysShow: true,
        meta: { title: '上下架管理', icon: 'shopping' },
        children: [
          { path: 'manage', component: () => import('@sx2a/views/spaceAdmin/shelf/manage/index.vue'), name: 'Sx2ShelfManage', meta: { title: '上下架审批', icon: 'checkbox' } }
        ]
      },
      {
        path: 'analysis',
        component: ParentView,
        name: 'Sx2AnalysisGroup',
        alwaysShow: true,
        meta: { title: '运营分析', icon: 'chart' },
        children: [
          { path: 'cockpit', component: () => import('@sx2a/views/spaceAdmin/analysis/cockpit/index.vue'), name: 'Sx2AnalysisCockpit', meta: { title: '数据驾驶舱', icon: 'dashboard' } },
          { path: 'scale', component: () => import('@sx2a/views/spaceAdmin/analysis/scale/index.vue'), name: 'Sx2AnalysisScale', meta: { title: '规模分析', icon: 'chart' } },
          { path: 'topic', component: () => import('@sx2a/views/spaceAdmin/analysis/topic/index.vue'), name: 'Sx2AnalysisTopic', meta: { title: '专题分析', icon: 'skill' } },
          { path: 'report', component: () => import('@sx2a/views/spaceAdmin/analysis/report/index.vue'), name: 'Sx2AnalysisReport', meta: { title: '报告中心', icon: 'documentation' } }
        ]
      },
      {
        path: 'eco',
        component: ParentView,
        name: 'Sx2SpaceEcoGroup',
        alwaysShow: true,
        meta: { title: '生态协同', icon: 'peoples' },
        children: [
          { path: 'entry', component: () => import('@sx2a/views/spaceAdmin/eco/entry/index.vue'), name: 'Sx2SpaceEcoEntry', meta: { title: '伙伴入驻', icon: 'user' } },
          { path: 'partner', component: () => import('@sx2a/views/spaceAdmin/eco/partner/index.vue'), name: 'Sx2SpaceEcoPartner', meta: { title: '伙伴名录', icon: 'people' } },
          { path: 'partner-manage', component: () => import('@sx2a/views/spaceAdmin/eco/partnerManage/index.vue'), name: 'Sx2SpaceEcoPartnerManage', meta: { title: '伙伴管理', icon: 'peoples' } },
          { path: 'capability', component: () => import('@sx2a/views/spaceAdmin/eco/capability/index.vue'), name: 'Sx2SpaceEcoCapability', meta: { title: '能力登记', icon: 'education' } },
          { path: 'message', component: () => import('@sx2a/views/spaceAdmin/eco/message/index.vue'), name: 'Sx2SpaceEcoMessage', meta: { title: '消息公告', icon: 'message' } },
          { path: 'task', component: () => import('@sx2a/views/spaceAdmin/eco/task/index.vue'), name: 'Sx2SpaceEcoTask', meta: { title: '任务协同', icon: 'job' } }
        ]
      },
      // 运营中心「需求」指标跳转兼容：重定向上架管理端的需求超市
      { path: 'demand/pool', redirect: '/sx2/eco-management/demand/market', hidden: true, name: 'Sx2SpaceDemandPool' }
    ]
  },
  {
    path: '/sx2/eco-management',
    component: Layout,
    redirect: '/sx2/eco-management/workbench',
    name: 'Sx2EcoManagement',
    alwaysShow: true,
    permissions: ['ts:ecoWorkbench:list', 'ts:demand:list', 'ts:clue:list', 'ts:capability:list'],
    meta: { title: '生态管理', icon: 'tree-table' },
    children: [
      {
        path: 'workbench',
        component: ParentView,
        redirect: '/sx2/eco-management/workbench/index',
        name: 'Sx2EcoWorkbenchGroup',
        alwaysShow: true,
        meta: { title: '工作台', icon: 'dashboard' },
        children: [
          { path: 'index', component: () => import('@sx2a/views/ecoAdmin/workbench/index.vue'), name: 'Sx2EcoWorkbench', meta: { title: '生态工作台', icon: 'dashboard' } }
        ]
      },
      {
        path: 'crm',
        component: ParentView,
        name: 'Sx2EcoCrmGroup',
        alwaysShow: true,
        meta: { title: '客户与商机', icon: 'people' },
        children: [
          { path: 'dashboard', component: () => import('@sx2a/views/ecoAdmin/crm/dashboard/index.vue'), name: 'Sx2CrmDashboard', meta: { title: 'CRM 看板', icon: 'chart' } },
          { path: 'clue', component: () => import('@sx2a/views/ecoAdmin/crm/clue/index.vue'), name: 'Sx2CrmClue', meta: { title: '线索管理', icon: 'list' } },
          { path: 'opportunity', component: () => import('@sx2a/views/ecoAdmin/crm/opportunity/index.vue'), name: 'Sx2CrmOpportunity', meta: { title: '商机管理', icon: 'skill' } },
          { path: 'project', component: () => import('@sx2a/views/ecoAdmin/crm/project/index.vue'), name: 'Sx2CrmProject', meta: { title: '项目管理', icon: 'documentation' } },
          { path: 'acceptance', component: () => import('@sx2a/views/ecoAdmin/crm/acceptance/index.vue'), name: 'Sx2CrmAcceptance', meta: { title: '交付验收', icon: 'checkbox' } },
          { path: 'project-stat', component: () => import('@sx2a/views/ecoAdmin/crm/projectStat/index.vue'), name: 'Sx2CrmProjectStat', meta: { title: '项目统计', icon: 'chart' } },
          { path: 'performance', component: () => import('@sx2a/views/ecoAdmin/crm/performance/index.vue'), name: 'Sx2CrmPerformance', meta: { title: '业绩分析', icon: 'monitor' } }
        ]
      },
      {
        path: 'demand',
        component: ParentView,
        name: 'Sx2EcoDemandGroup',
        alwaysShow: true,
        meta: { title: '需求运营', icon: 'shopping' },
        children: [
          { path: 'library', component: () => import('@sx2a/views/ecoAdmin/demand/library/index.vue'), name: 'Sx2EcoDemandLibrary', meta: { title: '需求库', icon: 'list' } },
          { path: 'market', component: () => import('@sx2a/views/ecoAdmin/demand/market/index.vue'), name: 'Sx2EcoDemandMarket', meta: { title: '需求超市', icon: 'shopping' } },
          { path: 'customer', component: () => import('@sx2a/views/ecoAdmin/demand/customer/index.vue'), name: 'Sx2EcoDemandCustomer', meta: { title: '客户洞察', icon: 'user' } },
          { path: 'insight', component: () => import('@sx2a/views/ecoAdmin/demand/insight/index.vue'), name: 'Sx2EcoDemandInsight', meta: { title: '需求洞察', icon: 'chart' } }
        ]
      },
      {
        path: 'support',
        component: ParentView,
        name: 'Sx2EcoSupportGroup',
        alwaysShow: true,
        meta: { title: '支撑服务', icon: 'education' },
        children: [
          { path: 'capability', component: () => import('@sx2a/views/ecoAdmin/support/capability/index.vue'), name: 'Sx2EcoSupportCapability', meta: { title: '能力目录', icon: 'list' } },
          { path: 'knowledge', component: () => import('@sx2a/views/ecoAdmin/support/knowledge/index.vue'), name: 'Sx2EcoSupportKnowledge', meta: { title: '知识库', icon: 'documentation' } },
          {
            path: 'knowledge/:knowledgeId',
            component: () => import('@sx2a/views/ecoAdmin/support/knowledge/detail.vue'),
            name: 'Sx2EcoSupportKnowledgeDetail',
            hidden: true,
            meta: { title: '知识详情', activeMenu: '/sx2/eco-management/support/knowledge' }
          }
        ]
      },
      {
        path: 'task',
        component: ParentView,
        name: 'Sx2EcoTaskGroup',
        alwaysShow: true,
        meta: { title: '任务协同', icon: 'job' },
        children: [
          { path: 'my', component: () => import('@sx2a/views/ecoAdmin/task/my/index.vue'), name: 'Sx2EcoTaskMy', meta: { title: '我的任务', icon: 'list' } }
        ]
      }
    ]
  }
];
