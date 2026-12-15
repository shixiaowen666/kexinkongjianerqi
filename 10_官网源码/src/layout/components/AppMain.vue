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
// 标准列表页（上查询 + 下表格）：主区域不滚动，表格区内滚
// 阶段 C：仅当 .table-card 内确实有 el-table 时生效（W5 看板 / W6 规模卡等非表格内容卡不再被压成 32px）
.app-main:has(.table-card .el-table):not(:has(.left-tree-card)) {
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
