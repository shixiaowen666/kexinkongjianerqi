<!--
  标题：      merchantHall/components/detail/index.vue
  功能：      数商大厅详情：展示数商基本信息与其发布的数据产品列表
  说明：      计量单位走本地常量 LISTING_PRICING_UNIT，避免远程字典请求；产品类型等仍走 useDict
  当前版本：  1.1
  创建人：    黄斌斌
  创建信息：  Created by 黄斌斌 on 2026-09-16
  修改记录：
  修改人：    沈鑫
    -  2026-12-15：计量单位由 listing_pricing_unit 字典改为本地常量 LISTING_PRICING_UNIT，补齐文件头信息块
-->
<template>
  <div class="merchant-detail">
    <div v-loading="loading" class="merchant-detail__inner">
      <template v-if="merchant">
        <article class="detail-header">
          <el-button type="primary" link class="order-back" @click="() => router.back()">
            <el-icon class="order-back__icon"><Back /></el-icon>
            <span class="order-back__text">返回</span>
          </el-button>
          <div class="detail-header__top">
            <img class="detail-header__avatar" :src="merchant.logoFileUrl || defaultMerchantLogo" :alt="merchant.name" />
            <div class="detail-header__intro">
              <div class="detail-header__head">
                <h1 class="detail-header__name">{{ displayText(merchant.name) }}</h1>
              </div>
              <p class="detail-header__identity">数商身份标识：{{ displayText(merchant.identityId) }}</p>
              <p class="detail-header__desc">公司简介：{{ displayText(merchant.desc) }}</p>
            </div>
          </div>
          <div class="detail-header__info">
            <div class="detail-header__info-col">
              <div class="info-row">
                <span class="info-row__label">主体类型：</span>
                <span class="info-row__value">{{ getDictLabel(merchant.type, dt_org_type) || '无' }}</span>
              </div>
              <div class="info-row">
                <span class="info-row__label">联系方式：</span>
                <span class="info-row__value">{{ displayText(merchant.contact) }}</span>
              </div>
              <div class="info-row">
                <span class="info-row__label">法定代表人：</span>
                <span class="info-row__value">{{ displayText(merchant.legalPerson) }}</span>
              </div>
              <div class="info-row">
                <span class="info-row__label">实名认证等级：</span>
                <span class="info-row__value">{{ getDictLabel(merchant.authLevel, dt_auth_level) || '无' }}</span>
              </div>
              <!-- <div class="info-row">
                <span class="info-row__label">实名认证时间：</span>
                <span class="info-row__value">{{ displayText(merchant.authDate) }}</span>
              </div> -->
            </div>
            <div class="detail-header__info-col">
              <div class="info-row">
                <span class="info-row__label">社会信用代码：</span>
                <span class="info-row__value">{{ displayText(merchant.socialCreditCode) }}</span>
              </div>
              <div class="info-row">
                <span class="info-row__label">成立日期：</span>
                <span class="info-row__value">{{ displayText(merchant.registeredDate) }}</span>
              </div>
              <div class="info-row">
                <span class="info-row__label">注册资金：</span>
                <span class="info-row__value">{{ registeredAmountText }}</span>
              </div>
              <div class="info-row">
                <span class="info-row__label">注册地址：</span>
                <span class="info-row__value">{{ displayText(merchant.address) }}</span>
              </div>
              <div class="info-row">
                <span class="info-row__label">经营期限：</span>
                <span class="info-row__value">{{ businessTermText }}</span>
              </div>
            </div>
          </div>
        </article>

        <article v-for="product in merchant.publishProducts" :key="product.id" class="product-card" @click="handleDetail(product)">
          <div class="product-card__body">
            <div class="product-card__head">
              <div class="product-card__name">{{ displayText(product.name) }}</div>
              <span v-if="product.type" class="product-card__tag">{{ getDictLabel(product.type, product_type) }}</span>
            </div>
            <p class="product-card__desc">{{ displayText(product.desc) }}</p>
          </div>
          <div class="product-card__side">
            <div class="product-card__price">
              <template v-if="hasPrice(product)">
                <span class="product-card__price-symbol">¥</span>
                <span class="product-card__price-amount">{{ formatPrice(product.price) }}</span>
                <span class="product-card__price-unit">
                  {{ getDictLabel(product.pricingUnit, LISTING_PRICING_UNIT) }}
                </span>
              </template>
              <span v-else class="product-card__price-text">面议</span>
            </div>
            <button class="product-card__btn" type="button" @click.stop="handleConsult(product)">售前咨询</button>
          </div>
        </article>
      </template>
    </div>

    <!-- 售前咨询弹框 -->
    <ConsultDialog ref="consultDialogRef" />
  </div>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router';
import { getDemandDetail } from '@/api/portal/merchantHall';
import { DemandListItem } from '@/api/portal/merchantHall/types';
import { getDictLabel, LISTING_PRICING_UNIT } from '@/utils/dict';
import ConsultDialog from '@/views/portal/tradingfloor/components/consult/index.vue';
import defaultMerchantLogo from '@/assets/images/data_quotientLogo.png';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
// 主体类型
const { dt_org_type } = toRefs<any>(proxy?.useDict('dt_org_type'));
// 产品类型
const { product_type } = toRefs<any>(proxy?.useDict('product_type'));
// 认证等级
const { dt_auth_level } = toRefs<any>(proxy?.useDict('dt_auth_level'));
const route = useRoute();
const router = useRouter();
const consultDialogRef = ref<InstanceType<typeof ConsultDialog>>();
const merchant = ref<DemandListItem | null>(null);
const loading = ref(true);

/** 空值统一展示「无」 */
const displayText = (value?: string | number | null) => (value === undefined || value === null || value === '' ? '无' : String(value));

/** 注册资金（单位：万元） */
const registeredAmountText = computed(() => {
  const amount = merchant.value?.registeredAmount;
  if (amount === undefined || amount === null) return '无';
  return `${amount} 万元`;
});

/** 经营期限：起始日期 - 结束日期/长期 */
const businessTermText = computed(() => {
  const data = merchant.value;
  if (!data) return '无';
  const start = data.operateStartDate;
  const end = String(data.businessTermLongTerm ?? '') === '1' ? '长期' : data.operateEndDate;
  if (!start && !end) return '无';
  return `${start || '无'} - ${end || '无'}`;
});

/** 是否展示价格（价格为 0 时也应展示） */
const hasPrice = (product: DemandListItem['publishProducts'][0]) => product.price !== undefined && product.price !== null && !!product.pricingUnit;

const formatPrice = (price: number | string) => {
  const num = Number(price);
  if (Number.isNaN(num)) return String(price);
  return num.toLocaleString('zh-CN');
};

// 获取详情
const getDetail = async () => {
  loading.value = true;
  try {
    const id = route.params.id as string;
    const res = await getDemandDetail(id);
    merchant.value = res.data;
  } finally {
    loading.value = false;
  }
};

// 售前咨询
const handleConsult = (product: DemandListItem['publishProducts'][0]) => {
  if (!merchant.value) return;
  consultDialogRef.value?.open({
    productId: product.id,
    dataType: 1,
    productName: product.name,
    company: product.provider
  });
};

// 查看详情
const handleDetail = (product: DemandListItem['publishProducts'][0]) => {
  router.push({
    name: 'PortalTradeDetail',
    params: { id: product.id }
  });
};

// 初始化
onMounted(() => {
  getDetail();
});
</script>

<style src="./index.scss" scoped></style>
