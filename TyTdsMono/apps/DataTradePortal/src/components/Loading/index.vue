<!--
  标题：         Loading.vue
  功能：         通用Loading加载组件
  说明：         支持全屏loading和局部loading两种模式，可自定义文本、背景色、图标大小等
  当前版本：     1.0
  开发信息：     Created by 李杰 2026-07-24
  修改记录：
  修改人：        李杰
    -  2026-07-24：创建通用Loading组件，支持全屏和局部两种显示模式
  修改人：       沈鑫
    -  2026-12-15：硬编码蓝色统一替换为门户品牌紫（按钮/链接/边框/阴影/图表等）
-->
<template>
  <div v-if="visible" class="kiro-loading" :class="{ 'is-fullscreen': fullscreen }">
    <div class="loading-mask" :style="maskStyle">
      <div class="loading-spinner">
        <svg class="circular" viewBox="0 0 50 50">
          <circle class="path" cx="25" cy="25" r="20" fill="none" />
        </svg>
        <p v-if="text" class="loading-text">{{ text }}</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts" name="Loading">
import { computed } from 'vue';

interface Props {
  /** 是否显示loading */
  visible?: boolean;
  /** 是否全屏显示 */
  fullscreen?: boolean;
  /** 加载文本 */
  text?: string;
  /** 背景颜色 */
  background?: string;
  /** 自定义类名 */
  customClass?: string;
}

const props = withDefaults(defineProps<Props>(), {
  visible: false,
  fullscreen: false,
  text: '',
  background: 'rgba(255, 255, 255, 0.9)',
  customClass: ''
});

const maskStyle = computed(() => ({
  backgroundColor: props.background
}));
</script>

<style lang="scss" scoped>
.kiro-loading {
  position: relative;

  &.is-fullscreen {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    z-index: 9999;
  }
}

.loading-mask {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: rgba(255, 255, 255, 0.9);
  transition: opacity 0.3s;
}

.loading-spinner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.circular {
  width: 42px;
  height: 42px;
  animation: loading-rotate 2s linear infinite;
}

.path {
  stroke: #7c32ae;
  stroke-width: 2;
  stroke-linecap: round;
  animation: loading-dash 1.5s ease-in-out infinite;
}

.loading-text {
  margin: 0;
  font-size: 14px;
  color: #606266;
  line-height: 1.5;
}

@keyframes loading-rotate {
  100% {
    transform: rotate(360deg);
  }
}

@keyframes loading-dash {
  0% {
    stroke-dasharray: 1, 125;
    stroke-dashoffset: 0;
  }

  50% {
    stroke-dasharray: 90, 125;
    stroke-dashoffset: -35;
  }

  100% {
    stroke-dasharray: 90, 125;
    stroke-dashoffset: -124;
  }
}
</style>
