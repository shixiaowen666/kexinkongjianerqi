/*
 * 标题：      demandManage/index.ts
 * 功能：      需求管理 API
 * 说明：      买方侧需求列表、详情、上下架、响应确认及订购相关接口
 * 当前版本：   1.0
 * 创建信息：   Created by Copilot on 2026-07-16
 * 修改记录：
 * 修改人：      anran
 *   - 2026-07-24：补充接口注释与类型说明
 * 修改人：      吴威振
 *   - 2026-09-15：新增订购详情 queryProductDetail
 */
import request from '@/utils/request';
import type {
  BuyerConfirmResponsePayload,
  DemandListResult,
  DemandDetail,
  OrderDemandPayload,
  DemandOrderPrepareVO,
  DemandOrderableResponseVO,
  DemandSavePayload,
  RemoteDataProductDetail
} from './types';

/**
 * 获取需求列表（买方视角）
 * @author anran
 * @date 2026-07-24
 * @param query 查询条件
 * @returns {Promise<DemandListResult>}
 */
export const fetchDemandList = (query?: Record<string, any>) => {
  return request<DemandListResult>({
    url: '/data-trade/trade/demand/flow/buyerList',
    method: 'get',
    params: query
  });
};

/**
 * 获取需求详情
 * @author anran
 * @date 2026-07-24
 * @param demandId 需求ID
 * @returns {Promise<DemandDetail>}
 */
export const fetchDemandDetail = (demandId: number | string) => {
  return request<DemandDetail>({
    url: `/data-trade/trade/demand/flow/detail/${demandId}`,
    method: 'get'
  });
};

/**
 * 买方发布/修改需求
 * @author anran
 * @date 2026-07-24
 * @param data 保存参数
 * @returns {*}
 */
export const saveOrUpdateDemand = (data: DemandSavePayload) => {
  return request({
    url: '/data-trade/trade/demand/flow/saveAndUpdate',
    method: 'post',
    data
  });
};

/**
 * 撤回需求
 * @author anran
 * @date 2026-07-24
 * @param demandId 需求ID
 * @returns {*}
 */
export const withdrawDemand = (demandId: number | string) => {
  return request({
    url: `/data-trade/trade/demand/flow/withdrawDemand/${demandId}`,
    method: 'post'
  });
};

/**
 * 上架需求
 * @author anran
 * @date 2026-07-24
 * @param demandId 需求ID
 * @returns {*}
 */
export const upDemand = (demandId: number | string) => {
  return request({
    url: `/data-trade/trade/demand/flow/upDemand/${demandId}`,
    method: 'post'
  });
};

/**
 * 下架需求
 * @author anran
 * @date 2026-07-24
 * @param demandId 需求ID
 * @returns {*}
 */
export const downDemand = (demandId: number | string) => {
  return request({
    url: `/data-trade/trade/demand/flow/downDemand/${demandId}`,
    method: 'post'
  });
};

/**
 * 买方确认/驳回响应方案
 * @author anran
 * @date 2026-07-24
 * @param data 处理参数
 * @returns {*}
 */
export const buyerConfirmResponse = (data: BuyerConfirmResponsePayload) => {
  return request({
    url: '/data-trade/trade/demand/flow/buyerConfirmResponse',
    method: 'post',
    data
  });
};

/**
 * 可订购响应列表
 * @author anran
 * @date 2026-07-24
 * @param demandId 需求ID
 * @returns {Promise<{ code?: number; msg?: string; data?: DemandOrderableResponseVO[] }>}
 */
export const listOrderableResponses = (demandId: number | string) => {
  return request<{ code?: number; msg?: string; data?: DemandOrderableResponseVO[] }>({
    url: '/data-trade/trade/demand/flow/listOrderableResponses',
    method: 'get',
    params: { demandId }
  });
};

/**
 * 订购页初始化
 * @author anran
 * @date 2026-07-24
 * @param params 需求订购传 demandId/responseId；收藏订购仅传 productId
 * @returns {Promise} 订购准备信息
 */
export const prepareOrderDemand = (params: { demandId?: number | string; responseId?: number | string; productId?: number | string }) => {
  return request<DemandOrderPrepareVO>({
    url: '/data-trade/trade/demand/flow/prepareOrderDemand',
    method: 'get',
    params
  });
};

/**
 * 订购页产品详情
 * @param prodId 产品 ID
 * @returns 产品详情（字段与订购页 RemoteDataProductDetail 一致）
 */
export const queryProductDetail = (prodId: number | string) => {
  return request<RemoteDataProductDetail>({
    url: `/data-trade/dataProductManage/queryProductDetail/${prodId}`,
    method: 'get'
  });
};

/**
 * 订购需求响应方案
 * @author anran
 * @date 2026-07-24
 * @param data 订购参数
 * @returns {*}
 */
export const orderDemand = (data: OrderDemandPayload) => {
  return request({
    url: '/data-trade/trade/demand/flow/orderDemand',
    method: 'post',
    data
  });
};
