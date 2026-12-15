/**
 * 标题：      api/deliveryOrder/index.ts
 * 功能：      交付订单管理 接口
 * 说明：      数据产品交付平台-交付订单管理
 * 当前版本：  1.2
 * 创建信息：  Created by 李杰 on 2026-08-06
 * 修改记录：
 *   - 2026-08-08：修正接口字段名称，与OpenAPI文档保持一致
 *   - 2026-08-08：清理Mock假数据，统一使用真实后端接口
 */

import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import {
  DeliveryOrderQuery,
  DeliveryOrderDetailVO,
  DeliveryOrderForm,
  DeliveryOrderListResponse,
  DeliveryOrderCommonInfo,
  DeliveryOrderBasicInfo,
  DeliveryOrderProductInfo,
  DeliveryOrderPerformanceInfo,
  DeliveryOrderBillInfo,
  FlowPhaseInfo,
  DeliveryOrderStatistics,
  FlowPhaseDetailQuery,
  FlowPhaseHashCheckQuery,
  FlowPhaseReOnChainQuery,
  FlowPhaseDetailInfo
} from './types';

/**
 * 查询交付订单列表（严格遵循OpenAPI接口规范）
 * 接口路径：GET /data-delivery/order/list
 * @param query 查询参数
 * @returns 交付订单列表数据，包含统计信息
 */
export const listDeliveryOrder = (query: DeliveryOrderQuery): AxiosPromise<DeliveryOrderListResponse> => {
  return request({
    url: '/data-delivery/order/list',
    method: 'get',
    params: query
  });
};

/**
 * 查询交付订单详情
 * 接口路径：GET /data-delivery/traderOrder/{orderId}
 * @param orderId 订单ID
 * @returns 交付订单详情数据
 */
export const getDeliveryOrderDetail = (orderId: string | number): AxiosPromise<DeliveryOrderDetailVO> => {
  return request({
    url: '/data-delivery/traderOrder/' + orderId,
    method: 'get'
  });
};

/**
 * 查询交付订单详情-公共头信息
 * 接口路径：GET /data-delivery/order/common/{orderId}
 * @param orderId 订单主键ID
 * @returns 公共头信息（所有Tab页面公用）
 */
export const getDeliveryOrderCommon = (orderId: string | number): AxiosPromise<DeliveryOrderCommonInfo> => {
  return request({
    url: `/data-delivery/order/common/${orderId}`,
    method: 'get'
  });
};

/**
 * 查询交付订单详情-基本信息
 * 接口路径：GET /data-delivery/order/basic/{orderId}
 * @param orderId 订单主键ID
 * @returns 基本信息（数字合约信息、连接器信息、使用控制策略）
 */
export const getDeliveryOrderBasic = (orderId: string | number): AxiosPromise<DeliveryOrderBasicInfo> => {
  return request({
    url: `/data-delivery/order/basic/${orderId}`,
    method: 'get'
  });
};

/**
 * 查询交付订单详情-交付物信息
 * 接口路径：GET /data-delivery/order/product/{orderId}
 * @param orderId 订单主键ID
 * @returns 交付物信息（产品基本信息、持有方信息、声明信息、数据概览等）
 */
export const getDeliveryOrderProduct = (orderId: string | number): AxiosPromise<DeliveryOrderProductInfo> => {
  return request({
    url: `/data-delivery/order/product/${orderId}`,
    method: 'get'
  });
};

/**
 * 查询交付订单详情-履约证明信息
 * 接口路径：GET /data-delivery/order/performance/{orderId}
 * @param orderId 订单主键ID
 * @returns 履约证明信息（基本信息、参与方数字签名凭证、数据概览）
 */
export const getDeliveryOrderPerformance = (orderId: string | number): AxiosPromise<DeliveryOrderPerformanceInfo> => {
  return request({
    url: `/data-delivery/order/performance/${orderId}`,
    method: 'get'
  });
};

/**
 * 查询交付订单-结算账单详情
 * 接口路径：GET /data-delivery/order/bill/{orderId}
 * @param orderId 订单主键ID
 * @returns 结算账单详情信息（基本信息 + 周期用量计量列表）
 */
