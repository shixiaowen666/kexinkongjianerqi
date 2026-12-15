<template>
  <section ref="appMainRef" class="app-main">
    <router-view v-slot="{ Component, route }">
      <keep-alive :include="tagsViewStore.cachedViews">
        <component :is="Component" v-if="!route.meta.link" :key="route.path" />
      </keep-alive>
    </router-view>
    <iframe-toggle />
  </section>
</template>

<script setup name="AppMain" lang="ts">
import { useTagsViewStore } from '@/store/modules/tagsView';

import IframeToggle from './IframeToggle/index.vue';
const route = useRoute();
const tagsViewStore = useTagsViewStore();
const appMainRef = ref<HTMLElement>();

onMounted(() => {
  addIframe();
});

watchEffect(() => {
  addIframe();
});

/** 实际滚动在 .app-main，路由 scrollBehavior 只滚 window，切页需手动回顶 */
watch(
  () => route.fullPath,
  () => {
    nextTick(() => {
      if (appMainRef.value) {
        appMainRef.value.scrollTop = 0;
      }
    });
  }
);

function addIframe() {
  if (route.meta.link) {
    useTagsViewStore().addIframeView(route);
  }
}
</script>

<style lang="scss" scoped>
.app-main {
  flex: 1;
  min-height: 0;
  width: 100%;
  position: relative;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  // background-color: var(--app-main-bg);
}
</style>
<style lang="scss">
// 列表页：主区域不滚动，表格区内滚（布局细节见 index.scss .list-page）
.app-main:has(.list-page),
.app-main:has(.table-card) {
  overflow: hidden;

  > *:first-child {
    height: 100%;
    display: flex;
    flex-direction: column;
    min-height: 0;
    box-sizing: border-box;
  }
}

// 详情页：上方滚动，底栏固定
.app-main:has(.detail-page-layout) {
  overflow: hidden;

  > *:first-child {
    height: 100%;
    min-height: 0;
  }
}

::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

::-webkit-scrollbar-track {
  background-color: var(--el-fill-color-lighter);
}

::-webkit-scrollbar-thumb {
  background-color: var(--el-text-color-placeholder);
  border-radius: 999px;
}
</style>
