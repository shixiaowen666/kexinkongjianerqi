<template>
  <section class="app-main">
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

onMounted(() => {
  addIframe();
});

watchEffect(() => {
  addIframe();
});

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
}
</style>
<style lang="scss">
// R8-A（UA-02，2026-12-14）：列表页「主区域不滚、表格内滚」改为 **显式 opt-in**。
// 旧规则 `:has(.table-card .el-table)` 把所有含表格的页面（看板 / 运营中心 / 多卡分析页）都判成单表列表页并 overflow:hidden，
// 导致页面不能滚动、底部内容与分页被裁（S-P05 / S-P21 / S-P23 / E-P06 / E-P07 / E-P13 等 7 页实证）。
// 现在：默认所有页面在 .app-main 内自然滚动（table-card 高度随内容，分页紧贴表格，底部说明条可见）；
// 只有根节点带 `.ts-page--list-scroll` 的页面才启用内滚。`.ts-page--free` 保留为显式退出（兼容 W7 P16）。
.app-main:has(.ts-page--list-scroll):not(:has(.left-tree-card)):not(:has(.ts-page--free)) {
  overflow: hidden;

  > *:first-child {
    height: 100%;
    display: flex;
    flex-direction: column;
    min-height: 0;
    box-sizing: border-box;
  }

  .query-card,
  .table-top-bar,
  .table-header {
    flex-shrink: 0;
  }

  .page-data-table {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .table-card:has(.el-table) {
    flex: 1;
    min-height: 0;
    height: auto !important;
    display: flex;
    flex-direction: column;
    overflow: hidden;

    > .el-card__body {
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .el-table {
      flex: 1;
      min-height: 0;
      overflow: hidden;

      .el-table__inner-wrapper {
        height: 100% !important;
        display: flex;
        flex-direction: column;
      }

      .el-table__body-wrapper {
        flex: 1;
        min-height: 0;
        overflow-y: auto;
      }
    }

    .pagination-container {
      flex-shrink: 0;
    }
  }
}

// 详情页：主区域不滚动，内容区内滚 + 底栏固定
.app-main:has(.detail-page-layout) {
  overflow: hidden;

  > *:first-child {
    height: 100%;
    min-height: 0;
    box-sizing: border-box;
  }
}

// 左侧行业树 + 右侧列表
.app-main:has(.left-tree-card),
.app-main:has(.industry-category-sidebar) {
  overflow: hidden;

  > *:first-child {
    height: 100%;
    min-height: 0;
    box-sizing: border-box;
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
