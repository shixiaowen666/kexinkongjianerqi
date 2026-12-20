<!--
  标题：      index.vue（portal/home）
  功能：      数据交易门户首页组装：首屏 + 7 个深紫主题板块
  说明：      板块顺序与效果图一致；顶栏 /home#id 锚点由此文件统一处理滚动定位；
              首屏 Banner 与统计条在 HeroBanner.vue 内组合
  当前版本：  2.1
  创建信息：  Created by 原作者
  修改记录：
  修改人：       沈鑫
    -  2026-12-03：按深紫主题效果图重构首页（替换 5 个旧组件为 7 个新板块），新增 hash 锚点滚动支持
    -  2026-12-07：核心架构板块暂时隐藏（注释 CoreArchitecture 引用，保留代码便于恢复）
    -  2026-12-09：优化 hash 锚点跳转：从其他页面进入首页（含 keep-alive 缓存复用）时取消平滑过渡，直接定位到指定板块；首页内切换锚点仍保留平滑滚动
-->
<template>
  <div class="portal-home">
    <HeroBanner />
    <FeaturedServices />
    <ToolResources />
    <!-- 已废弃（暂时隐藏）：核心架构板块按需求暂时下线，保留代码便于后续恢复 -->
    <!-- <CoreArchitecture /> -->
    <FeaturedScenes />
    <HotProducts />
    <PartnerMarquee />
  </div>
</template>

<script setup lang="ts">
import { onActivated, onMounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import HeroBanner from './components/HeroBanner.vue';
import FeaturedServices from './components/FeaturedServices.vue';
import ToolResources from './components/ToolResources.vue';
// 已废弃（暂时隐藏）：核心架构板块暂时下线，保留 import 便于恢复
// import CoreArchitecture from './components/CoreArchitecture.vue';
import FeaturedScenes from './components/FeaturedScenes.vue';
import HotProducts from './components/HotProducts.vue';
import PartnerMarquee from './components/PartnerMarquee.vue';

const route = useRoute();

/** 取完整路径中的 path 部分（去掉 query/hash），用于判断是否跨页面进入 */
const pathOf = (fullPath: string) => fullPath.split(/[?#]/)[0];

/**
 * 顶栏导航 /home#tools 之类的锚点定位
 * @param behavior 跨页面进入用 auto 直接跳转；首页内锚点切换用 smooth 平滑滚动
 */
const scrollToHash = (behavior: ScrollBehavior = 'smooth') => {
  const id = route.hash.replace('#', '');
  if (!id) return;
  // 等待板块渲染完成后再定位
  requestAnimationFrame(() => {
    document.getElementById(id)?.scrollIntoView({ behavior });
  });
};

// 首次进入首页 / keep-alive 缓存后重新激活：直接定位，避免从其他页面跳转后长距离平滑滚动。
// 用 onActivated 兜底是因为缓存组件重新插入 DOM 时 watch 可能已先触发，此时 DOM 还未挂载会导致定位落空
onMounted(() => scrollToHash('auto'));
onActivated(() => scrollToHash('auto'));
// 仅处理首页内部锚点切换（保留平滑滚动）；跨页面进入交给上面的 onMounted/onActivated 瞬时定位
watch(
  () => route.fullPath,
  (fullPath, prevFullPath) => {
    if (pathOf(prevFullPath) !== pathOf(fullPath)) return;
    scrollToHash('smooth');
  }
);
</script>

<style lang="scss" scoped>
.portal-home {
  width: 100%;
  margin: 0;
  padding: 0;
  background: var(--p-page);
}
</style>
