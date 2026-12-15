<!--
  标题：         summaryCards.vue
  功能：         存证服务分析-顶部指标卡
  说明：         设计稿 1920×1080，单卡约 405×146；左文右圆形切图图标
  当前版本：     1.4
  创建信息：     Created by 郭旭东 on 2026-08-04
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-08-07
  修改内容：      按 1920 稿锁定高度/字号/图标尺寸
  修改人：        郭旭东
  修改时间：      2026-08-07
  修改内容：      高度随一屏弹性布局自适应，避免撑出滚动条
  修改人：        郭旭东
  修改时间：      2026-08-07
  修改内容：      接入蓝湖切图替换内联 SVG 图标
-->
<template>
  <div class="summary-grid">
    <div v-for="item in cardList" :key="item.label" class="summary-card">
      <div class="summary-card__content">
        <div class="summary-card__label">{{ item.label }}</div>
        <div class="summary-card__value">{{ item.value }}</div>
      </div>
      <img class="summary-card__icon" :src="item.icon" :alt="item.label" />
    </div>
  </div>
</template>

<script lang="ts" setup name="EvidenceServiceSummaryCards">
import { computed } from 'vue';
import type { EvidenceServiceSummaryVO } from '@/api/dataAnalysis/evidenceService/types';
import iconMonth from '@/assets/images/dataAnalysis/evidence-month.png';
import iconObject from '@/assets/images/dataAnalysis/evidence-object.png';
import iconSuccess from '@/assets/images/dataAnalysis/evidence-success.png';
import iconQuery from '@/assets/images/dataAnalysis/evidence-query.png';

/** 父组件传入的摘要指标数据 */
const props = defineProps<{
  data?: EvidenceServiceSummaryVO | null;
}>();

/** 将接口摘要数据映射为卡片展示列表（图标按设计稿从左到右顺序） */
const cardList = computed(() => {
  const summary = props.data;
  return [
    {
      label: '本月存证',
      value: summary?.monthEvidenceCount ?? '-',
      icon: iconMonth
    },
    {
      label: '服务对象',
      value: summary?.serviceObjectCount ?? '-',
      icon: iconObject
    },
    {
      label: '成功率',
      value:
        summary?.successRate != null && !Number.isNaN(Number(summary.successRate))
          ? `${summary.successRate}%`
          : '-',
      icon: iconSuccess
    },
    {
      label: '查询次数',
      value: summary?.queryCount ?? '-',
      icon: iconQuery
    }
  ];
});
</script>

<style lang="scss" scoped>
.summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  height: 100%;
  min-height: 0;
}

.summary-card {
  display: flex;
  box-sizing: border-box;
  align-items: center;
  justify-content: space-between;
  height: 100%;
  min-height: 0;
  padding: 0 clamp(16px, 1.6vw, 32px);
  background: #fff;
  border: none;
  border-radius: 4px;
}

.summary-card__content {
  display: flex;
  flex-direction: column;
  gap: clamp(6px, 1vh, 12px);
  min-width: 0;
}

.summary-card__label {
  color: #000;
  font-size: clamp(14px, 1.2vw, 16px);
  font-weight: 500;
  line-height: 1.4;
}

.summary-card__value {
  color: #333;
  font-size: clamp(22px, 3.2vh, 36px);
  font-weight: 700;
  line-height: 1;
}

.summary-card__icon {
  flex-shrink: 0;
  width: clamp(48px, 7.5vh, 80px);
  height: clamp(48px, 7.5vh, 80px);
  object-fit: contain;
}

@media (max-width: 1200px) {
  .summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
