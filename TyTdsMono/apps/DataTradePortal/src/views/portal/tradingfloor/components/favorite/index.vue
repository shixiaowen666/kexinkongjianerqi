<!--
  标题：      index.vue
  功能：      我的收藏页面
  说明：      展示已收藏数据产品，支持加入购物车、取消收藏、立即订购
  当前版本：   1.4
  开发信息：   Created by 黄斌斌 2026-08-10
  修改记录：
    2026-08-10  按设计稿实现我的收藏列表页
    2026-08-10  列表数据改为 getCollectList 接口
  修改人：     沈鑫
    -  2026-12-08：「立即订购」增加登录校验，未登录提示「请先登录」并跳 4A 统一认证登录页（复用 request.ts 的 redirectToUamLogin），已登录仍走买方身份校验
    -  2026-12-11：「立即订购」的前置校验统一改为复用 checkOrderEligibility，补充认证状态校验与去认证 / 去开通引导
    -  2026-12-15：计量单位由 listing_pricing_unit 字典改为本地常量 LISTING_PRICING_UNIT，移除对应 useDict 请求
-->
<template>
  <div class="favorite-page">
    <div class="favorite-page__inner">
      <section class="favorite-header">
        <el-button type="primary" link class="order-back" @click="() => router.back()">
          <el-icon class="order-back__icon"><Back /></el-icon>
          <span class="order-back__text">返回</span>
        </el-button>
        <div class="favorite-header__title">我的收藏</div>
        <div class="favorite-header__tab">
          <img class="favorite-header__tab-icon" :src="tabIcon" alt="" />
          <span class="favorite-header__tab-label">全部商品 ({{ favoriteList.length }})</span>
        </div>
        <button type="button" class="outline-btn" :disabled="!favoriteList.length" @click="handleRemove()">全部取消收藏</button>
      </section>

      <div v-loading="loading" class="favorite-list">
        <article v-for="item in favoriteList" :key="item.id" class="favorite-card">
          <div class="favorite-card__main">
            <div class="favorite-card__vendor">{{ item.dataProvider }}</div>
            <div class="favorite-card__name" :title="item.productName">{{ item.productName }}</div>
            <div class="favorite-card__desc" :title="item.description">{{ item.description }}</div>
          </div>

          <div class="favorite-card__ops">
            <button type="button" class="link-btn" @click="handleAddToCart(item)">加入购物车</button>
            <button type="button" class="link-btn" @click="handleRemove(item)">取消收藏</button>
          </div>

          <div class="favorite-card__price" :title="formatPriceTitle(item)">
            <template v-if="item.price != null">
              <span class="favorite-card__price-symbol">¥</span>
              <span class="favorite-card__price-amount">{{ item.price }}</span>
              <span class="favorite-card__price-unit">{{ LISTING_PRICING_UNIT.find((val) => val.value === item.pricingUnit)?.label }}</span>
            </template>
            <span v-else class="favorite-card__price-amount">面议</span>
          </div>

          <button type="button" class="order-btn" @click="handleOrder(item)">立即订购</button>
        </article>

        <el-empty v-if="!loading && !favoriteList.length" description="暂无收藏商品" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts" name="PortalTradeFavorite">
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import tabIcon from '@/assets/images/database.png';
import { addToCart, removeFromFavorite, getCollectList } from '@/api/portal/tradingfloor';
import { useCartStore } from '@/store/modules/cart';
import { checkOrderEligibility } from '@/utils/checkOrderEligibility';
import { LISTING_PRICING_UNIT } from '@/utils/dict';

interface FavoriteItem {
  /** 收藏记录 ID */
  id: number | string;
  productId: number | string;
  dataProvider: string;
  productName: string;
  description: string;
  price: string | number | null;
  pricingUnit: string;
}

const router = useRouter();
const cartStore = useCartStore();
const loading = ref(false);
const favoriteList = ref<FavoriteItem[]>([]);

/** 价格完整文案，用于省略时悬停展示 */
const formatPriceTitle = (item: FavoriteItem) => {
  if (item.price == null) return '面议';
  const unit = LISTING_PRICING_UNIT.find((val) => val.value === item.pricingUnit)?.label || '';
  return `¥${item.price}${unit}`;
};

/** 获取收藏列表 */
const getList = async () => {
  loading.value = true;
  try {
    const res = await getCollectList();
    const rows = (res as any).rows ?? (res as any).data ?? [];
    favoriteList.value = rows;
  } finally {
    loading.value = false;
  }
};

/** 加入购物车 */
const handleAddToCart = async (item: FavoriteItem) => {
  await addToCart({ productId: String(item.productId) });
  await cartStore.fetchCartList();
  ElMessage.success('已加入购物车');
};

/** 取消收藏 */
const handleRemove = async (item?: FavoriteItem) => {
  const id = item?.productId;
  if (id) {
    await removeFromFavorite({
      itemIds: [id],
      dataType: 1
    });
  } else {
    await ElMessageBox.confirm('确认取消收藏全部商品吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }).then(async () => {
      await removeFromFavorite({
        all: true,
        dataType: 1
      });
    });
  }
  ElMessage.success('已取消收藏');
  await getList();
};

/** 立即订购 */
const handleOrder = async (item: FavoriteItem) => {
  if (!(await checkOrderEligibility())) return;
  router.push({ name: 'PortalTradeOrder', params: { id: String(item.productId) } });
};

onMounted(() => {
  getList();
});
</script>

<style src="./index.scss" scoped></style>
