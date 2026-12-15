<template>
  <section class="process-analysis">
    <div class="process-analysis__media">
      <img class="process-analysis__image" :src="workflowImg" alt="数据交易流程解析" />
      <div class="process-analysis__header">
        <SectionTitle title="流程解析" subtitle="提供一站式合规服务，助力企业深挖数据价值" subtitleColor="#999999" />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import workflowImg from '@/assets/images/workflow.png';
import SectionTitle from './SectionTitle.vue';
</script>

<style lang="scss" scoped>
.process-analysis {
  height: 990px;
  overflow: hidden;
  background: #ffffff;
}

.process-analysis__media {
  position: relative;
  width: 100vw;
  height: 100%;
  margin-left: calc(50% - 50vw);
  display: flex;
  align-items: center;
  justify-content: center;
}

.process-analysis__image {
  width: calc(100vw / 1.5);
  max-height: calc(990px / 1.5);
  height: auto;
  object-fit: contain;
  transform: scale(1.5);
  transform-origin: center center;
}

.process-analysis__header {
  position: absolute;
  top: 56px;
  left: 0;
  right: 0;
  z-index: 1;
  padding: 0 24px;
  box-sizing: border-box;
  pointer-events: none;

  :deep(.section-title) {
    margin-bottom: 0;
    pointer-events: auto;
  }
}
</style>
