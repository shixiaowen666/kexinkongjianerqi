<!--
  标题：         DeliverySummaryCards.vue
  功能：         统计分析指标卡片
  说明：         支持交付、交易和预警场景的汇总指标展示
  当前版本：     1.0
  创建信息：     Created by anran on 2026-08-10
  修改记录：
  修改人：       anran
    - 2026-08-10：补充组件注释
    - 2026-09-13：指标卡片图标右移并缩小展示
-->
<template>
  <div class="summary-grid">
    <div v-if="overview" class="summary-card">
      <div class="summary-value">{{ overview?.totalDeliveryOrder ?? 0 }}</div>
      <div class="summary-label">周期总交付订单</div>
      <img class="summary-icon" :src="deliveryIconMap.total" alt="周期总交付订单" />
    </div>
    <div v-if="overview" class="summary-card">
      <div class="summary-value">{{ `${overview?.successRate ?? 0}%` }}</div>
      <div class="summary-label">交付成功率</div>
      <img class="summary-icon" :src="deliveryIconMap.success" alt="交付成功率" />
    </div>
    <div v-if="overview" class="summary-card">
      <div class="summary-value">{{ `${overview?.avgCostSeconds ?? 0}` }}</div>
      <div class="summary-label">平均交付耗时</div>
      <img class="summary-icon" :src="deliveryIconMap.duration" alt="平均交付耗时" />
    </div>
    <div v-if="overview" class="summary-card">
      <div class="summary-value">{{ overview?.failOrderCount ?? 0 }}</div>
      <div class="summary-label">周期失败订单</div>
      <img class="summary-icon" :src="deliveryIconMap.failed" alt="周期失败订单" />
    </div>
    <div v-if="alarmOverview" class="summary-card">
      <div class="summary-value">{{ alarmOverview.totalAlarm ?? 0 }}</div>
      <div class="summary-label">预警总数</div>
      <img class="summary-icon" :src="warningIconMap.total" alt="预警总数" />
    </div>
    <div v-if="alarmOverview" class="summary-card">
      <div class="summary-value">{{ alarmOverview.highAlarm ?? 0 }}</div>
      <div class="summary-label">{{ alarmOverview.highDesc ?? '高风险预警' }}</div>
      <img class="summary-icon" :src="warningIconMap.high" alt="高风险预警" />
    </div>
    <div v-if="alarmOverview" class="summary-card">
      <div class="summary-value">{{ alarmOverview.mediumAlarm ?? 0 }}</div>
      <div class="summary-label">{{ alarmOverview.mediumDesc ?? '中风险预警' }}</div>
      <img class="summary-icon" :src="warningIconMap.medium" alt="中风险预警" />
    </div>
    <div v-if="alarmOverview" class="summary-card">
      <div class="summary-value">{{ alarmOverview.lowAlarm ?? 0 }}</div>
      <div class="summary-label">{{ alarmOverview.lowDesc ?? '低风险预警' }}</div>
      <img class="summary-icon" :src="warningIconMap.low" alt="低风险预警" />
    </div>
    <template v-else>
      <div v-for="item in items" :key="item.label" class="summary-card">
        <div class="summary-value">{{ item.value }}</div>
        <div class="summary-label">{{ item.label }}</div>
        <img class="summary-icon" :src="currentIconMap[item.type]" :alt="item.label" />
      </div>
    </template>
  </div>
</template>

<script lang="ts" setup>
import zqsbddIcon from '@/assets/images/zqsbdd.png';
import zqzjfddIcon from '@/assets/images/zqzjfdd.png';
import jfcglIcon from '@/assets/images/jfcgl.png';
import pjjfhsIcon from '@/assets/images/pjjfhs.png';
import ptffcIcon from '@/assets/images/ptffc.png';
import dfxyjIcon from '@/assets/images/dfxyj.png';
import gfxyjIcon from '@/assets/images/gfxyj.png';
import yjzsIcon from '@/assets/images/yjzs.png';
import zqzdycsIcon from '@/assets/images/zqzdycs.png';
import zqzdyllIcon from '@/assets/images/zqzdyll.png';
import zqzjyjeIcon from '@/assets/images/zqzjyje.png';
import zfxyjIcon from '@/assets/images/zfxyj.png';
import { computed } from 'vue';
import type { AlarmOverviewVO, DeliveryOverviewVO } from '@/api/statisticsIndex/types';

/** 通用汇总卡片数据项 */
interface SummaryItem {
  label: string;
  value: string | number;
  type: 'total' | 'success' | 'duration' | 'failed';
}

/** 交付指标图标映射 */
const deliveryIconMap = {
  total: zqzjfddIcon,
  success: jfcglIcon,
  duration: pjjfhsIcon,
  failed: zqsbddIcon
};

/** 交易指标图标映射 */
const tradeIconMap = {
  total: zqzdycsIcon,
  success: zqzdyllIcon,
  duration: zqzjyjeIcon,
  failed: ptffcIcon
};

/** 预警指标图标映射 */
const warningIconMap = {
  total: yjzsIcon,
  high: gfxyjIcon,
  medium: zfxyjIcon,
  low: dfxyjIcon
};

/** 组件数据与展示场景参数 */
const props = withDefaults(
  defineProps<{
    items?: SummaryItem[];
    /** 交付统计概览 */
    overview?: DeliveryOverviewVO;
    /** 预警统计概览 */
    alarmOverview?: AlarmOverviewVO;
    scene?: 'delivery' | 'trade' | 'warning';
  }>(),
  {
    items: () => [],
    scene: 'delivery'
  }
);

/** 根据当前场景返回对应图标集合 */
const currentIconMap = computed(() => {
  if (props.scene === 'trade') return tradeIconMap;
  if (props.scene === 'warning') return warningIconMap;
  return deliveryIconMap;
});
</script>

<style lang="scss" scoped>
.summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 16px;
}

.summary-card {
  position: relative;
  height: 140px;
  padding: 14px 28px;
  overflow: hidden;
  background: #fff;
  border: 0;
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

@media (max-width: 768px) {
  .summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
