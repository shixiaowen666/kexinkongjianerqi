<!--
  标题：      Breadcrumb/index.vue
  功能：      顶部面包屑导航
  说明：      默认按 route.matched 渲染；支持审核/编辑 mode 末级标题切换；
  当前版本：   1.1
  创建信息：   项目公共组件
  修改记录：
    - 2026-10-22：专区管理面包屑支持「专区管理/专区名称[/添加数据产品|数据产品详情]」 - yaolei
-->
<template>
  <el-breadcrumb class="app-breadcrumb" separator="/">
    <el-breadcrumb-item v-for="(item, index) in levelList" :key="item.path">
      <span v-if="isBreadcrumbStatic(item, index)" class="no-redirect" :class="{ 'is-last': levelList.length > 1 && index === levelList.length - 1 }">
        <!-- 改动：最后一级根据mode参数切换文字 -->
        {{ getFinalTitle(item.meta?.title, index) }}
      </span>
      <a v-else @click.prevent="handleLink(item, index)">
        {{ item.meta?.parentTitle }}<span v-if="item.meta.parentTitle" class="line"> /</span> {{ item.meta?.title }}
      </a>
    </el-breadcrumb-item>
  </el-breadcrumb>
</template>

<script setup lang="ts">
import { ref, watchEffect, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';

const route = useRoute();
const router = useRouter();
type BreadcrumbItem = (typeof route.matched)[number];
const levelList = ref<BreadcrumbItem[]>([]);

const isRedirectPlaceholder = (redirect: unknown) => redirect === 'noRedirect' || redirect === 'noredirect';

const isBreadcrumbStatic = (item: BreadcrumbItem, index: number) => {
  if (index === levelList.value.length - 1) return true;
  if (isRedirectPlaceholder(item.redirect) && !item.meta?.activeMenu) return true;
  return false;
};

/** 专区管理相关隐藏页：定制面包屑层级，不影响其他业务 */
const SPECIAL_ZONE_ROUTE_NAMES = new Set(['geoSpatialZoneDetail', 'AddProductDialog', 'SpecialZoneDataProductDetail']);

const getSpecialZoneBreadcrumb = (): BreadcrumbItem[] | null => {
  const routeName = String(route.name || '');
  if (!SPECIAL_ZONE_ROUTE_NAMES.has(routeName)) return null;

  const zoneTitle = String(route.query.zoneTitle || '').trim() || '专区详情';
  // 数据产品详情路由的 params.id 是产品ID，专区ID在 query.zoneId
  const zoneId =
    routeName === 'SpecialZoneDataProductDetail'
      ? String(route.query.zoneId || '')
      : String(route.params.zoneId || route.params.id || route.query.zoneId || '');
  const zoneListPath = zoneId ? `/geoSpatialDetail/${zoneId}` : '/specialZone';

  const crumbs: BreadcrumbItem[] = [
    {
      path: '/specialZone',
      meta: { title: '专区管理', activeMenu: '/specialZone' }
    } as BreadcrumbItem,
    {
      path: zoneListPath,
      meta: { title: zoneTitle }
    } as BreadcrumbItem
  ];

  if (routeName === 'AddProductDialog') {
    crumbs.push({
      path: route.path,
      meta: { title: '添加数据产品' }
    } as BreadcrumbItem);
  } else if (routeName === 'SpecialZoneDataProductDetail') {
    crumbs.push({
      path: route.path,
      meta: { title: '数据产品详情' }
    } as BreadcrumbItem);
  }

  return crumbs;
};

const getBreadcrumb = () => {
  const specialZoneCrumbs = getSpecialZoneBreadcrumb();
  if (specialZoneCrumbs) {
    levelList.value = specialZoneCrumbs;
    return;
  }
  levelList.value = route.matched.filter((item) => item.meta?.title && item.meta.breadcrumb !== false);
};

const handleLink = (item: BreadcrumbItem, index: number) => {
  const queryActiveMenu = route.query.activeMenu;
  if (index < levelList.value.length - 1 && typeof queryActiveMenu === 'string') {
    router.push(queryActiveMenu);
    return;
  }
  const activeMenu = item.meta?.activeMenu as string | undefined;
  if (activeMenu) {
    router.push(activeMenu);
    return;
  }
  const { redirect, path } = item;
  if (redirect && !isRedirectPlaceholder(redirect)) {
    router.push(redirect as string);
    return;
  }
  // 专区中间级点击：带回 zoneTitle，保持面包屑文案
  if (typeof path === 'string' && path.startsWith('/geoSpatialDetail/')) {
    const zoneTitle = String(route.query.zoneTitle || '').trim();
    router.push(zoneTitle ? { path, query: { zoneTitle } } : path);
    return;
  }
  router.push(path);
};

const isApprovalMode = (mode: string) => ['approve', 'approval', 'audit'].includes(mode);

const orderAuditTitleMap: Record<string, string> = {
  serviceFee: '服务费调整审核',
  '服务费调整审批': '服务费调整审核',
  contract: '合同审核',
  '合同审批': '合同审核',
  paymentVoucher: '付款凭证审核',
  '付款凭证审批': '付款凭证审核'
};

const demandAuditTitleMap: Record<string, string> = {
  common: '需求发布审核',
  down: '下架审核',
  up: '需求上架审核',
  evaluate: '响应方案审核'
};

const formatDemandAuditTitle = (label: string | undefined, mode: 'detail' | 'audit') => {
  if (!label) return mode === 'audit' ? '审核' : '详情';
  if (mode === 'audit') return label.replace(/详情$/, '审核');
  return label.replace(/审核$/, '详情');
};

// 新增方法：判断是否是审核/审批模式，替换末尾标题
const getFinalTitle = (originTitle: string | undefined, index: number) => {
  if (index !== levelList.value.length - 1 || !originTitle) return originTitle;

  const mode = String(route.query.mode ?? '');
  const currentMeta = levelList.value[index]?.meta;

  if (isApprovalMode(mode)) {
    // 订单审核详情按审批类型显示对应的审核名称。
    if (route.name === 'dataTradeAuditDetail') {
      const auditType = String(route.query.auditType ?? '');
      return orderAuditTitleMap[auditType] || originTitle.replace(/(详情|详细信息)$/, '审核');
    }
    if (route.name === 'DataTradeDemandAuditDetail') {
      const auditType = String(route.query.auditType ?? '');
      return formatDemandAuditTitle(demandAuditTitleMap[auditType] || originTitle, 'audit');
    }
    if (currentMeta?.approvalTitle) {
      return currentMeta.approvalTitle as string;
    }
    return originTitle.replace(/(详情|详细信息)$/, '审核');
  }
  if (route.name === 'DataTradeDemandAuditDetail') {
    const auditType = String(route.query.auditType ?? '');
    return formatDemandAuditTitle(demandAuditTitleMap[auditType] || originTitle, 'detail');
  }
  if (mode === 'edit') {
    if (/^新建/.test(originTitle)) {
      return originTitle.replace(/^新建/, '编辑');
    }
    return originTitle.replace(/(详情|详细信息)$/, '编辑');
  }
  return originTitle;
};

watchEffect(() => {
  if (route.path.startsWith('/redirect/')) return;
  getBreadcrumb();
});

onMounted(() => {
  getBreadcrumb();
});
</script>

<style lang="scss" scoped>
.app-breadcrumb.el-breadcrumb {
  display: inline-block;
  font-size: 14px;
  margin: 0;
  margin-top: 6px;

  .no-redirect {
    font-family:
      Alibaba PuHuiTi 3,
      Alibaba PuHuiTi 30;
    font-weight: normal;
    font-size: 14px;
    color: #999999;
    line-height: 21px;
    text-align: left;
    font-style: normal;
    text-transform: none;
    cursor: text;
  }

  .no-redirect.is-last {
    color: #333333;
  }
}
a {
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 14px;
  color: #999999;
  line-height: 21px;
  text-align: left;
  font-style: normal;
  text-transform: none;
  cursor: pointer;
}
.line {
  margin: 0 5px;
  font-weight: 600;
}
</style>
