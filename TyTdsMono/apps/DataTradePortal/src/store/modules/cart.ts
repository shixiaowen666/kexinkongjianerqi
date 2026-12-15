/**
 * 标题：         cart.ts
 * 功能：         门户购物车状态（角标数量、productId ↔ 购物车项 id 映射）
 * 说明：         FloatingCart 与交易大厅等页面共用
 * 当前版本：     1.0
 * 创建信息：     Created by  黄斌斌 on 2026-08-04
 */
import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { getCartList } from '@/api/portal/tradingfloor';
import type { CartListGroupItem, CartListProductItem } from '@/api/portal/tradingfloor/cart/types';
import { getToken } from '@/utils/auth';

export const useCartStore = defineStore('portalCart', () => {
  /** 扁平化购物车商品（含购物车项 id 与 productId） */
  const items = ref<CartListProductItem[]>([]);

  /** 购物车商品总数 */
  const cartCount = computed(() => items.value.length);

  /** 根据 productId 查找购物车项 id */
  const getCartIdByProductId = (productId: string | number) => {
    const target = String(productId);
    const matched = items.value.find((item) => String(item.productId) === target);
    return matched?.id;
  };

  /** 拉取购物车列表并更新本地映射（未登录不请求） */
  const fetchCartList = async () => {
    if (!getToken()) {
      items.value = [];
      return;
    }
    try {
      const res = await getCartList();
      const groups = ((res as { rows?: CartListGroupItem[] }).rows ?? res.data ?? []) as CartListGroupItem[];
      items.value = groups.flatMap((group) => group.items ?? []);
    } catch {
      items.value = [];
    }
  };

  /** 本地移除（接口成功后同步角标，避免再请求） */
  const removeByProductId = (productId: string | number) => {
    const target = String(productId);
    items.value = items.value.filter((item) => String(item.productId) !== target);
  };

  /** 本地增加占位（加入成功后刷新列表以拿到真实 id） */
  const refreshAfterChange = async () => {
    await fetchCartList();
  };

  const reset = () => {
    items.value = [];
  };

  return {
    items,
    cartCount,
    getCartIdByProductId,
    fetchCartList,
    removeByProductId,
    refreshAfterChange,
    reset
  };
});
