<!--
  标题：      spacePortal/components/PartnerCard.vue
  功能：      数商卡片：64 Logo + 名称 + 等级 sp-tag → 「入驻时间 / 主体类型 / 所在地」行 → 2 行简介 → 能力 sp-tag--grey 列表 → 底栏「在架产品 / 评分 ｜ 查看主页」
  说明：      【阶段 2 UI】按《门户UI.zip》数据市场-数商大厅.png：套 sp-obj-card 骨架（积木见 @trustspace/styles/portal-page.scss）；
              空间推荐伙伴套 is-recommend + __badge「推荐」。联系方式后端已脱敏且本卡不展示；点击整卡 emit('open') 打开主页抽屉。
              保留 .pcard 作为 E2E 别名（e2e_w2_portal.py 第 8 步）。颜色全部 var(--sp-*)，不写死。
  当前版本：   3.0
  创建信息：   AI研发（W2） 2026-12-11
  修改记录：   2026-12-13 AI研发（W2）阶段 2 UI 改版 R6：按数商大厅设计稿重排
-->
<template>
  <div class="sp-obj-card pcard" :class="{ 'is-recommend': item.recommended }" @click="emit('open', item)">
    <span v-if="item.recommended" class="sp-obj-card__badge"><el-icon><medal /></el-icon>推荐</span>
    <div class="sp-obj-card__head">
      <img v-if="item.logoUrl" :src="item.logoUrl" class="sp-obj-card__logo pcard__logo" alt="" />
      <span v-else class="sp-obj-card__logo sp-obj-card__logo--text pcard__logo">{{ (item.displayName || item.partnerName)[0] }}</span>
      <div class="sp-obj-card__head-main">
        <div class="pcard__title-row">
          <div class="sp-obj-card__title pcard__name" :title="item.partnerName">{{ item.displayName || item.partnerName }}</div>
          <span class="sp-tag" :class="levelClass">{{ label(PARTNER_LEVEL_LABEL, item.partnerLevel) }}</span>
        </div>
        <div class="sp-obj-card__source pcard__meta">
          <span><em>入驻时间</em>{{ fmtDate(item.coopStartDate) || '—' }}</span>
          <span><em>主体类型</em>{{ label(SUBJECT_TYPE_LABEL, item.subjectType) }}</span>
          <span v-if="item.regionCity"><em>所在地</em>{{ item.regionCity }}</span>
        </div>
      </div>
    </div>
    <div class="sp-obj-card__desc">{{ item.intro || item.capabilityDesc || '暂无简介' }}</div>
    <div class="sp-obj-card__tags">
      <span v-for="r in item.roles" :key="r" class="sp-tag">{{ label(PARTNER_ROLE_LABEL, r) }}</span>
      <span v-for="t in item.capabilityTags.slice(0, 5)" :key="t" class="sp-tag sp-tag--grey">{{ t }}</span>
      <span v-if="!item.capabilityTags.length && !item.roles.length" class="sp-tag sp-tag--grey">暂无能力标签</span>
    </div>
    <div class="sp-obj-card__foot">
      <span class="sp-obj-card__stats">
        <span><el-icon><goods /></el-icon>在架产品 <b>{{ item.productCount ?? 0 }}</b></span>
        <span><el-icon><star-filled /></el-icon>评分 <b>{{ item.ratingScore ? Number(item.ratingScore).toFixed(1) : '—' }}</b></span>
        <span><el-icon><view /></el-icon>{{ fmtCount(item.visitCount) }}</span>
      </span>
      <span class="pcard__more">查看主页<el-icon><arrow-right /></el-icon></span>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { PortalPartnerVo } from '@sx2b/api/trustspace/portal/types';
import { fmtCount, fmtDate } from '@sx2b/utils/trustspace/format';
import { PARTNER_LEVEL_LABEL, PARTNER_ROLE_LABEL, SUBJECT_TYPE_LABEL, label } from './portalLabels';

const props = defineProps<{ item: PortalPartnerVo }>();
const emit = defineEmits<{ (e: 'open', item: PortalPartnerVo): void }>();
/** 等级标签：战略橙 / 核心紫 / 普通灰 */
const levelClass = computed(() => (props.item.partnerLevel === 'STRATEGIC' ? 'sp-tag--orange' : props.item.partnerLevel === 'CORE' ? '' : 'sp-tag--grey'));
</script>

<style lang="scss" scoped>
.pcard__title-row {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  .sp-tag {
    flex-shrink: 0;
  }
}
.pcard__name {
  flex: 1;
  min-width: 0;
}
.pcard__meta {
  flex-wrap: wrap;
  gap: 4px 18px;
  em {
    font-style: normal;
    margin-right: 6px;
    color: var(--sp-text-secondary);
  }
}
.pcard__more {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  font-size: 13px;
  color: var(--sp-brand);
  white-space: nowrap;
}
</style>
