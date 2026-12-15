<template>
  <section class="core-products">
    <div class="core-products__inner">
      <SectionTitle title="推荐产品" subtitle="精选高质量数据产品，覆盖多个行业领域" />

      <div class="core-products__grid">
        <div v-for="product in productList" :key="product.prodId" class="product-card">
          <div class="product-card__body">
            <div class="product-card__title">{{ product.productName }}</div>
            <div class="product-card__company">
              <img class="product-card__company-icon" :src="titleIcon" alt="" />
              <span class="product-card__company-name">{{ product.providerName }}</span>
            </div>
            <p class="product-card__desc">{{ product.productDesc }}</p>
          </div>

          <div class="product-card__bottom">
            <div class="product-card__bottom-slider">
              <div class="product-card__footer">
                <div class="product-card__price">
                  <template v-if="product.pricingAmount && product.pricingUnit">
                    <span class="product-card__price-symbol">¥</span>
                    <span class="product-card__price-amount">{{ product.pricingAmount }}</span>
                    <span class="product-card__price-unit">{{ getPricingUnitLabel(product.pricingUnit) }}</span>
                  </template>
                  <span v-else class="product-card__price-text">面议</span>
                </div>
                <span class="product-card__sold">已售：{{ product.saleCount ?? 0 }}</span>
              </div>

              <div class="product-card__actions">
                <button type="button" class="product-card__order-btn" @click.stop="handleOrder(product)">立即订购</button>
                <button type="button" class="product-card__detail-btn" @click.stop="handleViewDetail(product)">查看详情</button>
                <button type="button" class="product-card__cart-btn" aria-label="加入购物车" @click.stop="handleAddCart(product)">
                  <img class="product-card__cart-icon" :src="shopCarIconRaw" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessageBox } from 'element-plus';
import titleIcon from '@/assets/images/titleIcon.png';
import shopCarIconRaw from '@/assets/images/shopCarIcon.png';
import SectionTitle from './SectionTitle.vue';
import { getZoneProducts } from '@/api/portal/specialArea';
import type { RemoteSpecialZoneProductVo } from '@/api/portal/specialArea/types';
import { useUserStore } from '@/store/modules/user';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { listing_pricing_unit } = toRefs<any>(proxy?.useDict('listing_pricing_unit'));

const router = useRouter();
const userStore = useUserStore();

const productList = ref<RemoteSpecialZoneProductVo[]>([]);

/** 计量单位字典转中文 */
const getPricingUnitLabel = (unit?: string) => {
  if (!unit) return '';
  return listing_pricing_unit.value?.find((item: DictDataOption) => String(item.value) === String(unit))?.label || unit;
};

/** 拉取已推荐的专区产品列表 */
const fetchProducts = async () => {
  try {
    const res = await getZoneProducts();
    productList.value = (res as any).rows ?? [];
  } catch (e) {
    console.error('获取专区产品列表失败', e);
    productList.value = [];
  }
};

onMounted(() => {
  fetchProducts();
});

const handleOrder = (product: RemoteSpecialZoneProductVo) => {
  // 检查是否有买方身份
  if (!userStore.roles.includes('BuyerUser')) {
    ElMessageBox.alert('您当前账号没有买方身份，无法下单。请联系管理员开通买方权限。', '提示', {
      confirmButtonText: '确定',
      type: 'warning'
    });
    return;
  }

  router.push({ name: 'PortalTradeOrder', params: { id: product.prodId } });
};

const handleViewDetail = (product: RemoteSpecialZoneProductVo) => {
  router.push({ name: 'PortalTradeDetail', params: { id: product.prodId } });
};

const handleAddCart = (_product: RemoteSpecialZoneProductVo) => {
  router.push({ name: 'PortalTradeCart' });
};
</script>

<style lang="scss" scoped>
.core-products {
  box-sizing: border-box;
  padding: 64px 24px 59px;
  background: #edf4ff;

  :deep(.section-title) {
    margin-bottom: 25px;
  }
}

.core-products__inner {
  width: 1550px;
  max-width: 100%;
  margin: 0 auto;
}

.core-products__grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 34px 18px;
  justify-content: center;
}

.product-card {
  width: 100%;
  padding: 24px;
  border-radius: 12px;
  background: #ffffff;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.product-card__body {
  flex-shrink: 0;
  padding: 16px;
  border-radius: 8px;
  background: #fafafa;
}

