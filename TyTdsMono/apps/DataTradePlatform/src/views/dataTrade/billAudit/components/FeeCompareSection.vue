<!--
  标题：         FeeCompareSection.vue
  功能：         账单审核详情 - 服务费调整前后对比
  说明：         根据服务费调整前后的数据，计算出服务费调整的金额和比例，并展示在页面上
  当前版本：     1.2
  创建信息：     Created by 姚磊 on 2026-08-06
  修改记录：     调整前/调整后卡片顶部补充账期展示
-->
<template>
  <div class="fee-compare-wrap">
    <div class="card-title">服务费调整</div>
    <div class="info-card service-fee-compare-section">
      <div v-for="card in cards" :key="card.key" class="service-fee-compare-item">
        <div class="service-fee-item-title">
          <img src="@/assets/images/Group_223.png" alt="" class="service-fee-icon" />
          <span>{{ card.title }}</span>
        </div>
        <div class="service-fee-card">
          <div class="service-fee-row">
            <span class="service-fee-label">账期</span>
            <span>{{ formatCell(card.billPeriod) }}</span>
          </div>
          <div class="service-fee-row">
            <span class="service-fee-label">账期金额</span>
            <strong>{{ formatCell(card.orderAmount) }}</strong>
          </div>
          <div class="service-fee-row">
            <span class="service-fee-label">收取方式</span>
            <span>{{ formatCell(card.chargeType) }}</span>
          </div>
          <div class="service-fee-row service-fee-row--fee">
            <span class="service-fee-label-with-icon">
              <span>提供方服务费</span>
              <img v-if="card.sellerTrend === 'up'" src="@/assets/images/shangsheng.png" alt="" class="service-fee-change-icon" />
              <img v-else-if="card.sellerTrend === 'down'" src="@/assets/images/xiajiang.png" alt="" class="service-fee-change-icon" />
            </span>
            <strong>{{ card.sellerRate }}</strong>
            <span>{{ card.sellerAmount }}</span>
          </div>
          <div class="service-fee-row service-fee-row--fee">
            <span class="service-fee-label-with-icon">
              <span>使用方服务费</span>
              <img v-if="card.buyerTrend === 'up'" src="@/assets/images/shangsheng.png" alt="" class="service-fee-change-icon" />
              <img v-else-if="card.buyerTrend === 'down'" src="@/assets/images/xiajiang.png" alt="" class="service-fee-change-icon" />
            </span>
            <strong>{{ card.buyerRate }}</strong>
            <span>{{ card.buyerAmount }}</span>
          </div>
          <div class="service-fee-row service-fee-total-row">
            <span class="service-fee-label">总服务费</span>
            <strong>{{ formatCell(card.totalServiceFee) }}</strong>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup name="BillAuditFeeCompareSection">
import { computed } from 'vue';
import type { BillServiceFeeCompareVo, BillServiceFeeSnapshotVo } from '@/api/dataManagement/billAudit/types';

const props = defineProps<{
  feeCompare?: BillServiceFeeCompareVo | null;
  /** 详情页账期兜底（快照与 feeCompare 均无值时） */
  billPeriod?: string;
}>();

type FeeSnap = BillServiceFeeSnapshotVo;
type Trend = 'up' | 'down' | '';

interface FeeCompareCardView {
  key: 'before' | 'after';
  title: string;
  billPeriod: string;
  orderAmount: string;
  chargeType: string;
  sellerRate: string;
  sellerAmount: string;
  buyerRate: string;
  buyerAmount: string;
  totalServiceFee: string;
  sellerTrend: Trend;
  buyerTrend: Trend;
}

/** 空值占位文本（展示字段为空时统一展示「无」） */
const EMPTY_PLACEHOLDER = '无';

/** 展示文本：null/undefined/空字符串统一展示「无」 */
const formatCell = (value?: string | number | null) => {
  if (value === undefined || value === null) return EMPTY_PLACEHOLDER;
  if (typeof value === 'string' && value.trim() === '') return EMPTY_PLACEHOLDER;
  return value;
};

