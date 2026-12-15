<!--
  标题：      BackBar/index.vue
  功能：      详情页顶部返回栏（统一样式规格）
  说明：      只负责样式与结构，不内置任何跳转逻辑；
              页面通过 @click 绑定自己的 goBack/handleBack（router.back() 等），原有逻辑零改动。
              统一规格：高 56px / 白底 / 圆角 8px / 下距 12px / 内边距 0 20px；
              图标 back.png 24px 右距 8px；文字 16px / 500 / #333 / 行高 23px。
              back.png 为各平台原有同一张图（MD5 一致）拷入包内；如需自定义图标可用 #icon 插槽。
  当前版本：   1.1
  开发信息：   Created by yaolei 2026-11-16
  修改记录：
    - 2026-11-16：图标由 el-icon ArrowLeft 改回原 back.png，与各平台原视觉保持一致
-->
<template>
  <div class="back-bar" @click="emit('click', $event)">
    <slot name="icon">
      <img class="back-bar__img" :src="backImg" alt="" />
    </slot>
    <span class="back-bar__text">{{ title }}</span>
  </div>
</template>

<script lang="ts" setup name="BackBar">
import type { BackBarProps } from './types';

/** 各平台原有 back.png（同图拷贝进包，视觉不变） */
const backImg = new URL('./assets/back.png', import.meta.url).href;

/** 默认文案「返回」 */
const props = withDefaults(defineProps<BackBarProps>(), {
  title: '返回'
});

/** 点击事件透传：由页面绑定跳转逻辑（router.back() / 固定路径 / 兜底跳转等） */
const emit = defineEmits<{
  (e: 'click', event: MouseEvent): void;
}>();
</script>

<style lang="scss" scoped>
.back-bar {
  height: 56px;
  width: 100%;
  box-sizing: border-box;
  background: #ffffff;
  border-radius: 8px;
  margin-bottom: 12px;
  display: flex;
  align-items: center;
  cursor: pointer;
  padding: 0 20px;
  font-family: 'Alibaba PuHuiTi 3', 'Alibaba PuHuiTi 3.0', system-ui, sans-serif;

  &__img {
    width: 24px;
    height: 24px;
    margin-right: 8px;
    flex-shrink: 0;
  }

  &__text {
    font-size: 16px;
    font-weight: 500;
    color: #333333;
    line-height: 23px;
    text-align: left;
  }
}
</style>

