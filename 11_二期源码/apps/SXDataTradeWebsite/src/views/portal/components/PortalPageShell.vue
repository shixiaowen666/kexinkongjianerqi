<template>
  <div class="portal-page">
    <div class="portal-page__inner">
      <h1 v-if="title" class="portal-page__title">{{ title }}</h1>
      <p v-if="desc" class="portal-page__desc">{{ desc }}</p>
      <slot />
    </div>
  </div>
</template>

<script lang="ts" setup name="PortalPageShell">
defineProps<{
  title?: string;
  desc?: string;
}>();
</script>

<style lang="scss" scoped>
.portal-page {
  min-height: calc(100vh - 54px);
  background: #f5f8fd;
}

.portal-page__inner {
  max-width: 1470px;
  margin: 0 auto;
  padding: 56px 24px 80px;
}

.portal-page__title {
  margin: 0 auto 24px;
  font-weight: 600;
  font-size: 36px;
  color: #262626;
  line-height: 1.4;
  text-align: center;
}

.portal-page__desc {
  margin: 0 auto 40px;
  color: #606266;
  font-size: 16px;
  line-height: 1.6;
  text-align: center;
}
</style>
