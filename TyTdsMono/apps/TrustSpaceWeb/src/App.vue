<template>
  <el-config-provider :locale="appStore.locale" :size="appStore.size">
    <router-view />
  </el-config-provider>
</template>

<script setup lang="ts">
import { useSettingsStore } from '@/store/modules/settings';
import { handleThemeStyle } from '@/utils/theme';
import { useAppStore } from '@/store/modules/app';

const appStore = useAppStore();
const settingsStore = useSettingsStore();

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
