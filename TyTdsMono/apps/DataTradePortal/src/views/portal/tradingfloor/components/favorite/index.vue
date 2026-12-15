<!--
  标题：      index.vue
  功能：      我的收藏页面
  说明：      展示已收藏数据产品，支持加入购物车、取消收藏、立即订购
  当前版本：   1.1
  开发信息：   Created by 黄斌斌 2026-08-10
  修改记录：
    2026-08-10  按设计稿实现我的收藏列表页
    2026-08-10  列表数据改为 getCollectList 接口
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
              <span class="favorite-card__price-unit">{{ listing_pricing_unit.find((val) => val.value === item.pricingUnit)?.label }}</span>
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
import { useUserStore } from '@/store/modules/user';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { listing_pricing_unit } = toRefs<any>(proxy?.useDict('listing_pricing_unit'));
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
const userStore = useUserStore();
const loading = ref(false);
const favoriteList = ref<FavoriteItem[]>([]);

/** 价格完整文案，用于省略时悬停展示 */
const formatPriceTitle = (item: FavoriteItem) => {
  if (item.price == null) return '面议';
  const unit = listing_pricing_unit.value?.find((val: any) => val.value === item.pricingUnit)?.label || '';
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
const handleOrder = (item: FavoriteItem) => {
  // 检查是否有买方身份
  if (!userStore.roles.includes('BuyerUser')) {
    ElMessageBox.alert('您当前账号没有买方身份，无法下单。请联系管理员开通买方权限。', '提示', {
      confirmButtonText: '确定',
      type: 'warning'
    });
    return;
  }

  router.push({ name: 'PortalTradeOrder', params: { id: String(item.productId) } });
};

onMounted(() => {
  getList();
});
</script>

<style src="./index.scss" scoped></style>