const formatAmount = (amount?: number | string) => {
  if (amount === undefined || amount === null || amount === '') return '';
  const num = Number(amount);
  if (Number.isNaN(num)) return String(amount);
  return num.toLocaleString('zh-CN', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
};

const formatAmountText = (amount?: number | string) => {
  const text = formatAmount(amount);
  return text ? `¥${text}` : '';
};

/** 账期展示：2026-07 → 2026年-7月；季度/半年/年原样补「年」 */
const formatBillPeriod = (period?: string) => {
  if (!period) return '';
  const monthMatch = /^(\d{4})-(\d{1,2})$/.exec(period);
  if (monthMatch) {
    return `${monthMatch[1]}年-${Number(monthMatch[2])}月`;
  }
  const quarterMatch = /^(\d{4})-Q([1-4])$/i.exec(period);
  if (quarterMatch) {
    return `${quarterMatch[1]}年Q${quarterMatch[2]}`;
  }
  const halfMatch = /^(\d{4})-H([12])$/i.exec(period);
  if (halfMatch) {
    return `${halfMatch[1]}年H${halfMatch[2]}`;
  }
  if (/^\d{4}$/.test(period)) {
    return `${period}年`;
  }
  return period;
};

const formatProportion = (proportion?: number | string) => {
  if (proportion === undefined || proportion === null || proportion === '') return '';
  const num = Number(proportion);
  if (Number.isNaN(num)) return String(proportion);
  return `${num.toFixed(1)}%`;
};

const toNum = (value?: number | string) => {
  if (value === undefined || value === null || value === '') return NaN;
  return Number(value);
};

const calcTrend = (afterVal?: number | string, beforeVal?: number | string): Trend => {
  const a = toNum(afterVal);
  const b = toNum(beforeVal);
  if (Number.isNaN(a) || Number.isNaN(b) || a === b) return '';
  return a > b ? 'up' : 'down';
};

const formatParty = (snap?: FeeSnap, side: 'seller' | 'buyer' = 'seller') => {
  if (!snap) return { rate: '', amount: '' };
  const proportion = side === 'seller' ? snap.sellerFeeProportion : snap.buyerFeeProportion;
  const amount = side === 'seller' ? snap.sellerFeeAmount : snap.buyerFeeAmount;
  const amountText = formatAmountText(amount);
  const isRatio = String(snap.feeType || '') === '1' || !!snap.feeTypeName?.includes('比例');
  if (isRatio) {
    return {
      rate: formatProportion(proportion) || '',
      amount: amountText ? `(${amountText})` : ''
    };
  }
  return { rate: '', amount: amountText };
};

const buildCard = (
  key: 'before' | 'after',
  title: string,
  snap: FeeSnap | undefined,
  fallbackPeriod?: string,
  beforeSnap?: FeeSnap
): FeeCompareCardView => {
  const seller = formatParty(snap, 'seller');
  const buyer = formatParty(snap, 'buyer');
  const showTrend = key === 'after' && !!beforeSnap;
  return {
    key,
    title,
    billPeriod: formatBillPeriod(snap?.billPeriod || fallbackPeriod) || '',
    orderAmount: formatAmountText(snap?.billAmount) || '',
    chargeType: snap?.feeTypeName || '',
    sellerRate: seller.rate,
    sellerAmount: seller.amount,
    buyerRate: buyer.rate,
    buyerAmount: buyer.amount,
    totalServiceFee: formatAmountText(snap?.totalFeeAmount) || '',
    sellerTrend: showTrend
      ? calcTrend(snap?.sellerFeeProportion ?? snap?.sellerFeeAmount, beforeSnap?.sellerFeeProportion ?? beforeSnap?.sellerFeeAmount)
      : '',
    buyerTrend: showTrend
      ? calcTrend(snap?.buyerFeeProportion ?? snap?.buyerFeeAmount, beforeSnap?.buyerFeeProportion ?? beforeSnap?.buyerFeeAmount)
      : ''
  };
};

const cards = computed<FeeCompareCardView[]>(() => {
  const compare = props.feeCompare;
  if (!compare) return [];
  const fallbackPeriod = compare.billPeriod || props.billPeriod;
  const list: FeeCompareCardView[] = [];
  if (compare.before) {
    list.push(buildCard('before', '调整前', compare.before, fallbackPeriod));
  }
  if (compare.after) {
    list.push(buildCard('after', '调整后', compare.after, fallbackPeriod, compare.before));
  }
  return list;
});
</script>

<style scoped lang="scss">
.fee-compare-wrap {
  margin-top: 0;
}

.card-title {
  position: relative;
  margin: 0;
  padding: 16px 20px 16px 30px;
  color: #333333;
  font-size: 18px;
  font-weight: 600;
  line-height: 24px;
  background: #fafafa;

  &::before {
    position: absolute;
    top: 50%;
    left: 16px;
    width: 3px;
    height: 16px;
    background: #177fff;
    border-radius: 1px;
    transform: translateY(-50%);
    content: '';
  }
}

.info-card {
  box-sizing: border-box;
}

.service-fee-compare-section {
  display: flex;
  gap: 26px;
  padding: 24px 22px;
  background: #ffffff;
  border-radius: 8px;
}

.service-fee-item-title {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 22px;
  margin-bottom: 16px;
  font-size: 16px;
  color: #333333;
  line-height: 22px;
}

.service-fee-icon {
  width: 26px;
  height: 26px;
}

.service-fee-card {
  width: 427px;
  padding-bottom: 0;
  background: #ffffff;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.09);
  border-radius: 8px;
  box-sizing: border-box;
  overflow: hidden;
}

.service-fee-row {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  column-gap: 10px;
  min-height: 22px;
  margin-top: 16px;
  padding-left: 16px;
  padding-right: 16px;
  font-size: 14px;
  color: #555555;
  line-height: 22px;
}

.service-fee-row--fee {
  grid-template-columns: 1fr auto auto;
}

.service-fee-label {
  color: #555555;
}

.service-fee-label-with-icon {
  display: flex;
  align-items: center;
  gap: 15px;
  color: #555555;
}

.service-fee-change-icon {
  width: 16px;
  height: 16px;
}

.service-fee-total-row {
  height: 36px;
  margin-top: 16px;
  margin-bottom: 0;
  background: #e8f2ff;
}
</style>
