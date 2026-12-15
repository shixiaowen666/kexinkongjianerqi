<!--
  标题：      EvidenceSummaryCards.vue
  功能：      存证检索与分析-统计卡片
  说明：      展示总量、有效、过期和本月新增四个概览指标
  当前版本：   1.0
  开发信息：   Created by anran 2026-08-03
  修改记录：
  修改人：        anran
  修改时间：      2026-08-03
  修改内容：      为存证检索与分析页新增顶部统计卡片组件
  修改人：        anran
  修改时间：      2026-08-19
  修改内容：      补充组件输入数据及展示职责维护注释
-->
<template>
  <div class="summary-grid">
    <div v-for="item in items" :key="item.label" class="summary-card">
      <div class="summary-card__content">
        <div class="summary-value">{{ item.value }}</div>
        <div class="summary-label">{{ item.label }}</div>
      </div>
      <img class="summary-card__icon" :src="item.icon" :alt="item.label" />
    </div>
  </div>
</template>

<script lang="ts" setup>
/** 单个统计卡片的数据结构，包含文案、展示值和图标地址。 */
interface SummaryCardItem {
  label: string;
  value: number;
  icon: string;
}

/** 父页面传入的统计指标；组件只负责展示，不参与计算。 */
defineProps<{
  items: SummaryCardItem[];
}>();
</script>

<style lang="scss" scoped>
// 统计卡片采用四等分网格；在中小屏下自动换为两列或单列。
.summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 16px;
}

.summary-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 80px;
  padding: 0 28px 0 32px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(15, 35, 95, 0.06);
}

.summary-card__content {
  min-width: 0;
}

.summary-value {
  color: #111827;
  font-size: 24px;
  font-weight: 700;
  line-height: 1.2;
}

.summary-label {
  margin-top: 8px;
  color: #606266;
  font-size: 14px;
  line-height: 1.4;
}

.summary-card__icon {
  flex-shrink: 0;
  width: 52px;
  height: 52px;
  object-fit: contain;
}

// 平板宽度下改为两列，避免卡片内容过度压缩。
@media (max-width: 1024px) {
  .summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

// 手机宽度下改为单列，保证数值和标签完整显示。
@media (max-width: 640px) {
  .summary-grid {
    grid-template-columns: 1fr;
  }
}
</style>
