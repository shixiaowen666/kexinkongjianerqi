<!--
  标题：         Logo.vue
  功能：         管理端侧栏顶部品牌块：图标 + 端名（行业空间运营平台 / 业务管理系统）+ 副标题「可信数据空间 · 二期」
  说明：         阶段 2 改版（2026-12-13）：按墨刀稿 58px 深色品牌块（#263445），折叠时仅保留图标；
                 折叠/展开切换按钮移至顶栏（Navbar）左侧。
  当前版本：     3.0
  修改记录：
    - 2026-12-11：二期初始化（AI研发）
    - 2026-12-13：阶段 2 UI 改版（架构师）
-->
<template>
  <div class="sidebar-logo-container" :class="{ collapse: collapse }">
    <div class="sidebar-brand">
      <span class="sidebar-brand__icon"><svg-icon icon-class="component" /></span>
      <div v-if="!collapse" class="sidebar-brand__text">
        <div class="sidebar-brand__title">{{ brand }}</div>
        <div class="sidebar-brand__sub">可信数据空间 · 二期</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { resolveAdminEnd } from '@/utils/trustspace/adminEnd';

defineProps({
  collapse: {
    type: Boolean,
    required: true
  }
});

const route = useRoute();
const brand = computed(() => resolveAdminEnd(route.path)?.brand || import.meta.env.VITE_APP_LOGO_TITLE);
</script>

<style lang="scss" scoped>
.sidebar-logo-container {
  height: var(--sidebar-logo-height, 58px);
  background: var(--sidebar-brand-bg, #263445);
  display: flex;
  align-items: center;
  padding: 0 14px;
  box-sizing: border-box;
  overflow: hidden;
  user-select: none;
  &.collapse {
    padding: 0;
    justify-content: center;
  }
}
.sidebar-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  &__icon {
    width: 30px;
    height: 30px;
    border-radius: 6px;
    background: var(--el-color-primary);
    color: #fff;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    .svg-icon {
      width: 16px;
      height: 16px;
      fill: currentColor;
    }
  }
  &__text {
    min-width: 0;
  }
  &__title {
    font-size: 14px;
    font-weight: 600;
    color: var(--sidebar-logo-title, #fff);
    line-height: 18px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  &__sub {
    font-size: 11px;
    color: var(--sidebar-group-text, #8391a5);
    line-height: 14px;
    margin-top: 2px;
    white-space: nowrap;
  }
}
</style>
