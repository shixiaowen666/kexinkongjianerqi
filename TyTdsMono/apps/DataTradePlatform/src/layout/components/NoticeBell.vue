<!--
  标题：         NoticeBell.vue
  功能：         顶栏消息提醒铃铛展示
  当前版本：     1.0
  创建信息：     Created by 姚磊 2026-08-21
-->
<template>
  <div class="notice-bell" aria-label="消息提醒">
    <svg-icon icon-class="bell" class="notice-bell__icon" />
  </div>
</template>

<script setup lang="ts" name="NoticeBell"></script>

<style lang="scss" scoped>
.notice-bell {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  margin-right: 12px;
  border-radius: var(--app-radius-md);
  cursor: pointer;

  &:hover {
    background: var(--el-fill-color-light);
  }

  &__icon {
    width: 18px;
    height: 18px;
    font-size: 18px;
  }
}
</style>
