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

// R8-B（UA-38）：开发向「设计说明」条（.ts-tip-bar--dev）默认隐藏；需要时 .env 设 VITE_SHOW_DESIGN_NOTE=true
document.body.dataset.designNote = import.meta.env.VITE_SHOW_DESIGN_NOTE === 'true' ? 'on' : 'off';

onMounted(() => {
  nextTick(() => {
    handleThemeStyle(settingsStore.theme);
  });
});
</script>

