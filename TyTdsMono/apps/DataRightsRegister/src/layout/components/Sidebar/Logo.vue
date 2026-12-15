<!--
  标题：      Logo.vue
  功能：      顶栏 Logo 占位（顶部导航布局使用）
  说明：      侧栏不再展示「数据产权登记用户 / 超管 / 系统」等身份文案
  当前版本：   1.1
  开发信息：   Created by 杨一良 2026-10-13
  修改记录：
    -  2026-10-13：去掉左上角角色身份词
    -  2026-10-19：侧栏标题改为「数据产权登记」，样式对齐基础支撑平台
-->
<template>
  <div class="sidebar-logo-container" :class="{ collapse: collapse }">
    <transition mode="out-in">
      <div v-if="collapse" key="collapse" class="sidebar-logo-content is-collapsed">
        <hamburger class="sidebar-fold" :is-active="false" @toggle-click="toggleSideBar" />
      </div>
      <div v-else key="expand" class="sidebar-logo-content">
        <h1 class="sidebar-title">数据产权登记</h1>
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
</script>

<style lang="scss" scoped>
.sidebar-logo-container {
  position: relative;
  height: var(--sidebar-logo-height, 40px);
  background: var(--sidebar-bg);
  overflow: hidden;
  display: flex;
  align-items: center;
  padding: 0 16px 4px;
  box-sizing: border-box;

  .sidebar-logo-content {
    display: flex;
    align-items: center;
    height: 100%;
    width: 100%;
    cursor: default;
    user-select: none;
  }

  .sidebar-title {
    margin: 0;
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

  :deep(.sidebar-fold.hamburger-wrap) {
    margin-left: auto;
    flex-shrink: 0;
    padding: 0 0 0 8px;
    cursor: pointer;
  }

  .is-collapsed {
    justify-content: center;
  }

  &.collapse {
    padding-right: 0;
    padding-left: 0;
    justify-content: center;

    :deep(.sidebar-fold.hamburger-wrap) {
      padding: 0;
      margin-left: 13px;
    }

    :deep(.sidebar-fold .hamburger) {
      margin-right: 0;
    }
  }
}
</style>
