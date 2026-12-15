<!--
  标题：         layout/index.vue
  功能：         管理端主布局（行业空间端 / 生态管理端共用）：深色通栏左侧栏 + 58px 白色顶栏 + 内容区
  说明：         阶段 2 改版（2026-12-13，墨刀稿）：侧栏自顶到底 215px（折叠 56px）；顶栏位于侧栏右侧、固定 58px，
                 面包屑并入顶栏（见 Navbar.vue）；meta.fullscreen=true 的路由隐藏顶栏/侧栏。
  当前版本：     3.0
  创建信息：     移植自一期 DataTradePlatform/layout/index.vue，去除身份认证路由特判与 websocket 初始化
  修改记录：
    - 2026-12-11：二期初始化（AI研发）
    - 2026-12-13：阶段 2 UI 改版：侧栏通栏、顶栏右置、移除独立面包屑条（架构师）
-->
<template>
  <div :class="classObj" class="app-wrapper" :style="{ '--current-color': theme }">
    <div v-if="device === 'mobile' && sidebar.opened" class="drawer-bg" @click="handleClickOutside" />
    <side-bar v-if="showAppSidebar && !isFullscreenRoute" />
    <div v-if="!isFullscreenRoute" :class="{ 'fixed-header': fixedHeader, sidebarHide: !showAppSidebar }" class="layout-header">
      <navbar @set-layout="setLayout" />
    </div>
    <div
      :class="{
        hasTagsView: needTagsView && !isFullscreenRoute,
        sidebarHide: !showAppSidebar || isFullscreenRoute,
        hasFixedHeader: fixedHeader && !isFullscreenRoute,
        fullscreen: isFullscreenRoute
      }"
      class="main-container"
    >
      <tags-view v-if="needTagsView && !isFullscreenRoute" />
      <app-main />
      <settings v-if="!isFullscreenRoute" ref="settingRef" />
    </div>
  </div>
</template>

<script setup lang="ts">
import SideBar from './components/Sidebar/index.vue';
import { AppMain, Navbar, Settings, TagsView } from './components';
import { useAppStore } from '@/store/modules/app';
import { useSettingsStore } from '@/store/modules/settings';
import { NavTypeEnum } from '@/enums/NavTypeEnum';
import { initSSE, closeSSE } from '@/utils/sse';

const route = useRoute();
const settingsStore = useSettingsStore();
const theme = computed(() => settingsStore.theme);
const sidebar = computed(() => useAppStore().sidebar);
const device = computed(() => useAppStore().device);
const needTagsView = computed(() => settingsStore.tagsView);
const fixedHeader = computed(() => settingsStore.fixedHeader);
const layout = computed(() => settingsStore.navType);
const isFullscreenRoute = computed(() => route.meta.fullscreen === true);

const showAppSidebar = computed(() => {
  if (sidebar.value.hide) return false;
  return layout.value === NavTypeEnum.LEFT || layout.value === NavTypeEnum.MIX;
});

const classObj = computed(() => ({
  hideSidebar: !sidebar.value.opened,
  openSidebar: sidebar.value.opened,
  withoutAnimation: sidebar.value.withoutAnimation,
  mobile: device.value === 'mobile'
}));

const { width } = useWindowSize();
const WIDTH = 992;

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
  // 站内信实时推送（SSE，开关见 .env VITE_APP_SSE）
  initSSE(import.meta.env.VITE_APP_BASE_API + '/resource/sse');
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

// 顶栏：位于侧栏右侧，宽度随侧栏折叠联动（margin-left/left 由 sidebar.scss 中的 #app 规则统一控制）
.layout-header {
  z-index: 1002;
}

.fixed-header {
  position: fixed;
  top: 0;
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
  padding-top: var(--header-height, 58px);
}
</style>
