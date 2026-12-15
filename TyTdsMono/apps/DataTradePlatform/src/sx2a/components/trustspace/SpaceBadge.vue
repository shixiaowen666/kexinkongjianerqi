<!--
  标题：      components/trustspace/SpaceBadge.vue
  功能：      行业空间端页头「当前空间」徽标（主题色圆点 + 空间名），统一替代各页内联的 <span class="ts-tag"><span class="dotc" …/>name</span>
  说明：      R9 UA-07：所有带空间上下文的页面在 .ts-page-head__extra 首位放同一个徽标；无当前空间（管理员未选）时不渲染。
              只读展示，不含切换逻辑（切换在 Navbar 空间选择器）。
  当前版本：   1.0
  创建信息：   AI研发（架构师） 2026-12-14
  修改记录：   -
-->
<template>
  <span v-if="space" class="ts-tag space-badge" :title="`当前空间：${space.spaceName}`">
    <span class="dotc mr-1" :style="{ background: space.themeColor || industryOf(space.industryCode)?.color }" />{{ space.spaceName }}
  </span>
</template>

<script setup lang="ts">
import { industryOf } from '@sx2a/enums/trustspace';
import { useSx2aSpaceStore as useSpaceStore } from '@sx2a/store/space';

const spaceStore = useSpaceStore();
const space = computed(() => spaceStore.currentSpace);
</script>