.product-card__title {
  margin: 0 0 6px;
  font-weight: 400;
  color: #262626;
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 22px;
  color: #262626;
  line-height: 30px;
  text-align: left;
  font-style: normal;
  text-transform: none;
  // 超出部分省略号
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.product-card__company {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 16px;
}

.product-card__company-icon {
  flex-shrink: 0;
  width: 24px;
  height: 24px;
  object-fit: contain;
}

.product-card__company-name {
  font-weight: 400;
  color: #999999;
  line-height: 1.4;
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 16px;
  color: #999999;
  line-height: 22px;
  text-align: left;
  font-style: normal;
  text-transform: none;
}

.product-card__desc {
  margin: 0;
  font-size: 16px;
  font-weight: 400;
  line-height: 1.6;
  color: #999999;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.product-card__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 16px 0 auto;
}

.product-card__tag {
  padding: 4px 10px;
  border-radius: 4px;
  background: #f0f0f0;
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 16px;
  color: #262626;
  line-height: 22px;
  text-align: left;
  font-style: normal;
  text-transform: none;
}

.product-card__bottom {
  flex-shrink: 0;
  height: 44px;
  margin-top: 16px;
  overflow: hidden;
}

.product-card__bottom-slider {
  display: flex;
  flex-direction: column;
  transition: transform 0.3s ease;
}

.product-card__footer {
  flex-shrink: 0;
  height: 44px;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  align-items: center;
}

.product-card__actions {
  flex-shrink: 0;
  height: 44px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.product-card:hover {
  .product-card__bottom-slider {
    transform: translateY(-44px);
  }
}

.product-card__order-btn {
  flex-shrink: 0;
  width: 146px;
  height: 44px;
  padding: 0;
  border: none;
  border-radius: 8px;
  background: #177fff;
  font-size: 16px;
  font-weight: 400;
  color: #ffffff;
  cursor: pointer;
  transition: background 0.2s;

  &:hover {
    background: #0f6fe0;
  }
}

.product-card__detail-btn {
  flex-shrink: 0;
  box-sizing: border-box;
  width: 104px;
  height: 44px;
  padding: 0;
  border: 1px solid #dadde6;
  border-radius: 8px;
  background: #f0f0f0;
  font-size: 16px;
  font-weight: 400;
  color: #262626;
  cursor: pointer;
  transition: background 0.2s;

  &:hover {
    background: #e8e8e8;
  }
}

.product-card__cart-btn {
  flex-shrink: 0;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 44px;
  padding: 0;
  border: 1px solid #dadde6;
  border-radius: 8px;
  background: #f0f0f0;
  cursor: pointer;
  transition: background 0.2s;

  :deep(svg) {
    width: 24px;
    height: 24px;
    display: block;
  }

  .product-card__cart-icon {
    width: 24px;
    height: 24px;
    display: flex;
    align-items: center;
    justify-content: center;
    line-height: 0;
  }

  &:hover {
    background: #e8e8e8;
  }
}

.product-card__price {
  display: flex;
  align-items: baseline;
  gap: 2px;
  color: #262626;
}

.product-card__price-symbol {
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 24px;
  color: #262626;
  line-height: 33px;
  text-align: left;
  text-transform: none;
  font-weight: 500;
}

.product-card__price-amount {
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: 500;
  font-size: 32px;
  color: #262626;
  line-height: 44px;
  text-align: left;
  text-transform: none;
}

.product-card__price-unit {
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 19px;
  color: #262626;
  line-height: 26px;
  text-align: left;
  font-style: normal;
  text-transform: none;
}

.product-card__price-text {
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 32px;
  color: #262626;
  line-height: 44px;
  text-align: left;
  font-style: normal;
  text-transform: none;
  font-weight: 500;
}
.product-card__sold {
  font-size: 12px;
  font-weight: 400;
  color: #999999;
  line-height: 1;
}

@media (max-width: 1600px) {
  .core-products__grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 1200px) {
  .core-products__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 992px) {
  .core-products__grid {
    grid-template-columns: minmax(0, 1fr);
    justify-content: center;
  }

  .product-card {
    max-width: none;
  }
}

@media (max-width: 576px) {
  .core-products__grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
