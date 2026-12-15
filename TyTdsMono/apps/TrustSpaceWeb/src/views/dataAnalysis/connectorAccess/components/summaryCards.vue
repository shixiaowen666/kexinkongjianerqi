<!--
  标题：         summaryCards.vue
  功能：         连接器在线分析
  说明：         设计稿 456×414；竖排三卡：接入总数 / 在线 / 离线；右上角查看详情
  当前版本：     2.1
  创建信息：     Created by 郭旭东 on 2026-08-04
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-08-07
  修改内容：      按蓝湖稿改为卡片标题 + 竖排三指标行
  修改人：        郭旭东
  修改时间：      2026-08-07
  修改内容：      接入蓝湖切图替换内联 SVG 图标
  修改人：        郭旭东
  修改时间：      2026-08-12
  修改内容：      对接 summary 接口 AnalsisVo（total/online/offline）
  修改人：        郭旭东
  修改时间：      2026-08-12
  修改内容：      标题栏新增「查看详情」入口
-->
<template>
  <el-card class="chart-card" shadow="never">
    <template #header>
      <div class="chart-header">
        <div class="chart-title">连接器在线分析</div>
        <button type="button" class="detail-link" @click="handleViewDetail">查看详情</button>
      </div>
    </template>
    <div class="summary-list">
      <div v-for="item in cardList" :key="item.label" class="summary-row">
        <img class="summary-row__icon" :src="item.icon" :alt="item.label" />
        <div class="summary-row__main">
          <div class="summary-row__label">{{ item.label }}</div>
          <div class="summary-row__value">{{ item.value }}</div>
        </div>
        <div v-if="item.percent != null" class="summary-row__percent">{{ item.percent }}%</div>
      </div>
    </div>
  </el-card>
</template>

<script lang="ts" setup name="ConnectorAccessSummaryCards">
import { computed } from 'vue';
import type { ConnectorAccessSummaryVO } from '@/api/dataAnalysis/connectorAccess/types';
import iconTotal from '@/assets/images/dataAnalysis/connector-total.png';
import iconOnline from '@/assets/images/dataAnalysis/connector-online.png';
import iconOffline from '@/assets/images/dataAnalysis/connector-offline.png';

/** 摘要指标数据 */
const props = defineProps<{
  data?: ConnectorAccessSummaryVO | null;
}>();

const emit = defineEmits<{
  /** 点击查看详情 */
  (e: 'view-detail'): void;
}>();

/** 在线/离线占比 */
const calcPercent = (part: number, total: number) => {
  if (!total) return 0;
  return Math.round((part / total) * 100);
};

/** 映射为竖排三行展示数据 */
const cardList = computed(() => {
  const summary = props.data;
  const total = summary?.totalCount ?? 0;
  const online = summary?.onlineCount ?? 0;
  const offline = summary?.offlineCount ?? 0;

  return [
    {
      label: '接入总数',
      value: total || '-',
      percent: null as number | null,
      icon: iconTotal
    },
    {
      label: '在线',
      value: total ? `${online}/${total}` : '-',
      percent: calcPercent(online, total),
      icon: iconOnline
    },
    {
      label: '离线',
      value: total ? `${offline}/${total}` : '-',
      percent: calcPercent(offline, total),
      icon: iconOffline
    }
  ];
});

/** 查看详情 */
const handleViewDetail = () => {
  emit('view-detail');
};
</script>

<style lang="scss" scoped>
.chart-card {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  border: none;
  border-radius: 4px;
  background: #fff;

  :deep(.el-card__header) {
    flex-shrink: 0;
    padding: 12px 16px 4px;
    border-bottom: none;
  }

  :deep(.el-card__body) {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
    padding: 8px 16px 16px;
  }
}

.chart-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 24px;
}

.chart-title {
  flex-shrink: 0;
  color: #000;
  font-size: 16px;
  font-weight: 400;
  line-height: 24px;
}

.detail-link {
  padding: 0;
  color: #999;
  font-size: 14px;
  line-height: 24px;
  background: none;
  border: none;
  cursor: pointer;

  &:hover {
    color: #177fff;
  }
}

.summary-list {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 12px;
  min-height: 0;
}

.summary-row {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 12px;
  min-height: 0;
  padding: 0 16px;
  background: #fafafa;
  border-radius: 4px;
}

.summary-row__icon {
  flex-shrink: 0;
  width: 34px;
  height: 34px;
  object-fit: contain;
}

.summary-row__main {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.summary-row__label {
  color: #000;
  font-size: 16px;
  font-weight: 500;
  line-height: 28px;
}

.summary-row__value {
  color: #333;
  font-size: 16px;
  font-weight: 500;
  line-height: 28px;
}

.summary-row__percent {
  flex-shrink: 0;
  color: #333;
  font-size: 16px;
  font-weight: 500;
  line-height: 28px;
}
</style>
