<!--
  标题：         summaryCards.vue
  功能：         连接器使用分析-顶部概览指标卡
  说明：         展示连接器总数、数据产品数、数据交付总次数、平均交付耗时四项指标及环比变化，
                 对比文案取后端 compareLabel，变化量按 deltaType 区分绝对数与百分比；
                 平均交付耗时取 avgDeliveryLatency，展示时拼接 ms 单位
  当前版本：     1.3
  创建信息：     Created by 曹奇虎 on 2026-08-07
  修改记录：
  修改人：        曹奇虎
    - 2026-08-07：新增概览指标卡组件
    - 2026-08-07：对齐后端 ConnectorUsageSummaryVo，改为三张卡片并按 deltaType/trend 渲染环比
    - 2026-08-07：新增平均交付耗时指标卡（后端未提供，数据暂写死），网格改为四列
    - 2026-08-10：平均交付耗时改为取后端 avgDeliveryLatency，移除写死数据
-->
<template>
  <!-- 四列等宽指标卡网格 -->
  <div class="summary-grid">
    <div v-for="item in cardList" :key="item.key" class="summary-card">
      <div class="summary-card__main">
        <!-- 指标名称 -->
        <div class="summary-card__label">{{ item.label }}</div>
        <!-- 指标大数值 -->
        <div class="summary-card__value" v-if="item.label !== '平均交付耗时'">{{ item.value }}</div>
        <div class="summary-card__value" v-else>{{ item.displayText }}</div>
        <!-- 环比变化：对比文案与配色由 compareLabel、trend 决定 -->
        <div class="summary-card__diff">
          <span class="summary-card__diff-label">{{ item.compareLabel }}</span>
          <span class="summary-card__diff-badge" :class="`is-${item.trend.toLowerCase()}`">
            <!-- 持平用横线，涨跌用箭头图标 -->
            <i v-if="item.trend === 'FLAT'" class="summary-card__diff-flat"></i>
            <img v-else class="summary-card__diff-arrow" :src="item.trend === 'UP' ? trendUpIcon : trendDownIcon" alt="" />
            {{ item.diff }}
          </span>
        </div>
        <!-- 指标口径说明 -->
        <div class="summary-card__desc">{{ item.description }}</div>
      </div>
      <!-- 指标图标 -->
      <img class="summary-card__icon" :src="item.icon" alt="" />
    </div>
  </div>
</template>

<script lang="ts" setup name="UsageSummaryCards">
import { computed } from 'vue';
import type { ConnectorUsageSummaryCardVO, ConnectorUsageSummaryVO, UsageSummaryTrend } from '@/api/connector/usageAnalysis/types';
import avgDeliveryTimeIcon from '@/assets/images/avgDeliveryTimeIcon.png';
import connectorTotalIcon from '@/assets/images/connectorTotalIcon.png';
import dataDeliveryCountIcon from '@/assets/images/dataDeliveryCountIcon.png';
import dataProductCountIcon from '@/assets/images/dataProductCountIcon.png';
import trendDownIcon from '@/assets/images/trendDownIcon.png';
import trendUpIcon from '@/assets/images/trendUpIcon.png';

/** 概览指标数据 */
const props = defineProps<{ data?: ConnectorUsageSummaryVO }>();

/** 指标卡静态配置：指标字段 → 名称、口径说明、图标、数值单位 */
const CARD_CONFIG = [
  { key: 'connectorTotal', label: '连接器总数', description: '买卖双方已接入的连接器总数', icon: connectorTotalIcon, unit: '' },
  { key: 'dataProductCount', label: '数据产品数', description: '连接器来源且已上架的数据产品数', icon: dataProductCountIcon, unit: '' },
  { key: 'deliveryTotal', label: '数据交付总次数', description: '成功交付的数据请求总数', icon: dataDeliveryCountIcon, unit: '' },
  { key: 'avgDeliveryLatency', label: '平均交付耗时', description: '从请求发起到数据返回', icon: avgDeliveryTimeIcon, unit: '' }
] as const;

/** 无对比数据时的兜底文案 */
const DEFAULT_COMPARE_LABEL = '较上期';

/** 后端变化量可能返回字符串（如 "-1.0000"），统一转数值，无有效值返回 null */
const toNumber = (value?: number | string | null) => {
  if (value === undefined || value === null || value === '') return null;
  const num = Number(value);
  return Number.isNaN(num) ? null : num;
};

/**
 * 环比变化量展示文案
 * COUNT 取 delta 绝对数，PERCENT 取 deltaRate 换算百分比（-1.0000 → -100%）
 * 保留正负号，trend 为 FLAT 时以持平为准，按 0 展示
 */
const formatDiff = (card?: ConnectorUsageSummaryCardVO) => {
  if (card?.deltaType === 'PERCENT') {
    const rate = card.trend === 'FLAT' ? 0 : toNumber(card.deltaRate);
    return rate === null ? '-' : `${Number((rate * 100).toFixed(1))}%`;
  }
  const delta = card?.trend === 'FLAT' ? 0 : toNumber(card?.delta);
  return delta === null ? '-' : `${delta}`;
};

/** 合并静态配置与接口指标，接口未返回时占位展示，有值时拼接单位 */
const cardList = computed(() =>
  CARD_CONFIG.map((config) => {
    const card = props.data?.[config.key];
    return {
      ...config,
      displayText: card?.displayText || '-',
      value: card?.value === undefined || card?.value === null ? '-' : `${card.value}${config.unit}`,
      compareLabel: card?.compareLabel || DEFAULT_COMPARE_LABEL,
      diff: formatDiff(card),
      trend: (card?.trend || 'FLAT') as UsageSummaryTrend
    };
  })
);
</script>

<style lang="scss" scoped>
/* 四列等宽指标卡网格 */
.summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
}

/* 单张指标卡：左侧指标内容 + 右侧图标 */
.summary-card {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 18px 20px 16px;
  background: #fff;
  border-radius: 12px;
}

.summary-card__main {
  min-width: 0;
}

.summary-card__label {
  color: #000000;
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-size: 16px;
  font-weight: 600;
  line-height: 20px;
}

.summary-card__value {
  margin-top: 10px;
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;

  color: #333333;
  font-size: 36px;
  font-weight: 600;
  line-height: 40px;
}

/* 较上日变化行 */
.summary-card__diff {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
  font-size: 14px;
}

.summary-card__diff-label {
  color: #262626;
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-size: 14px;
  font-weight: 600;
}

/* 变化量胶囊：上升蓝色、下降红色、持平灰色 */
.summary-card__diff-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 1px 8px;
  border-radius: 6px;
  font-size: 14px;

  &.is-up {
    color: #177fff;
    background: #e8f3ff;
  }

  &.is-down {
    color: #f56c6c;
    background: #fef0f0;
  }

  &.is-flat {
    color: #909399;
    background: #f4f4f5;
  }
}

.summary-card__diff-arrow {
  width: 12px;
  height: 12px;
}

/* 持平标识：与箭头等宽的横线 */
.summary-card__diff-flat {
  width: 12px;
  height: 2px;
  background: currentcolor;
  border-radius: 1px;
}

.summary-card__desc {
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  margin-top: 14px;
  color: #999999;
  font-size: 14px;
  line-height: 23px;
  min-width: 210px;
}

.summary-card__icon {
  flex-shrink: 0;
  width: 56px;
  height: 56px;
  margin-top: 24px;
}

/* 窄屏降列 */
@media (max-width: 1400px) {
  .summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .summary-grid {
    grid-template-columns: 1fr;
  }
}
</style>
