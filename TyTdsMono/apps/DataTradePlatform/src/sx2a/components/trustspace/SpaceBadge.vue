<!--
  标题：      components/trustspace/SpaceBadge.vue
  功能：      行业空间端页头「当前空间」切换下拉（主题色圆点 + 空间名）
  说明：      所有带空间上下文的页面在页头左侧放置同一个空间选择器；
              管理员可选择全部空间，切换后持久化 currentSpaceId 并刷新页面加载新空间数据。
  当前版本：   2.0
  创建信息：   AI研发（架构师） 2026-12-14
  修改记录：   2026-12-15：只读徽标改为可切换的空间下拉，并移到页头左侧
-->
<template>
  <el-select
    v-if="spaces.length"
    :model-value="String(spaceStore.currentSpaceId || '')"
    class="space-switcher"
    size="small"
    filterable
    :disabled="spaces.length <= 1"
    placeholder="切换空间"
    @change="onChange"
  >
    <el-option v-for="s in spaces" :key="s.spaceId" :label="s.spaceName" :value="String(s.spaceId)">
      <span class="dotc mr-2" :style="{ background: s.themeColor || industryOf(s.industryCode)?.color }" />{{ s.spaceName }}
    </el-option>
  </el-select>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { industryOf } from '@sx2a/enums/trustspace';
import { useSx2aSpaceStore as useSpaceStore } from '@sx2a/store/space';

const spaceStore = useSpaceStore();
const spaces = computed(() => spaceStore.mySpaces);

onMounted(() => {
  spaceStore.loadMySpaces().catch(() => {});
});

const onChange = (value: string) => {
  if (!value || value === String(spaceStore.currentSpaceId)) return;
  spaceStore.setCurrentSpace(value);
  window.location.reload();
};
</script>

<style scoped>
.space-switcher {
  width: 210px;
}
</style>
