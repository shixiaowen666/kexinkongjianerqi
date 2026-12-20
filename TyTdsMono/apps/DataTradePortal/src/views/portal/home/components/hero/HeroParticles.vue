<!--
  标题：      HeroParticles.vue
  功能：      首屏 GPU 粒子画布容器（深紫渐变底 + three.js Logo 点云）
  说明：      粒子实现见同目录 heroParticles.js / logoMask.js（从效果图原样抽取）；
              本组件只负责提供挂载点与生命周期，WebGL 不可用时保留 CSS 静态底
  当前版本：  1.0
  创建人：    沈鑫
  创建信息：  Created by 沈鑫 on 2026-12-03
  修改记录：
  修改人：    沈鑫
    -  2026-12-03：创建：首页深紫改版首屏粒子容器组件；降级底色同步为 v6 渐变（沉入 #170C48）
-->
<template>
  <div ref="root" class="hero-particles-root" aria-hidden="true"></div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useHeroParticles } from './useHeroParticles';

const root = ref<HTMLElement | null>(null);
useHeroParticles(root);
</script>

<style lang="scss" scoped>
.hero-particles-root {
  position: absolute;
  inset: 0;
  z-index: 1;
  /* 粒子画布透明；WebGL 不可用时这层渐变即为静态降级底（与首屏同款 v6 渐变，底部沉入 #170C48） */
  background: radial-gradient(ellipse 130% 95% at 50% 36%, #45279b 0%, #33208c 26%, #251569 52%, #1a0e54 76%, #170c48 100%);
}
</style>
