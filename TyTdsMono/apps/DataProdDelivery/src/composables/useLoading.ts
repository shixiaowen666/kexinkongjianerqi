/**
 * 标题：         useLoading.ts
 * 功能：         Loading状态管理Composable
 * 说明：         提供统一的loading状态管理和异步操作包装方法，简化loading控制逻辑
 * 当前版本：     1.0
 * 开发信息：     Created by 李杰 2026-07-24
 * 修改记录：
 * 修改人：        李杰
 *   -  2026-07-24：创建useLoading composable，提供loading状态管理和withLoading异步包装方法
 */

import { ref } from 'vue';

export interface UseLoadingOptions {
  /** 初始是否显示 */
  initialValue?: boolean;
  /** 加载文本 */
  text?: string;
}

/**
 * Loading状态管理Hook
 * @param options 配置选项
 * @returns loading状态和控制方法
 */
export function useLoading(options: UseLoadingOptions = {}) {
  const { initialValue = false, text = '' } = options;

  const loading = ref(initialValue);
  const loadingText = ref(text);

  /**
   * 显示loading
   * @param text 可选的加载文本
   */
  const showLoading = (text?: string) => {
    loading.value = true;
    if (text) {
      loadingText.value = text;
    }
  };

  /**
   * 隐藏loading
   */
  const hideLoading = () => {
    loading.value = false;
  };

  /**
   * 切换loading状态
   */
  const toggleLoading = () => {
    loading.value = !loading.value;
  };

  /**
   * 设置loading文本
   * @param text 加载文本
   */
  const setLoadingText = (text: string) => {
    loadingText.value = text;
  };

  /**
   * 异步操作包装器
   * @param fn 异步函数
   * @param text 加载文本
   * @returns Promise结果
   */
  const withLoading = async <T>(fn: () => Promise<T>, text?: string): Promise<T> => {
    try {
      showLoading(text);
      return await fn();
    } finally {
      hideLoading();
    }
  };

  return {
    loading,
    loadingText,
    showLoading,
    hideLoading,
    toggleLoading,
    setLoadingText,
    withLoading
  };
}
