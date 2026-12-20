<!--
  标题：      Breadcrumb/index.vue
  功能：      管理端顶部面包屑导航（行业空间端 / 生态管理端共用）
  说明：      按 route.matched 渲染；末级支持 query.mode（audit/approve → 「审核」、edit → 「编辑」）切换标题；
              中间级优先回跳 meta.activeMenu / query.activeMenu，再回跳 redirect，再回跳 path。
              样式规格沿用一期 DataTradePlatform（14px，末级 #999，可点级 #333）。
  当前版本：   2.0
  创建信息：   移植自一期 DataTradePlatform，去除专区/订单/需求等一期业务特判
  修改记录：
    - 2026-12-11：二期初始化（AI研发）
-->
<template>
  <el-breadcrumb class="app-breadcrumb" separator="/">
    <el-breadcrumb-item v-for="(item, index) in levelList" :key="item.path">
      <span v-if="isBreadcrumbStatic(item, index)" class="no-redirect" :class="{ 'is-last': levelList.length > 1 && index === levelList.length - 1 }">
        {{ getFinalTitle(item.meta?.title as string | undefined, index) }}
      </span>
      <a v-else @click.prevent="handleLink(item, index)">{{ item.meta?.title }}</a>
    </el-breadcrumb-item>
  </el-breadcrumb>
</template>

<script setup lang="ts">
import { shallowRef, watchEffect, onMounted } from 'vue';
import { useRoute, useRouter, type RouteLocationMatched } from 'vue-router';

const route = useRoute();
const router = useRouter();
type BreadcrumbItem = RouteLocationMatched;
// shallowRef：避免 ref 深层解包改变 RouteLocationMatched 类型
const levelList = shallowRef<BreadcrumbItem[]>([]);

const isRedirectPlaceholder = (redirect: unknown) => redirect === 'noRedirect' || redirect === 'noredirect';

const isBreadcrumbStatic = (item: BreadcrumbItem, index: number) => {
  if (index === levelList.value.length - 1) return true;
  if (isRedirectPlaceholder(item.redirect) && !item.meta?.activeMenu) return true;
  return false;
};

const getBreadcrumb = () => {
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
  router.push(path);
};

const isApprovalMode = (mode: string) => ['approve', 'approval', 'audit'].includes(mode);

/** 末级标题：按 query.mode 切换「详情 → 审核 / 编辑」，或使用 meta.approvalTitle */
const getFinalTitle = (originTitle: string | undefined, index: number) => {
  if (index !== levelList.value.length - 1 || !originTitle) return originTitle;
  const mode = String(route.query.mode ?? '');
  const currentMeta = levelList.value[index]?.meta;
  if (isApprovalMode(mode)) {
    if (currentMeta?.approvalTitle) return currentMeta.approvalTitle as string;
    return originTitle.replace(/(详情|详细信息)$/, '审核');
  }
  if (mode === 'edit') {
    if (/^新建/.test(originTitle)) return originTitle.replace(/^新建/, '编辑');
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
    font-weight: normal;
    font-size: 14px;
    color: #999999;
    line-height: 21px;
    cursor: text;
    &.is-last {
      color: #333333;
    }
  }

  a {
    font-weight: normal;
    font-size: 14px;
    color: #999999;
    line-height: 21px;
    &:hover {
      color: var(--el-color-primary);
    }
  }
}
</style>
