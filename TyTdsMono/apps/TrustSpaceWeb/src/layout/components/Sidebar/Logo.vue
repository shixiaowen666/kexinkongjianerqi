<template>
  <div class="sidebar-logo-container" :class="{ collapse: collapse }">
    <transition mode="out-in">
      <div v-if="collapse" key="collapse" class="sidebar-logo-content is-collapsed">
        <hamburger class="sidebar-fold" :is-active="false" @toggle-click="toggleSideBar" />
      </div>
      <div v-else key="expand" class="sidebar-logo-content">
        <h1 class="sidebar-title">{{ title }}</h1>
        <hamburger class="sidebar-fold" :is-active="true" @toggle-click="toggleSideBar" />
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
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

const title = import.meta.env.VITE_APP_LOGO_TITLE;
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
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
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

    &.is-collapsed :deep(.sidebar-fold .hamburger) {
      margin-right: 0;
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
</style>
