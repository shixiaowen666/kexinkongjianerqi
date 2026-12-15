<!--
  标题：      StatisticsSummaryCards.vue
  功能：      统计摘要卡片
  说明：      统一展示统计分析页面顶部的指标卡片
  当前版本：   1.0
  开发信息：   Created by anran 2026-08-08
-->
<template>
  <div class="summary-grid">
    <div v-for="(item, index) in items" :key="item.label" class="summary-card">
      <div class="summary-value">{{ item.value }}</div>
      <div class="summary-label">{{ item.label }}</div>
      <img :src="item.image ?? summaryIcons[index]" :alt="item.label" class="summary-icon" />
    </div>
  </div>
</template>

<script lang="ts" setup>
// Vue 图标组件类型。
import type { Component } from 'vue';
import cpzlIcon from '@/assets/images/cpzl.png';
import cyssIcon from '@/assets/images/cyss.png';
import fghyIcon from '@/assets/images/fghy.png';
import zplbIcon from '@/assets/images/zplb.png';

export interface StatisticsSummaryItem {
  /** 卡片标题 */
  label: string;
  /** 卡片指标值 */
  value: string | number;
  /** 指标图标颜色 */
  color: string;
  /** 指标图标组件 */
  icon: Component;
  /** 可选的本地图标，存在时优先展示 */
  image?: string;
}

// 由产品、交易、数商面板传入各自的指标配置。
// 卡片列表由父级分析面板传入。
defineProps<{ items: StatisticsSummaryItem[] }>();

// 产品分析摘要卡片对应的本地图标，顺序与父组件传入指标一致。
const summaryIcons = [cpzlIcon, zplbIcon, fghyIcon, cyssIcon];
</script>

<style lang="scss" scoped>
.summary-grid {
  display: grid;
  flex-shrink: 0;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 16px;
}

.summary-card {
  height: 140px;
  position: relative;
  padding: 14px 28px;
  overflow: hidden;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgb(42 75 106 / 4%);
}

.summary-label {
  margin-top: 6px;
  color: #3d4960;
  font-size: 16px;
  line-height: 18px;
}

.summary-value {
  color: #303030;
  font-size: 32px;
  font-weight: 700;
  margin: 15px 0 0 0;
}

.summary-icon {
  position: absolute;
  top: 42px;
  right: 20px;
  width: 56px;
  height: 56px;
  object-fit: contain;
}

@media (max-width: 640px) {
  .summary-grid {
    grid-template-columns: 1fr 1fr;
  }
}
</style>
