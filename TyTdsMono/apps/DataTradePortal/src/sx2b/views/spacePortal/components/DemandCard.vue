<!--
  标题：      spacePortal/components/DemandCard.vue
  功能：      需求卡片：标题 18px + 状态 sp-status → 需求编号 / 提出方（脱敏）行 → 2 行描述 → sp-tag（类型紫 / 行业灰 / 紧急度）→ 底栏：预算 · 截止 ｜ 响应数
  说明：      【阶段 2 UI】按《门户UI.zip》数据市场-需求大厅.png：套 sp-obj-card 骨架（积木见 @trustspace/styles/portal-page.scss），
              状态三色 sp-status（待响应 --open / 对接中 --doing / 已关闭 --closed）；点击进入 /space/:code/demand/:id。
              保留 .dcard 作为 E2E 别名（e2e_w2_portal.py 第 3 步）。颜色全部 var(--sp-*)，不写死。
  当前版本：   3.0
  创建信息：   AI研发（W2） 2026-12-11
  修改记录：   2026-12-13 AI研发（W2）阶段 2 UI 改版 R6：按需求大厅设计稿重排
-->
<template>
  <div class="sp-obj-card dcard" :class="{ 'is-recommend': item.urgency === 'URGENT' }" @click="$router.push(`/space/${slug}/demand/${item.demandId}`)">
    <span v-if="item.urgency === 'URGENT'" class="sp-obj-card__badge"><el-icon><alarm-clock /></el-icon>紧急</span>
    <div class="sp-obj-card__head dcard__head">
      <div class="sp-obj-card__head-main">
        <div class="sp-obj-card__title dcard__title" :title="item.demandName">{{ item.demandName }}</div>
        <div class="sp-obj-card__source">
          <el-icon><document /></el-icon>
          <span>{{ item.demandNo || '—' }}</span>
          <span class="dcard__sep">·</span>
          <span>需求方：{{ item.proposerName || '—' }}</span>
        </div>
      </div>
      <span class="sp-status dcard__status" :class="statusClass">{{ statusText }}</span>
    </div>
    <div class="sp-obj-card__desc">{{ item.description || item.shelfDesc || '暂无描述' }}</div>
    <div class="sp-obj-card__tags">
      <span class="sp-tag">{{ label(DEMAND_TYPE_LABEL, item.demandType) }}</span>
      <span v-if="industryName" class="sp-tag sp-tag--grey">{{ industryName }}</span>
      <span v-if="item.urgency && item.urgency !== 'URGENT'" class="sp-tag" :class="item.urgency === 'HIGH' ? 'sp-tag--orange' : 'sp-tag--grey'">{{ label(URGENCY_LABEL, item.urgency) }}优先</span>
    </div>
    <div class="sp-obj-card__foot">
      <span class="sp-obj-card__price dcard__budget" :class="{ 'is-neg': !hasBudget }">{{ budget }}</span>
      <span class="sp-obj-card__stats">
        <span v-if="item.expectedDate"><el-icon><calendar /></el-icon>截止 {{ fmtDate(item.expectedDate) }}</span>
        <span><el-icon><chat-line-round /></el-icon>响应 {{ item.consultCount ?? 0 }}</span>
        <span><el-icon><view /></el-icon>{{ fmtCount(item.visitCount) }}</span>
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { PortalDemandVo } from '@sx2b/api/trustspace/portal/types';
import { industryOf } from '@sx2b/enums/trustspace';
import { fmtAmount, fmtCount, fmtDate } from '@sx2b/utils/trustspace/format';
import { DEMAND_STATUS_LABEL, DEMAND_TYPE_LABEL, URGENCY_LABEL, label } from './portalLabels';

const props = defineProps<{ item: PortalDemandVo; slug: string }>();
const hasBudget = computed(() => props.item.budgetMin != null || props.item.budgetMax != null);
const budget = computed(() => {
  const { budgetMin, budgetMax } = props.item;
  if (!hasBudget.value) return '预算面议';
  return `¥ ${fmtAmount(budgetMin ?? 0)} – ${fmtAmount(budgetMax ?? budgetMin ?? 0)}`;
});
const industryName = computed(() => industryOf(props.item.industryCode)?.name);
/** 状态三色：待响应 --open / 对接中 --doing / 已关闭 --closed（其余按已发布处理） */
const statusClass = computed(() => {
  const s = props.item.demandStatus;
  if (s === 'FOLLOWING') return 'sp-status--doing';
  if (s === 'CLOSED') return 'sp-status--closed';
  return 'sp-status--open';
});
const statusText = computed(() => label(DEMAND_STATUS_LABEL, props.item.demandStatus || 'UNCLAIMED'));
</script>

<style lang="scss" scoped>
.dcard__head {
  align-items: flex-start;
}
.dcard__status {
  flex-shrink: 0;
  margin-top: 2px;
}
.dcard__sep {
  color: var(--sp-border);
}
</style>
