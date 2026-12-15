<!--
  标题：         Logo.vue
  功能：         数据交易平台侧边栏 Logo 与按角色展示的身份标题
  说明：         标题按角色计算，买卖双方共有身份（BuyerUser + MerchantUser）展示「数据交易平台」
  当前版本：     1.0
  开发信息：     身份标题展示
  修改记录：
  修改人：       yaolei
    -  2026-11-25：买卖双方共有身份（BuyerUser + MerchantUser）展示「数据交易平台」；标题改为按角色计算并去重
-->
<template>
  <div class="sidebar-logo-container" :class="{ collapse: collapse }">
    <transition mode="out-in">
      <div v-if="collapse" key="collapse" class="sidebar-logo-content is-collapsed">
        <hamburger class="sidebar-fold" :is-active="false" @toggle-click="toggleSideBar" />
      </div>
      <div v-else key="expand" class="sidebar-logo-content">
        <div v-for="(title, index) in sidebarTitles" :key="index" class="sidebar-title">{{ title }}</div>
        <hamburger class="sidebar-fold" :is-active="true" @toggle-click="toggleSideBar" />
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useUserStore } from '@/store/modules/user';
import { useAppStore } from '@/store/modules/app';
defineProps({
  collapse: {
    type: Boolean,
    required: true
  }
});

const appStore = useAppStore();
const toggleSideBar = () => {
  appStore.toggleSideBar(false);
};

// const title = import.meta.env.VITE_APP_LOGO_TITLE;
const userStore = useUserStore();
const roles = userStore.roles;
console.log('roles', roles);

/**
 * 菜单上方身份标题（按角色计算）
 * - 买卖双方共有身份（同时含 BuyerUser 与 MerchantUser）→「数据交易平台」
 * - 单独买方 →「买方（使用方）中心」；卖方/居间方 →「卖方（提供方）中心」
 * - PlatformAdmin →「交易后台管理」；superadmin →「数据交易平台」
 * - 命中多条时堆叠展示；文案去重
 */
const sidebarTitles = computed(() => {
  const titles: string[] = [];
  if (roles.includes('PlatformAdmin')) titles.push('交易后台管理');

  if (roles.includes('BuyerUser') && roles.includes('MerchantUser')) {
    titles.push('数据交易平台');
  } else {
    if (roles.includes('BuyerUser')) titles.push('买方（使用方）中心');
    if (roles.includes('MerchantUser') || roles.includes('Macilitator')) titles.push('卖方（提供方）中心');
  }

  if (roles.includes('superadmin')) titles.push('数据交易平台');

  return [...new Set(titles)];
});
</script>

<style lang="scss" scoped>
.sidebarLogoFade-enter-active {
  transition: opacity 1.5s;
}

.sidebarLogoFade-enter,
.sidebarLogoFade-leave-to {
  opacity: 0;
}

.sidebar-logo-container {
  position: relative;
  height: var(--sidebar-logo-height, 40px);
  background: var(--sidebar-bg);
  overflow: hidden;
  display: flex;
  align-items: center;
  padding: 0 16px 4px;
  box-sizing: border-box;

  & .sidebar-logo-content {
    display: flex;
    align-items: center;
    height: 100%;
    width: 100%;
    cursor: default;
    user-select: none;

    & .sidebar-logo {
      width: 32px;
      height: 32px;
      margin-right: 12px;
      flex-shrink: 0;
    }

    & .sidebar-title {
      font-family: var(--app-font-family);
      font-size: 18px;
      color: #262626;
      line-height: 27px;
      text-align: left;
      font-style: normal;
      text-transform: none;
      cursor: pointer;
      flex-shrink: 0;
      white-space: nowrap;
    }

    &.is-collapsed {
      justify-content: center;
    }

    :deep(.sidebar-fold.hamburger-wrap) {
      margin-left: auto;
      flex-shrink: 0;
      padding: 0 0 0 8px;
      cursor: pointer;
    }

    &.is-collapsed :deep(.sidebar-fold.hamburger-wrap) {
      padding: 0;
      margin-left: 13px;
    }
  }

  &.collapse {
    padding-right: 0;
    padding-left: 0;
    justify-content: center;

    .sidebar-logo {
      margin-right: 0px;
    }
  }
}
.changeIcon {
  width: 16px;
  height: 16px;
  margin-left: 12px;
  cursor: pointer;
}
</style>
