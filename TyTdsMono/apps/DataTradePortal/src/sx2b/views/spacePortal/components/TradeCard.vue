<!--
  标题：      spacePortal/components/TradeCard.vue
  功能：      交易大厅 / 首页 热门产品 统一卡片（产品 / 资源）：Logo 方块 + 标题 + 来源 + 2 行简介 + 标签（子类型 / 交付或更新频率）+ 价格 / 成交·浏览
  说明：      点击进入 /space/:code/trade/product/:id 或 /trade/resource/:id。
              【阶段 2 UI】按《门户UI.zip》数据产品 / 数据资源卡片：两列、64px Logo、18px 标题、来源行带认证图标、
              紫标签 #f1ebff + 灰标签 #f3f3f3、底栏「¥价格 / 单位 ｜ 已售 N」；热门（HOT）卡片套推荐态（#ffe8bb 边 + #ef6913 角标）。
              样式全部来自 @trustspace/styles/portal-page.scss 的 .sp-obj-card 积木；本文件仅保留 .tcard / .tcard__price.is-neg 作为 E2E 别名。
  当前版本：   3.0
  创建信息：   AI研发（W2） 2026-12-11
  修改记录：
    - 2026-12-13：阶段 2 UI 改版，套用 zip 卡片视觉（架构师）
-->
<template>
  <div class="sp-obj-card tcard" :class="[`tcard--${item.objType.toLowerCase()}`, { 'is-recommend': item.heatTag === 'HOT' }]" @click="open">
    <span v-if="item.heatTag === 'HOT'" class="sp-obj-card__badge"><el-icon><medal /></el-icon>推荐</span>
    <div class="sp-obj-card__head">
      <span class="sp-obj-card__logo sp-obj-card__logo--text">{{ initial }}</span>
      <div class="sp-obj-card__head-main">
        <div class="sp-obj-card__title" :title="item.objName">{{ item.objName }}</div>
        <div class="sp-obj-card__source">
          <el-icon><circle-check-filled /></el-icon>
          <span>来源：{{ item.subjectName || '—' }}</span>
          <span v-if="item.heatTag && item.heatTag !== 'HOT'" class="sp-tag sp-tag--orange tcard__heat">{{ label(HEAT_TAG_LABEL, item.heatTag) }}</span>
        </div>
      </div>
    </div>
    <div class="sp-obj-card__desc">{{ item.summary || item.shelfDesc || '暂无简介' }}</div>
    <div class="sp-obj-card__tags">
      <span class="sp-tag">{{ subTypeLabel(item.objType, item.objSubType) }}</span>
      <span class="sp-tag sp-tag--grey">{{ label(OBJ_TYPE_LABEL, item.objType) }}</span>
      <span v-if="item.objType === 'PRODUCT' && item.deliveryMode" class="sp-tag sp-tag--grey">{{ item.deliveryMode }}</span>
      <span v-if="item.objType === 'RESOURCE' && item.updateFreq" class="sp-tag sp-tag--grey">更新：{{ item.updateFreq }}</span>
      <span v-if="item.objType === 'RESOURCE' && item.dataScale" class="sp-tag sp-tag--grey">规模：{{ item.dataScale }}</span>
    </div>
    <div class="sp-obj-card__foot">
      <span class="sp-obj-card__price tcard__price" :class="{ 'is-neg': !isFixed }">{{ priceText }}</span>
      <span class="sp-obj-card__stats">
        <span v-if="item.objType === 'PRODUCT'"><el-icon><document /></el-icon>已售：{{ fmtCount(item.tradeCount) }}</span>
        <span><el-icon><view /></el-icon>{{ fmtCount(item.visitCount) }}</span>
        <span v-if="item.reviewScore"><el-icon><star-filled /></el-icon>{{ Number(item.reviewScore).toFixed(1) }}</span>
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { PortalTradeItemVo } from '@sx2b/api/trustspace/portal/types';
import { fmtCount, fmtPrice } from '@sx2b/utils/trustspace/format';
import { HEAT_TAG_LABEL, OBJ_TYPE_LABEL, label, subTypeLabel } from './portalLabels';

const props = defineProps<{ item: PortalTradeItemVo; slug: string }>();
const router = useRouter();
const isFixed = computed(() => props.item.priceType === 'FIXED' && props.item.price !== null && props.item.price !== undefined);
const priceText = computed(() => fmtPrice(props.item.priceType, props.item.price, props.item.priceUnit));
/** Logo 占位：取对象名首字 */
const initial = computed(() => (props.item.objName || '数').trim().charAt(0));
const open = () => router.push(`/space/${props.slug}/trade/${props.item.objType === 'RESOURCE' ? 'resource' : 'product'}/${props.item.objId}`);
</script>
