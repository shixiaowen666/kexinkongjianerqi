/**
 * 标题：         useOrderDict.ts
 * 功能：         订单字典公共 Composable
 * 说明：         统一管理订单相关字典数据，提供字典转换函数
 * 当前版本：     1.0
 * 创建信息：     Created by 李杰 on 2026-07-22
 * 修改记录：
 * 修改人：        李杰
 *   -  2026-07-22：创建订单字典 composable，统一管理交付方式和订单状态字典
 *   -  2026-07-24：新增订单审批类型字典（order_audit_type）
 *   -  2026-07-31：新增付款方式字典（payment_method）和出账周期字典（billing_cycle）
 *   -  2026-07-31：新增计量方式字典（data_product_pricing_way）和计量单位字典（data_product_pricing_unit）
 */

import { getCurrentInstance, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';

/**
 * 字典项接口
 */
interface DictItem {
  label: string;
  value: string;
  [key: string]: any;
}

/**
 * 订单字典 Composable
 */
export function useOrderDict() {
  const { proxy } = getCurrentInstance() as ComponentInternalInstance;

  // 获取字典数据
  const {
    delivery_type,
    order_status,
    order_audit_type,
    payment_method,
    billing_cycle,
    data_product_pricing_way,
    data_product_pricing_unit,
    order_type
  } = toRefs<any>(
    proxy?.useDict(
      'delivery_type',
      'order_status',
      'order_audit_type',
      'payment_method',
      'billing_cycle',
      'data_product_pricing_way',
      'data_product_pricing_unit',
      'order_type'
    )
  );

  /**
   * 获取交付方式文本
   *
   * 说明：交付方式字典值格式为 "01"、"02"、"03"（两位字符串，带前导零）
   * 后端返回的值可能是数字 1、2、3，需要补零后匹配
   *
   * @param value 交付方式值（数字或字符串）
   * @returns 交付方式文本
   */
  const getDeliveryMethodText = (value: any): string => {
    // 防御性编程：检查字典是否已加载
    if (!delivery_type?.value || !Array.isArray(delivery_type.value)) {
      return value != null ? String(value) : '无';
    }

    // 转换为两位字符串（补零）
    const valueStr = String(value).padStart(2, '0');

    // 在字典中查找匹配项
    const item = delivery_type.value.find((item: DictItem) => item.value === valueStr);

    // 返回文本，找不到时返回原值或 '无'
    return item?.label || (value != null ? String(value) : '无');
  };

  /**
   * 获取订单状态文本
   *
   * 说明：订单状态字典值格式为 "0"、"1"、"2"（单位字符串，不带前导零）
   * 后端返回的值可能是数字，需要转换为字符串匹配
   *
   * @param value 订单状态值（数字或字符串）
   * @returns 订单状态文本
   */
  const getOrderStatusText = (value: any): string => {
    // 防御性编程：检查字典是否已加载
    if (!order_status?.value || !Array.isArray(order_status.value)) {
      return value != null ? String(value) : '无';
    }

    // 转换为字符串（不补零）
    const valueStr = String(value);

    // 在字典中查找匹配项
    const item = order_status.value.find((item: DictItem) => item.value === valueStr);

    // 返回文本，找不到时返回原值或 '无'
    return item?.label || (value != null ? String(value) : '无');
  };

  /**
   * 获取订单审批类型文本
   *
   * 说明：审批类型字典值格式为 "CONTRACT"、"SERVICE_FEE"、"VOUCHER"（大写字符串）
   * 后端返回的值应该是大写字符串，直接匹配
   *
   * @param value 审批类型值（字符串）
   * @returns 审批类型文本
   */
  const getAuditTypeText = (value: any): string => {
    // 防御性编程：检查字典是否已加载
    if (!order_audit_type?.value || !Array.isArray(order_audit_type.value)) {
      return value != null ? String(value) : '无';
    }

    // 转换为大写字符串
    const valueStr = String(value).toUpperCase();

    // 在字典中查找匹配项
    const item = order_audit_type.value.find((item: DictItem) => item.value === valueStr);

    // 返回文本，找不到时返回原值或 '无'
    return item?.label || (value != null ? String(value) : '无');
  };

  /**
   * 获取付款方式文本
   *
   * 说明：付款方式字典值格式（根据实际字典配置）
   * 后端返回的值可能是数字或字符串
   *
   * @param value 付款方式值（数字或字符串）
   * @returns 付款方式文本
   */
  const getPaymentMethodText = (value: any): string => {
    // 防御性编程：检查字典是否已加载
    if (!payment_method?.value || !Array.isArray(payment_method.value)) {
      return value != null ? String(value) : '无';
    }

    // 转换为字符串
    const valueStr = String(value);

    // 在字典中查找匹配项
    const item = payment_method.value.find((item: DictItem) => item.value === valueStr);

    // 返回文本，找不到时返回原值或 '无'
    return item?.label || (value != null ? String(value) : '无');
  };

  /**
   * 获取出账周期文本
   *
   * 说明：出账周期字典值格式（根据实际字典配置）
   * 后端返回的值可能是数字或字符串
   *
   * @param value 出账周期值（数字或字符串）
   * @returns 出账周期文本
   */
  const getBillingCycleText = (value: any): string => {
    // 防御性编程：检查字典是否已加载
    if (!billing_cycle?.value || !Array.isArray(billing_cycle.value)) {
      return value != null ? String(value) : '无';
    }

    // 转换为字符串
    const valueStr = String(value);

    // 在字典中查找匹配项
    const item = billing_cycle.value.find((item: DictItem) => item.value === valueStr);

    // 返回文本，找不到时返回原值或 '无'
    return item?.label || (value != null ? String(value) : '无');
  };

  /**
   * 获取交付方式选项列表
   * @returns 交付方式选项数组
   */
  const getDeliveryMethodOptions = (): DictItem[] => {
    return delivery_type?.value || [];
  };

  /**
   * 获取订单状态选项列表
   * @returns 订单状态选项数组
   */
  const getOrderStatusOptions = (): DictItem[] => {
    return order_status?.value || [];
  };

  /**
   * 获取订单审批类型选项列表
   * @returns 订单审批类型选项数组
   */
  const getAuditTypeOptions = (): DictItem[] => {
    return order_audit_type?.value || [];
  };

  /**
   * 获取付款方式选项列表
   * @returns 付款方式选项数组
   */
  const getPaymentMethodOptions = (): DictItem[] => {
    return payment_method?.value || [];
  };

  /**
   * 获取出账周期选项列表
   * @returns 出账周期选项数组
   */
  const getBillingCycleOptions = (): DictItem[] => {
    return billing_cycle?.value || [];
  };

  /**
   * 获取订单类型文本
   *
   * 说明：订单类型字典（orderType）：1-正式订单，2-体验订单
   * 后端返回的值可能是数字或字符串，统一转字符串匹配
   *
   * @param value 订单类型值（数字或字符串）
   * @returns 订单类型文本
   */
  const getOrderTypeText = (value: any): string => {
    // 防御性编程：检查字典是否已加载
    if (!order_type?.value || !Array.isArray(order_type.value)) {
      return value != null ? String(value) : '无';
    }

    // 转换为字符串
    const valueStr = String(value);

    // 在字典中查找匹配项
    const item = order_type.value.find((item: DictItem) => item.value === valueStr);

    // 返回文本，找不到时返回原值或 '无'
    return item?.label || (value != null ? String(value) : '无');
  };

  /**
   * 获取订单类型选项列表
   * @returns 订单类型选项数组
   */
  const getOrderTypeOptions = (): DictItem[] => {
    return order_type?.value || [];
  };

  /**
   * 获取计量方式文本
   *
   * @param value 计量方式值
   * @returns 计量方式文本
   */
  const getPricingWayText = (value: any): string => {
    // 防御性编程：检查字典是否已加载
    if (!data_product_pricing_way?.value || !Array.isArray(data_product_pricing_way.value)) {
      return value != null ? String(value) : '无';
    }

    // 转换为字符串
    const valueStr = String(value);

    // 在字典中查找匹配项
    const item = data_product_pricing_way.value.find((item: DictItem) => item.value === valueStr);

    // 返回文本，找不到时返回原值或 '无'
    return item?.label || (value != null ? String(value) : '无');
  };

  /**
   * 获取计量单位文本
   *
   * @param value 计量单位值
   * @returns 计量单位文本
   */
  const getPricingUnitText = (value: any): string => {
    // 防御性编程：检查字典是否已加载
    if (!data_product_pricing_unit?.value || !Array.isArray(data_product_pricing_unit.value)) {
      return value != null ? String(value) : '无';
    }

    // 转换为字符串
    const valueStr = String(value);

    // 在字典中查找匹配项
    const item = data_product_pricing_unit.value.find((item: DictItem) => item.value === valueStr);

    // 返回文本，找不到时返回原值或 '无'
    return item?.label || (value != null ? String(value) : '无');
  };

  /**
   * 获取计量方式选项列表
   * @returns 计量方式选项数组
   */
  const getPricingWayOptions = (): DictItem[] => {
    return data_product_pricing_way?.value || [];
  };

  /**
   * 获取计量单位选项列表
   * @returns 计量单位选项数组
   */
  const getPricingUnitOptions = (): DictItem[] => {
    return data_product_pricing_unit?.value || [];
  };

  return {
    // 原始字典数据（响应式）
    delivery_type,
    order_status,
    order_audit_type,
    payment_method,
    billing_cycle,
    data_product_pricing_way,
    data_product_pricing_unit,
    order_type,

    // 转换函数
    getDeliveryMethodText,
    getOrderStatusText,
    getAuditTypeText,
    getPaymentMethodText,
    getBillingCycleText,
    getPricingWayText,
    getPricingUnitText,
    getOrderTypeText,

    // 选项列表获取函数
    getDeliveryMethodOptions,
    getOrderStatusOptions,
    getAuditTypeOptions,
    getPaymentMethodOptions,
    getBillingCycleOptions,
    getPricingWayOptions,
    getPricingUnitOptions,
    getOrderTypeOptions
  };
}
