<!--
  标题：         SpacePortalLayout.vue
  功能：         子空间门户布局（/space/:spaceCode/*），7 个行业子空间共用
  说明：         进入时按 :spaceCode 加载门户空间上下文，将行业主题 CSS 变量（--sp-*、--el-color-primary*）挂在根节点；
                 结构 = 门户头部（Logo/标题/6 栏目导航/官网·登录）+ 内容区 + 底部；
                 【阶段 2 UI】视觉按《门户UI.zip」：70px 白底顶栏、页面底 #f7f9fd、深紫页脚；门户品牌紫 token（--sp-brand*）
                 由 useSpaceTheme 一并挂在根节点，行业色（--sp-primary）仅做空间身份点缀。
  当前版本：     3.1
  创建信息：     AI研发 2026-12-11
  修改记录：
    - 2026-12-14：router-view key 由 fullPath 改为 path（架构师，用户 Bug）：query 变化（抽屉 ?id= / 搜索条件回写 URL）不再整页重建，
                   避免 visitColumn 埋点二次 POST 触发「数据正在处理，请勿重复提交」及列表重复请求 / 滚动丢失；换空间 / 换栏目仍按 path 重建
    - 2026-12-13：阶段 2 UI 改版，套用 zip 视觉（架构师）
-->
<template>
  <div class="space-portal" :style="vars">
    <space-portal-header />
    <main class="space-portal__main">
      <router-view v-slot="{ Component }">
        <component :is="Component" :key="route.path" />
      </router-view>
    </main>
    <space-portal-footer />
  </div>
</template>

<script setup lang="ts">
import SpacePortalHeader from './components/SpacePortalHeader.vue';
import SpacePortalFooter from './components/SpacePortalFooter.vue';
import { useSx2bSpaceStore as useSpaceStore } from '@sx2b/store/space';
import { useSpaceTheme } from '@sx2b/hooks/trustspace';
import { useSettingsStore } from '@/store/modules/settings';

const route = useRoute();
const spaceStore = useSpaceStore();
const { vars, space, industry } = useSpaceTheme();

watch(
  () => route.params.spaceCode as string,
  async (slug) => {
    if (!slug) return;
    await spaceStore.enterPortal(slug);
    const title = space.value?.spaceName || (industry.value ? `${industry.value.name}可信数据空间` : '可信数据空间');
    useSettingsStore().setTitle(title);
  },
  { immediate: true }
);
</script>

<style lang="scss" scoped>
.space-portal {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: var(--sp-page-bg, #f7f9fd);
  color: var(--sp-text, #262626);
}

.space-portal__main {
  flex: 1;
  width: 100%;
  margin-top: var(--sp-header-height, 70px);
  min-height: calc(100vh - var(--sp-header-height, 70px) - 320px);
}
</style>