export const getDeliveryOrderBill = (orderId: string | number): AxiosPromise<DeliveryOrderBillInfo> => {
  return request({
    url: `/data-delivery/order/bill/${orderId}`,
    method: 'get'
  });
};

/**
 * 查询交付订单-流转信息列表
 * 接口路径：GET /data-delivery/flow_phase/list/{orderId}
 * @param orderId 订单主键ID
 * @returns 流转信息列表（阶段流转记录）
 */
export const getDeliveryOrderFlowPhaseList = (orderId: string | number): AxiosPromise<FlowPhaseInfo[]> => {
  return request({
    url: `/data-delivery/flow_phase/list/${orderId}`,
    method: 'get'
  });
};

/**
 * 新增交付订单
 * 接口路径：POST /data-delivery/order
 * @param data 订单表单数据
 * @returns 操作结果
 */
export const addDeliveryOrder = (data: DeliveryOrderForm) => {
  return request({
    url: '/data-delivery/order',
    method: 'post',
    data: data
  });
};

/**
 * 修改交付订单
 * 接口路径：PUT /data-delivery/order
 * @param data 订单表单数据
 * @returns 操作结果
 */
export const updateDeliveryOrder = (data: DeliveryOrderForm) => {
  return request({
    url: '/data-delivery/order',
    method: 'put',
    data: data
  });
};

/**
 * 删除交付订单
 * 接口路径：DELETE /data-delivery/order/{orderId}
 * @param orderId 订单ID（支持单个或批量删除）
 * @returns 操作结果
 */
export const delDeliveryOrder = (orderId: Array<string | number> | string | number) => {
  return request({
    url: '/data-delivery/order/' + orderId,
    method: 'put'
  });
};

/**
 * 导出交付订单列表
 * 接口路径：POST /data-delivery/order/export
 * @param query 查询参数
 * @returns 导出文件
 */
export const exportDeliveryOrder = (query: DeliveryOrderQuery) => {
  return request({
    url: '/data-delivery/order/export',
    method: 'post',
    data: query
  });
};

/**
 * 获取交付订单统计数据
 * 接口路径：GET /data-delivery/order/statistics
 * @param query 查询参数（支持订单编号、产品名称等筛选条件）
 * @returns 统计数据（待处理、交付中、已交付、失败的数量）
 */
export function getDeliveryOrderStatistics(query: DeliveryOrderQuery) {
  return request<DeliveryOrderStatistics>({
    url: '/data-delivery/order/statistics',
    method: 'get',
    params: query
  });
}

/**
 * 获取流转信息-区块链详息
 * 接口路径：POST /data-delivery/flow_phase/ldetail
 * @param data 查询参数（flowId、phaseId、txHash）
 * @returns 区块链详情信息
 */
export function getFlowPhaseDetail(data: FlowPhaseDetailQuery) {
  return request<FlowPhaseDetailInfo>({
    url: '/data-delivery/flow_phase/detail',
    method: 'post',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    data: data
  });
}

/**
 * 流转信息-哈希对比校验
 * 接口路径：POST /data-delivery/flow_phase/check_hash
 * @param data 查询参数（flowId、phaseId、txHash）
 * @returns 校验结果（true-成功，false-失败）
 */
export function checkFlowPhaseHash(data: FlowPhaseHashCheckQuery) {
  return request<boolean>({
    url: '/data-delivery/flow_phase/check_hash',
    method: 'post',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    data: data
  });
}

/**
 * 流转信息-重新发起上链
 * 接口路径：POST /data-delivery/flow_phase/re_on_chain
 * @param data 请求参数（flowId、orderNo、prePhaseId、phaseNo）
 * @returns 操作结果（true-成功，false-失败）
 */
export function reOnChainFlowPhase(data: FlowPhaseReOnChainQuery) {
  return request<boolean>({
    url: '/data-delivery/flow_phase/re_on_chain',
    method: 'post',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    data: data
  });
}

export default {
  listDeliveryOrder,
  getDeliveryOrderDetail,
  getDeliveryOrderCommon,
  getDeliveryOrderBasic,
  getDeliveryOrderProduct,
  getDeliveryOrderPerformance,
  addDeliveryOrder,
  updateDeliveryOrder,
  delDeliveryOrder,
  exportDeliveryOrder
};
