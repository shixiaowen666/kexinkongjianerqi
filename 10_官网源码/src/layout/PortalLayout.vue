<!--
  标题：         PortalLayout.vue
  功能：         门户布局组件
  说明：         门户主布局，包含头部、主内容区、底部
  当前版本：     1.0
  创建信息：     Created by 李杰 on 2026-06-30
  修改记录：
  修改人：        李杰
    -  2026-06-30：[修改内容]
  - 2026-10-26：顶栏改为 78px；首页内容顶到视口，方便顶栏叠在 Banner 上
  - 2026-10-26：党建页同样顶到视口，顶栏叠在背景图上
  - 2026-10-27：系统公告页顶到视口，顶栏叠在 banner 上
  - 2026-10-28：关于我们页顶到视口，顶栏叠在 banner 上
  - 2026-10-29：系统公告详情不顶栏叠图、不展示底部 footer
 -->
<template>
  <div class="portal-layout">
    <portal-header />
    <main class="portal-main" :class="{ 'is-flush': isFlushTop }">
      <router-view />
    </main>
    <portal-footer v-if="!isNoticeDetail" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import PortalHeader from './components/PortalHeader/index.vue';
import PortalFooter from './components/PortalFooter/index.vue';
import { PORTAL_HOME_PATH } from '@/views/portal/constants';

const route = useRoute();
/** 系统公告详情：白底正文，不叠 banner */
const isNoticeDetail = computed(() => route.path.startsWith('/portal/notice/detail'));
const isFlushTop = computed(
  () =>
    route.path === PORTAL_HOME_PATH ||
    route.path === '/' ||
    route.path === '/portal/party' ||
    route.path === '/portal/notice' ||
    route.path === '/portal/about'
);
</script>

<style lang="scss" scoped>
.portal-layout {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: #f5f7fb;
}

.portal-main {
  flex: 1;
  width: 100%;
  min-height: calc(100vh - 78px - 261px);
  margin-top: 78px;
  background-color: #ffffff;

  &.is-flush {
    margin-top: 0;
  }
}
</style>
