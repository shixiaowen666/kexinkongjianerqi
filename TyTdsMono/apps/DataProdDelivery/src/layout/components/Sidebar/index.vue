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
          <sidebar-item v-for="(r, index) in sidebarRouters" :key="r.path + index" :item="r" :base-path="r.path" />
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
import { NavTypeEnum } from '@/enums/NavTypeEnum';
import { RouteRecordRaw } from 'vue-router';

const route = useRoute();
const appStore = useAppStore();
const settingsStore = useSettingsStore();
const permissionStore = usePermissionStore();
const sidebarRouters = computed<RouteRecordRaw[]>(() => permissionStore.getSidebarRoutes());
const showLogo = computed(() => settingsStore.sidebarLogo);
const showSidebarLogo = computed(() => {
  if (!showLogo.value) return false;
  return settingsStore.navType === NavTypeEnum.LEFT || settingsStore.navType === NavTypeEnum.MIX;
});
const sideTheme = computed(() => settingsStore.sideTheme);
const isCollapse = computed(() => !appStore.sidebar.opened);

const activeMenu = computed(() => {
  const { meta, path } = route;
  // activeMenu 支持函数形式：共用详情页按跳转来源动态高亮对应菜单
  if (typeof meta.activeMenu === 'function') {
    return meta.activeMenu(route);
  }
  if (meta.activeMenu) {
    return meta.activeMenu;
  }
  return path;
});
</script>
