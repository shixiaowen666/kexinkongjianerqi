<!--
  标题：         index.vue
  功能：         数据交易驾驶舱全屏入口
  说明：         /cockpit , 数据交易驾驶舱 19200 * 2880 屏幕，因浏览器分辨率最高设置 9999，故开发设置 (1920 * 288) * 10
  当前版本：     1.0
  创建信息：     Created by anran on 2026-08-11
 -->
<template>
  <main class="cockpit-page">
    <!-- <section class="cockpit-region cockpit-region--left" /> -->
    <!-- 临时隐藏两侧，中间的调试宽度为 1920/2=960 -->
    <section class="cockpit-region cockpit-region--center">
      <div class="cockpit-center-region cockpit-center-region--left">
        <div class="cockpit-stack-item cockpit-stack-item--top">
          <ProductRegistrationChart />
        </div>
        <div class="cockpit-stack-item cockpit-stack-item--middle" />
        <div class="cockpit-stack-item cockpit-stack-item--bottom" />
      </div>
      <div class="cockpit-center-region cockpit-center-region--middle" />
      <div class="cockpit-center-region cockpit-center-region--right">
        <div class="cockpit-stack-item cockpit-stack-item--top" />
        <div class="cockpit-stack-item cockpit-stack-item--middle" />
        <div class="cockpit-stack-item cockpit-stack-item--bottom" />
      </div>
    </section>
    <!-- <section class="cockpit-region cockpit-region--right" /> -->
  </main>
</template>

<script setup lang="ts">
import ProductRegistrationChart from './components/ProductRegistrationChart.vue';
</script>

<style lang="scss" scoped>
.cockpit-page {
  // 缩小 0.1 有点问题，0.2 正常
  --cockpit-scale: 0.1;

  position: absolute;
  top: 0;
  left: 0;
  display: grid;
  // grid-template-columns: 1fr 2fr 1fr;
  width: calc(100% / var(--cockpit-scale));
  height: calc(100% / var(--cockpit-scale));
  min-height: 0;
  transform: scale(var(--cockpit-scale));
  transform-origin: top left;
}

.cockpit-region--left {
  background: #3f5c88;
}

.cockpit-region--center {
  display: grid;
  grid-template-columns: 1fr 2fr 1fr;
  background: #2f7068;
}

.cockpit-region--right {
  background: #875461;
}

.cockpit-center-region--left {
  display: grid;
  grid-template-rows: repeat(3, 1fr);
}

.cockpit-center-region--middle {
  background: #3a877d;
}

.cockpit-center-region--right {
  display: grid;
  grid-template-rows: repeat(3, 1fr);
}

.cockpit-stack-item--top {
  min-height: 0;
  overflow: hidden;
}

.cockpit-stack-item--middle {
  background: #9f6873;
}

.cockpit-stack-item--bottom {
  background: #8e6b43;
}
</style>
