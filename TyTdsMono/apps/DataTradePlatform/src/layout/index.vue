<template>
  <div :class="classObj" class="app-wrapper" :style="{ '--current-color': theme }">
    <div v-if="device === 'mobile' && sidebar.opened" class="drawer-bg" @click="handleClickOutside" />
    <div v-if="!isFullscreenRoute" :class="{ 'fixed-header': fixedHeader }" class="layout-header">
      <navbar @set-layout="setLayout" />
    </div>
    <side-bar v-if="showAppSidebar && !isFullscreenRoute" />
    <div
      :class="{
        hasTagsView: needTagsView && !isFullscreenRoute,
        sidebarHide: !showAppSidebar || isFullscreenRoute,
        hasFixedHeader: fixedHeader && !isFullscreenRoute,
        fullscreen: isFullscreenRoute
      }"
      class="main-container"
    >
      <div v-if="showBreadcrumb && !isFullscreenRoute" class="breadcrumb-bar">
        <breadcrumb />
      </div>
      <tags-view v-if="needTagsView && !isFullscreenRoute" />
      <app-main />
      <settings v-if="!isFullscreenRoute" ref="settingRef" />
    </div>
  </div>
</template>

<script setup lang="ts">
import SideBar from './components/Sidebar/index.vue';
import Breadcrumb from '@/components/Breadcrumb/index.vue';
import { AppMain, Navbar, Settings, TagsView } from './components';
import { useAppStore } from '@/store/modules/app';
import { useSettingsStore } from '@/store/modules/settings';
import { NavTypeEnum } from '@/enums/NavTypeEnum';
import { initWebSocket } from '@/utils/websocket';
import { initSSE, closeSSE } from '@/utils/sse';
import { isAccountVerificationRoute } from '@/utils/subjectIdentity';

const route = useRoute();
const settingsStore = useSettingsStore();
const theme = computed(() => settingsStore.theme);
const sidebar = computed(() => useAppStore().sidebar);
const device = computed(() => useAppStore().device);
const needTagsView = computed(() => settingsStore.tagsView);
const fixedHeader = computed(() => settingsStore.fixedHeader);
const layout = computed(() => settingsStore.navType);
const isFullscreenRoute = computed(() => route.meta.fullscreen === true);
const showBreadcrumb = computed(() => layout.value === NavTypeEnum.LEFT && !isAccountVerificationRoute(route.path));

/** 认证页强制隐藏侧栏，不受 Settings/TopNav 中 toggleSideBarHide 影响 */
const hideVerificationSidebar = computed(() => isAccountVerificationRoute(route.path));

const showAppSidebar = computed(() => {
  if (hideVerificationSidebar.value) return false;
  if (sidebar.value.hide) return false;
  return layout.value === NavTypeEnum.LEFT || layout.value === NavTypeEnum.MIX;
});

watch(
  () => route.path,
  (path) => {
    useAppStore().toggleSideBarHide(isAccountVerificationRoute(path));
  },
  { immediate: true }
);

const classObj = computed(() => ({
  hideSidebar: !sidebar.value.opened,
  openSidebar: sidebar.value.opened,
  withoutAnimation: sidebar.value.withoutAnimation,
  mobile: device.value === 'mobile'
}));

const { width } = useWindowSize();
const WIDTH = 992; // refer to Bootstrap's responsive design

watchEffect(() => {
  if (device.value === 'mobile') {
    useAppStore().closeSideBar({ withoutAnimation: false });
  }
  if (width.value - 1 < WIDTH) {
    useAppStore().toggleDevice('mobile');
    useAppStore().closeSideBar({ withoutAnimation: true });
  } else {
    useAppStore().toggleDevice('desktop');
  }
});

const settingRef = ref<InstanceType<typeof Settings>>();

onMounted(() => {
  const protocol = window.location.protocol === 'https:' ? 'wss://' : 'ws://';
  initWebSocket(protocol + window.location.host + import.meta.env.VITE_APP_BASE_API + '/resource/websocket');
});

onMounted(() => {
  // 站内信实时推送（默认走 SSE，websocket 开关见 .env）
  initSSE();
});

onBeforeUnmount(() => {
  closeSSE();
});

const handleClickOutside = () => {
  useAppStore().closeSideBar({ withoutAnimation: false });
};

const setLayout = () => {
  settingRef.value?.openSetting();
};
</script>

<style lang="scss" scoped>
@use '@/assets/styles/mixin.scss';

.app-wrapper {
  @include mixin.clearfix;
  position: relative;
  height: 100vh;
  width: 100%;
  overflow: hidden;

  &.mobile.openSidebar {
    position: fixed;
    top: 0;
  }
}

.drawer-bg {
  background: #000;
  opacity: 0.3;
  width: 100%;
  top: 0;
  height: 100%;
  position: absolute;
  z-index: 999;
}

.layout-header {
  width: 100%;
  z-index: 1002;
}

.fixed-header {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  background: var(--fixed-header-bg);
  box-shadow: none;
}

.main-container {
  height: 100%;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
}

.main-container.hasFixedHeader {
  padding-top: var(--header-height, 50px);
}

.breadcrumb-bar {
  padding: 4px 16px 2px;
  background: transparent;
}
</style>
