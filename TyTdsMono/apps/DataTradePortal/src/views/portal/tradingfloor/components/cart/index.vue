<!--
  标题：         index.vue
  功能：         购物车页面
  说明：         分组全选仅用于批量收藏 / 删除；订购仅支持单选
  当前版本：     1.3
  创建信息：     Created by  黄斌斌 on 2026-06-27
  修改记录：
  修改人：        黄斌斌
    -  2026-06-27：[修改内容]
    -  2026-08-04：分组增加全选（批量收藏/删除），订购保持单选
              CodeBuddy - 2026-09-23：行内收藏按钮按 isCollected 真正切换收藏/取消收藏，成功后同步本地状态
  修改人：     沈鑫
    -  2026-12-15：计量单位由 listing_pricing_unit 字典改为本地常量 LISTING_PRICING_UNIT，移除对应 useDict 请求
 -->
<template>
  <div class="shopping-cart">
    <div class="shopping-cart__inner">
      <div v-if="cartGroups.length" class="cart-layout">
        <section class="cart-main">
          <div class="cart-main__header">
            <el-button type="primary" link class="order-back" @click="() => router.back()">
              <el-icon class="order-back__icon"><Back /></el-icon>
              <span class="order-back__text">返回</span>
            </el-button>
            <h1 class="cart-main__title">购物车</h1>
            <div class="cart-tab">
              <img class="cart-tab__icon" :src="shopCarIconRaw" />
              <span class="cart-tab__label">全部商品 ({{ totalItemCount }})</span>
            </div>
            <div class="cart-main__actions">
              <button type="button" class="outline-btn outline-btn--blue" :disabled="!selectedItems.length" @click="handleMoveItemToFavorite()">
                移入收藏
              </button>
              <button type="button" class="outline-btn outline-btn--blue" :disabled="!selectedItems.length" @click="handleRemoveItem()">删除</button>
              <button type="button" class="outline-btn outline-btn--blue" @click="handleClearCart">清空购物车</button>
            </div>
          </div>

          <div class="cart-groups">
            <article v-for="group in cartGroups" :key="group.id" class="cart-group">
              <div class="cart-group__head">
                <el-checkbox
                  class="round-checkbox"
                  :model-value="isGroupAllChecked(group)"
                  :indeterminate="isGroupIndeterminate(group)"
                  @change="(val: CheckboxValueType) => handleGroupCheckAll(group, val)"
                >
                </el-checkbox>
                <span class="cart-group__vendor">{{ group.vendor }}</span>
              </div>

              <div class="cart-group__items">
                <div v-for="(item, index) in group.items" :key="item.id" class="cart-item">
                  <el-checkbox :model-value="item.checked" class="round-checkbox" @change="(val: CheckboxValueType) => handleItemCheck(item, val)" />
                  <div class="cart-item__content" :class="{ 'cart-item__content--last': index === group.items.length - 1 }">
                    <img class="cart-item__cover" :src="item.cover" :alt="item.name" />
                    <div class="cart-item__body">
                      <div class="cart-item__title">{{ item.name }}</div>
                      <p class="cart-item__desc">{{ item.desc }}</p>
                    </div>
                    <div v-if="item.priceAmount != null" class="cart-item__price">
                      <span class="cart-item__price-symbol">¥</span>
                      <span class="cart-item__price-amount"> {{ item.priceAmount }} </span>
                      <span class="cart-item__price-unit">
                        {{ LISTING_PRICING_UNIT.find((val) => val.value === item.pricingUnit)?.label }}
                      </span>
                    </div>
                    <div class="cart-item__price" v-else>
                      <span class="cart-item__price-amount">面议</span>
                    </div>
                    <div class="cart-item__actions">
                      <button type="button" class="text-btn text-btn--muted" @click="handleToggleFavorite(item)">
                        {{ item.isCollected ? '取消收藏' : '移入收藏' }}
                      </button>
                      <button type="button" class="text-btn text-btn--muted" @click="handleRemoveItem(item.id)">删除</button>
                    </div>
                  </div>
                </div>
              </div>
            </article>
          </div>
        </section>

        <aside class="cart-sidebar">
          <h2 class="cart-sidebar__title">去订购</h2>

          <div v-if="orderItem" class="cart-sidebar__list">
            <div class="sidebar-item">
              <img class="sidebar-item__cover" :src="orderItem.cover" :alt="orderItem.name" />
              <div class="sidebar-item__body">
                <p class="sidebar-item__title">{{ orderItem.name }}</p>
                <p v-if="orderItem.priceAmount != null" class="sidebar-item__price">¥ {{ orderItem.priceAmount }}</p>
              </div>
            </div>
          </div>
          <div v-else class="cart-sidebar__empty">
            <span class="cart-sidebar__empty-icon" v-html="emptyIconRaw" />
            <p class="cart-sidebar__empty-text">
              {{ selectedItems.length > 1 ? '订购仅支持选择单个商品' : '选择数据商品' }}
            </p>
          </div>

          <div class="cart-sidebar__footer">
            <div class="cart-sidebar__total">
              <span class="cart-sidebar__total-label">合计：</span>
              <span class="cart-sidebar__total-amount">¥ {{ orderPrice }}</span>
            </div>
            <button type="button" class="cart-sidebar__submit" :disabled="!orderItem" @click="handleCheckout">订购</button>
          </div>
        </aside>
      </div>

      <section v-else class="cart-empty">
        <p class="cart-empty__text">购物车还是空的，快去挑选数据产品吧</p>
        <button type="button" class="outline-btn outline-btn--primary" @click="handleGoTradeHall">前往交易大厅</button>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import type { CheckboxValueType } from 'element-plus';
