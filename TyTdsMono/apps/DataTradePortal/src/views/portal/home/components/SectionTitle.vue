<template>
  <div class="section-title">
    <div class="section-title__text">{{ title }}</div>
    <div v-if="subtitle" class="section-title__subtitle">{{ subtitle }}</div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  title: string;
  subtitle?: string;
}>();
</script>

<style lang="scss" scoped>
.section-title {
  text-align: center;
  margin-bottom: 25px;
}

.section-title__text {
  margin: 0;
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: bold;
  font-size: 50px;
  color: #3d3d3d;
  line-height: 70px;
}

.section-title__subtitle {
  margin: 42px 0 0;
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 25px;
  color: #999999;
  line-height: 24px;
}
</style>
