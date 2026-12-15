<!--
  标题：         FloatingCart/index.vue
  功能：         门户悬浮购物车入口
  说明：         固定右下角，自上而下依次为咨询、购物车、收藏；返回顶部仅在页面滚动后显示
  当前版本：     1.6
  创建信息：     Created by  黄斌斌 on 2026-07-20
  修改记录：
  修改人：        黄斌斌
    -  2026-08-04：初始化拉取购物车列表并展示数量角标
    -  2026-08-04：角标数量改由 cart store 统一管理，支持动态刷新
    -  2026-08-04：购物车上方增加返回顶部按钮
    -  2026-08-10：去除菱形外框按钮，购物车改为 38×38 图标
    -  2026-08-10：返回顶部改为 backTop 图片图标
    -  2026-08-10：购物车下方增加收藏入口
    -  2026-08-10：返回顶部按钮常显，不再依赖滚动
    -  2026-08-10：收藏入口跳转我的收藏页
    -  2026-08-11：返回顶部调整到收藏按钮下方
    -  2026-08-11：购物车下方增加问题咨询入口
    -  2026-08-24：PNG 图标替换为 SVG，并调整按钮背景样式，逻辑
 -->
<template>
  <Teleport to="body">
    <div class="floating-tools">
      <div
        class="floating-consult"
        role="button"
        tabindex="0"
        aria-label="问题咨询"
        @click="handleConsultClick"
        @keydown.enter.prevent="handleConsultClick"
        @keydown.space.prevent="handleConsultClick"
      >
        <div class="floating-consult__inner">
          <svg-icon icon-class="customerService" class-name="floating-consult__icon" />
          <span class="floating-consult__text">问题咨询</span>
        </div>
      </div>

      <div
        class="floating-cart"
        role="button"
        tabindex="0"
        :aria-label="cartCount > 0 ? `购物车，${cartCount} 件商品` : '购物车'"
        @click="handleClick"
        @keydown.enter.prevent="handleClick"
        @keydown.space.prevent="handleClick"
      >
        <svg-icon icon-class="shoppingCart" class-name="floating-cart__icon" />
        <span v-if="cartCount > 0" class="floating-cart__badge">{{ badgeText }}</span>
      </div>

      <div
        class="floating-collection"
        role="button"
        tabindex="0"
        aria-label="我的收藏"
        @click="handleCollectionClick"
        @keydown.enter.prevent="handleCollectionClick"
        @keydown.space.prevent="handleCollectionClick"
      >
        <svg-icon icon-class="myCollection" class-name="floating-collection__icon" />
      </div>

      <div
        class="floating-back-top"
        :class="{ 'is-hidden': !showBackTop }"
        role="button"
        tabindex="0"
        aria-label="返回顶部"
        @click="handleBackTop"
        @keydown.enter.prevent="handleBackTop"
        @keydown.space.prevent="handleBackTop"
      >
        <svg-icon icon-class="backToTop" class-name="floating-back-top__icon" />
      </div>
    </div>
  </Teleport>

  <QuestionConsult ref="questionConsultRef" />
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { storeToRefs } from 'pinia';
import { useRouter } from 'vue-router';
import QuestionConsult from '@/components/QuestionConsult/index.vue';
import { useCartStore } from '@/store/modules/cart';
import { scrollTo } from '@/utils/scroll-to';

const BADGE_MAX = 99;

const questionConsultRef = ref<InstanceType<typeof QuestionConsult> | null>(null);
const router = useRouter();
const cartStore = useCartStore();
const { cartCount } = storeToRefs(cartStore);
const showBackTop = ref(false);

const badgeText = computed(() => (cartCount.value > BADGE_MAX ? `${BADGE_MAX}+` : String(cartCount.value)));

const getScrollTop = () => window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;

const handleScroll = () => {
  showBackTop.value = getScrollTop() > 0;
};

/** 刷新时禁用浏览器滚动位置还原，并回到顶部 */
const resetScrollToTop = () => {
  window.scrollTo(0, 0);
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
  showBackTop.value = false;
};

const handleClick = () => {
  router.push({ name: 'PortalTradeCart' });
};

/** 平滑滚动回页面顶部 */
const handleBackTop = () => {
  scrollTo(0, 400);
};

/** 打开问题咨询弹框 */
const handleConsultClick = () => {
  questionConsultRef.value?.open();
};

/** 打开我的收藏 */
const handleCollectionClick = () => {
  router.push({ name: 'PortalTradeFavorite' });
};

onMounted(() => {
  if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }

  cartStore.fetchCartList();
  resetScrollToTop();
  handleScroll();
  window.addEventListener('scroll', handleScroll, { passive: true });
});

onBeforeUnmount(() => {
  window.removeEventListener('scroll', handleScroll);
});

defineExpose({ refresh: cartStore.fetchCartList });
</script>

<style lang="scss" scoped>
.floating-tools {
  position: fixed;
  right: 30px;
  bottom: 100px;
  z-index: 2000;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  width: 38px;
}

.floating-consult {
  box-sizing: border-box;
  width: 38px;
  padding: 1px;
  border-radius: 19px;
  background: linear-gradient(180deg, #5b6cff 0%, #7c47e2 100%);
  cursor: pointer;
  outline: none;

  &__inner {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    padding: 10px 0 8px;
    border-radius: 18px;
    background: #ffffff;
  }

  &__icon {
    width: 22px;
    height: 22px;
    pointer-events: none;
  }

  &__text {
    color: #41464f;
    font-size: 11px;
    line-height: 1.15;
    letter-spacing: 1px;
    writing-mode: vertical-rl;
    pointer-events: none;
  }
}

.floating-cart,
.floating-collection,
.floating-back-top {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: #ffffff;
  filter: drop-shadow(0 3px 9px rgba(0, 0, 0, 0.12));
  cursor: pointer;
  outline: none;

  &__icon {
    width: 20px;
    height: 20px;
    pointer-events: none;
  }
}

.floating-back-top {
  opacity: 1;
  visibility: visible;
  transition:
    opacity 0.2s ease,
    visibility 0.2s ease;

  &.is-hidden {
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
  }
}

.floating-cart {
  &__badge {
    position: absolute;
    top: -6px;
    right: -6px;
    z-index: 1;
    box-sizing: border-box;
    min-width: 18px;
    height: 18px;
    padding: 0 5px;
    border-radius: 9px;
    background: #f56c6c;
    color: #ffffff;
    font-size: 11px;
    font-weight: 500;
    line-height: 18px;
    text-align: center;
    white-space: nowrap;
    pointer-events: none;
  }
}
</style>