import { ElMessage } from 'element-plus';
import productBg1 from '@/assets/images/data_quotientLogo.png';
import shopCarIconRaw from '@/assets/images/database.png';
import emptyIconRaw from '@/assets/icons/svg/konglist.svg?raw';
import { clearCart, getCartList as getCartListApi, deleteCartItem, moveToFavorite, removeFromFavorite } from '@/api/portal/tradingfloor';
import { useCartStore } from '@/store/modules/cart';
import { CartGroup, CartItem } from '@/api/portal/tradingfloor/cart/types';
import { LISTING_PRICING_UNIT } from '@/utils/dict';

const router = useRouter();
const cartStore = useCartStore();

// 购物车商品列表
const cartGroups = ref<CartGroup[]>([]);

// 总商品数量
const totalItemCount = computed(() => cartGroups.value.reduce((sum, group) => sum + group.items.length, 0));

/** 已选中商品（多选，用于批量收藏 / 删除） */
const selectedItems = computed(() => {
  return cartGroups.value.flatMap((group) => group.items.filter((item) => item.checked));
});

/** 订购仅支持单个商品 */
const orderItem = computed(() => (selectedItems.value.length === 1 ? selectedItems.value[0] : null));

/** 订购侧合计（仅单选时展示价格） */
const orderPrice = computed(() => {
  if (!orderItem.value || orderItem.value.priceAmount == null || orderItem.value.priceAmount === '') {
    return '0';
  }
  const amount = Number(orderItem.value.priceAmount);
  return Number.isFinite(amount) ? amount.toLocaleString() : '0';
});

/** 分组是否全选 */
const isGroupAllChecked = (group: CartGroup) => group.items.length > 0 && group.items.every((item) => item.checked);

/** 分组是否半选 */
const isGroupIndeterminate = (group: CartGroup) => {
  const checkedCount = group.items.filter((item) => item.checked).length;
  return checkedCount > 0 && checkedCount < group.items.length;
};

/** 分组全选 / 取消全选（仅服务批量收藏、删除） */
const handleGroupCheckAll = (group: CartGroup, checked: CheckboxValueType) => {
  const nextChecked = Boolean(checked);
  group.items.forEach((item) => {
    item.checked = nextChecked;
  });
};

/** 勾选单个商品（多选模式） */
const handleItemCheck = (target: CartItem, checked: CheckboxValueType) => {
  target.checked = Boolean(checked);
};

// 单个商品收藏 / 取消收藏（按 isCollected 状态走不同接口，成功后本地同步状态切换按钮文案）
const handleToggleFavorite = async (item: CartItem) => {
  if (item.isCollected) {
    await removeFromFavorite({ itemIds: [item.productId], dataType: 1 });
    item.isCollected = false;
    ElMessage.success('取消收藏成功');
    return;
  }
  await moveToFavorite({ itemIds: [item.productId], dataType: 1 });
  item.isCollected = true;
  ElMessage.success('收藏成功');
};

// 批量移入收藏（顶部按钮，作用于勾选项；已收藏的重复提交后端幂等处理）
const handleMoveItemToFavorite = async () => {
  const selected = selectedItems.value;
  if (!selected.length) {
    ElMessage.warning('请先选择商品');
    return;
  }
  ElMessageBox.confirm('确认收藏选中商品吗？', '提示', {
    confirmButtonText: '确认',
    cancelButtonText: '取消',
    type: 'warning'
  })
    .then(async () => {
      const ids = selected.map((item) => item.productId);
      await moveToFavorite({ itemIds: ids, dataType: 1 });
      // 本地同步收藏状态，让行内按钮文案切换为「取消收藏」
      selected.forEach((item) => {
        item.isCollected = true;
      });
      ElMessage.success(`移入收藏成功`);
    })
    .catch(() => {});
};

// 删除
const handleRemoveItem = async (itemId?: string | number) => {
  const ids = itemId ? [itemId] : selectedItems.value.map((item) => item.id);
  if (!ids.length) {
    ElMessage.warning('请先选择商品');
    return;
  }
  ElMessageBox.confirm('确认删除选中商品吗？', '提示', {
    confirmButtonText: '确认',
    cancelButtonText: '取消',
    type: 'warning'
  })
    .then(async () => {
      await deleteCartItem(ids);
      await getCartList();
      await cartStore.fetchCartList();
      ElMessage.success('已删除选中商品');
    })
    .catch(() => {});
};

// 清空购物车
const handleClearCart = async () => {
  await clearCart();
  cartGroups.value = [];
  cartStore.reset();
  ElMessage.success('购物车已清空');
};

/** 订购（仅单个） */
const handleCheckout = () => {
  if (!orderItem.value) {
    if (selectedItems.value.length > 1) {
      ElMessage.warning('订购仅支持选择单个商品');
    }
    return;
  }
  router.push({ name: 'PortalTradeOrder', params: { id: orderItem.value.productId } });
};

// 前往交易大厅
const handleGoTradeHall = () => {
  router.push({ name: 'PortalTradeHall' });
};

// 查询购物车项
const getCartList = async () => {
  const res = await getCartListApi();
  cartGroups.value = (res.rows ?? []).map((group): CartGroup => {
    return {
      id: group.dataProvider,
      vendor: group.dataProvider,
      items: group.items.map((product): CartItem => {
        return {
          id: product.id,
          name: product.productName,
          desc: product.productDesc,
          cover: product.productImgOssIdList?.[0]?.fileUrl || productBg1,
          priceAmount: product.price == null || product.price === '' ? null : String(product.price),
          pricingUnit: product.pricingUnit,
          checked: false,
          productId: product.productId,
          isCollected: product.isCollected
        };
      })
    };
  });
};

// 初始化
onMounted(() => {
  getCartList();
});
</script>

<style src="./index.scss" scoped></style>
