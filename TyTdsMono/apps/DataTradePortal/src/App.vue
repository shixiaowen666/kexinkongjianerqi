<!--
  标题：      App.vue
  功能：
  说明：
  当前版本：   1.0
  开发信息：   Created by xxx 2026-06-08
  修改记录：
  修改人：        XXX
    -  2026-06-08：[修改内容]
    - [可继续添加多条记录]
-->
<template>
  <el-config-provider :locale="appStore.locale" :size="appStore.size">
    <router-view />
    <FloatingCart v-if="showFloatingCart" />
  </el-config-provider>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useSettingsStore } from '@/store/modules/settings';
import { handleThemeStyle } from '@/utils/theme';
import { useAppStore } from '@/store/modules/app';
import FloatingCart from '@/components/FloatingCart/index.vue';

const appStore = useAppStore();
const settingsStore = useSettingsStore();
const route = useRoute();

const hiddenCartPaths = ['/login', '/register'];
const showFloatingCart = computed(() => !hiddenCartPaths.includes(route.path));

// Sync sidebar theme class to <html> so CSS variables apply globally (incl. teleported menus)
watchEffect(() => {
  const el = document.documentElement;
  el.classList.remove('theme-light', 'theme-dark');
  el.classList.add(settingsStore.sideTheme);
});

onMounted(() => {
  nextTick(() => {
    handleThemeStyle(settingsStore.theme);
  });
});
</script>

