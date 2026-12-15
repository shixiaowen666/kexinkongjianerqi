<template>
  <div :class="['sidebar-container', sideTheme, { 'has-logo': showSidebarLogo }]">
    <logo v-if="showSidebarLogo" :collapse="isCollapse" />
    <el-scrollbar wrap-class="scrollbar-wrapper">
      <transition mode="out-in">
        <el-menu
          :default-active="activeMenu"
          :collapse="isCollapse"
          background-color="transparent"
          :text-color="'var(--sidebar-text)'"
          :unique-opened="true"
          :active-text-color="'var(--menu-active-text)'"
          :collapse-transition="false"
          :popper-offset="12"
          mode="vertical"
        >
          <template v-for="(node, index) in menuNodes" :key="index">
            <li v-if="node.title" v-show="!isCollapse" class="menu-side-group-title">{{ node.title }}</li>
            <sidebar-item v-else-if="node.route" :item="node.route" :base-path="node.route.path" />
          </template>
        </el-menu>
      </transition>
    </el-scrollbar>
  </div>
</template>

<script setup lang="ts">
import Logo from './Logo.vue';
import SidebarItem from './SidebarItem.vue';
import { useAppStore } from '@/store/modules/app';
import { useSettingsStore } from '@/store/modules/settings';
import { usePermissionStore } from '@/store/modules/permission';
import { useUserStore } from '@/store/modules/user';
import { NavTypeEnum } from '@/enums/NavTypeEnum';
import { RouteRecordRaw } from 'vue-router';

const route = useRoute();
const appStore = useAppStore();
const settingsStore = useSettingsStore();
const permissionStore = usePermissionStore();
const userStore = useUserStore();
const sidebarRouters = computed<RouteRecordRaw[]>(() => permissionStore.getSidebarRoutes());

// 同时有买卖双方角色时启用分组 UI
const isDualTradeRole = computed(() => {
  const roles = userStore.roles || [];
  return roles.includes('BuyerUser') && (roles.includes('MerchantUser') || roles.includes('Macilitator'));
});

/** 双角色时置顶：我的身份、经办人管理，不进入使用方/提供方分组 */
const pinnedMenuKind = (route: RouteRecordRaw): 'handler' | 'identity' | '' => {
  const path = (route.path || '').replace(/^\//, '').toLowerCase();
  if (path === 'userhandler' || path.startsWith('userhandler/')) return 'handler';
  if (path === 'usermyidentity' || path.startsWith('usermyidentity/')) return 'identity';
  const titles = [route.meta?.title, ...(route.children || []).map((child) => child.meta?.title)]
    .filter((title) => title != null)
    .map((title) => String(title));
  if (titles.includes('经办人管理')) return 'handler';
  if (titles.includes('我的身份')) return 'identity';
  return '';
};

const PINNED_MENU_ORDER: Array<'handler' | 'identity'> = ['identity', 'handler'];

// 双角色时我的身份、经办人管理在分组标题之上，其余按使用方/提供方分组
const menuNodes = computed(() => {
  type Node = { title?: string; route?: RouteRecordRaw };
  const routes = sidebarRouters.value;
  if (!isDualTradeRole.value) return routes.map((r) => ({ route: r }));

  const visible = routes.filter((r) => !r.hidden);
  const pinned = visible
    .filter((r) => pinnedMenuKind(r))
    .sort(
      (a, b) =>
        PINNED_MENU_ORDER.indexOf(pinnedMenuKind(a) as 'handler' | 'identity') -
        PINNED_MENU_ORDER.indexOf(pinnedMenuKind(b) as 'handler' | 'identity')
    );
  const rest = visible.filter((r) => !pinnedMenuKind(r));
  const side = (r: RouteRecordRaw) => (r.meta as { menuSide?: string })?.menuSide;
  const nodes: Node[] = pinned.map((r) => ({ route: r }));
  const pushGroup = (title: string, list: RouteRecordRaw[]) => {
    if (!list.length) return;
    nodes.push({ title });
    list.forEach((r) => nodes.push({ route: r }));
  };
  pushGroup(
    '使用方中心',
    rest.filter((r) => side(r) === 'buyer')
  );
  pushGroup(
    '提供方中心',
    rest.filter((r) => side(r) === 'merchant')
  );
  rest.filter((r) => side(r) !== 'buyer' && side(r) !== 'merchant').forEach((r) => nodes.push({ route: r }));
  return nodes;
});

const showLogo = computed(() => settingsStore.sidebarLogo);
const showSidebarLogo = computed(() => {
  // 双角色也展示顶部 Logo，由 Logo.vue 按角色显示「数据交易平台」身份标题，不再隐藏
  if (!showLogo.value) return false;
  return settingsStore.navType === NavTypeEnum.LEFT || settingsStore.navType === NavTypeEnum.MIX;
});
const sideTheme = computed(() => settingsStore.sideTheme);
const isCollapse = computed(() => !appStore.sidebar.opened);

const activeMenu = computed(() => {
  const { meta, path, query } = route;
  if (typeof query.activeMenu === 'string') {
    return query.activeMenu;
  }
  if (meta.activeMenu) {
    return meta.activeMenu;
  }
  return path;
});
</script>

<style lang="scss" scoped>
.menu-side-group-title {
  list-style: none;
  padding: 12px 16px 4px;
  margin: 0;
  font-size: 12px;
  line-height: 20px;
  color: #8c8c8c;
  cursor: default;
  user-select: none;
}
</style>
