<!--
  标题：      spacePortal/components/PortalError.vue
  功能：      门户友好错误页（空间停用 / 不存在 / 对象未上架）
  当前版本：   2.0
  创建信息：   AI研发（W2） 2026-12-11
  修改记录：   2026-12-13 AI研发（W2）阶段 2 UI 改版 R6：无稿页只换肤（--sp-brand* / --sp-text* / 12px 圆角，版式不动）
-->
<template>
  <div class="sp-error">
    <div class="sp-error__code">404</div>
    <div class="sp-error__msg">{{ msg || '该空间不存在或已停用' }}</div>
    <div class="sp-error__ops">
      <el-button v-if="slug" type="primary" round @click="$router.push(`/space/${slug}/home`)">返回空间首页</el-button>
      <el-button v-else round @click="$router.push('/space/fin/home')">返回首页</el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ msg?: string; slug?: string }>();
</script>

<style lang="scss" scoped>
.sp-error {
  max-width: 1200px;
  margin: 80px auto;
  padding: 64px 24px;
  background: #fff;
  border-radius: 12px;
  text-align: center;
  &__code { font-size: 64px; font-weight: 700; color: var(--sp-brand-lighter); line-height: 1; }
  &__msg { margin: 16px 0 28px; font-size: 16px; color: var(--sp-text-regular); }
}
</style>
