/*
 * 标题：      demandManage/index.ts
 * 功能：      平台侧需求管理 API
 * 说明：      包含平台管理后台需求列表、详情、匹配数商、方案提交与审核等接口
 * 当前版本：   1.0
 * 创建信息：   Created by anran on 2026-07-24
 * 修改记录：
 */
import request from '@/utils/request';
import { AxiosPromise } from 'axios';
export type {
  AuditMatchSupplierPayload,
  AdminMatchSupplierQuery,
  AvailableSupplierListItem,
  AvailableSupplierListQuery,
  AvailableSupplierListResponse,
  AdminDownDemandPathParams,
  DemandDetailFileVO,
  DemandDetailResponseVO,
  PlatformAdminDemandDetailResponse,
  PlatformAdminDemandListItem,
  PlatformAdminDemandListQuery,
  PlatformAdminDemandListResponse,
  ProductManageDetailResponse,
  ProductManageDetailVo,
  SupplierProductOptionVO,
  SubmitDemandPlanPayload,
  SubmitDemandResponsePayload
} from './type';
import type {
  AuditMatchSupplierPayload,
  AdminMatchSupplierQuery,
  AvailableSupplierListQuery,
  AvailableSupplierListResponse,
  AdminDownDemandPathParams,
  PlatformAdminDemandDetailResponse,
  PlatformAdminDemandListQuery,
  PlatformAdminDemandListResponse,
  ProductManageDetailResponse,
  SupplierProductOptionVO,
  SubmitDemandPlanPayload,
  SubmitDemandResponsePayload
} from './type';

/**
 * 查询需求列表
 * @author anran
 * @date 2026-07-24
 * @param query 查询条件，后端字段未确定前暂用宽松结构
 * @returns {AxiosPromise<any[]>}
 */
export const listDataTradeDemand = (query?: Record<string, any>): AxiosPromise<any[]> => {
  return request({
    url: '/dataTrade/demand/list',
    method: 'get',
    params: query
  });
};

/**
 * 平台管理后台需求列表
 * @author anran
 * @date 2026-07-24
 * @param query 查询条件
 * @returns {Promise<PlatformAdminDemandListResponse>}
 */
export const listPlatformAdminDemand = (query?: PlatformAdminDemandListQuery): Promise<PlatformAdminDemandListResponse> => {
  return request({
    url: '/data-trade/trade/demand/flow/platformAdminList',
    method: 'get',
    params: query
  });
};

/**
 * 卖方响应过的需求列表
 * @author anran
 * @date 2026-07-24
 * @param query 查询条件
 * @returns {Promise<PlatformAdminDemandListResponse>}
 */
export const listMerchantDemand = (query?: PlatformAdminDemandListQuery): Promise<PlatformAdminDemandListResponse> => {
  return request({
    url: '/data-trade/trade/demand/flow/merchantList',
    method: 'get',
    params: query
  });
};

/**
 * 查询可匹配数商列表（过滤已匹配数商后的候选池）
 * @author anran
 * @date 2026-07-24
 * @param query 查询条件
 * @returns {Promise<AvailableSupplierListResponse>}
 */
export const listAvailableSupplier = (query: AvailableSupplierListQuery): Promise<AvailableSupplierListResponse> => {
  return request({
    url: '/data-trade/trade/demand/response/listAvailableSupplier',
    method: 'get',
    params: query
  });
};

/**
 * 管理员匹配数商
 * @author anran
 * @date 2026-07-24
 * @param data 匹配参数
 * @returns {*}
 */
export const adminMatchSupplier = (data: AdminMatchSupplierQuery) => {
  return request({
    url: '/data-trade/trade/demand/response/adminMatchSupplier',
    method: 'post',
    data
  });
};

/**
 * 数商审核管理员匹配的需求响应（通过/驳回）
 * @author anran
 * @date 2026-07-24
 * @param demandId 需求ID
 * @param data 审核参数
 * @returns {*}
 */
export const auditMatchSupplier = (demandId: number | string, data: AuditMatchSupplierPayload) => {
  return request({
    url: `/data-trade/trade/demand/response/auditMatchSupplier/${demandId}`,
    method: 'post',
    data
  });
};

/**
 * 提交响应方案 / 驳回后重新提交
 * @author anran
 * @date 2026-07-24
 * @param data 提交方案参数
 * @returns {*}
 */
export const submitMerchantDemandPlan = (data: SubmitDemandPlanPayload) => {
  return request({
    url: '/data-trade/trade/demand/response/submitPlan',
    method: 'post',
    data
  });
};

/**
 * 卖方撤回已提交方案
 * @author anran
 * @date 2026-07-21
 * @param responseId 需求响应主键ID
 * @returns {*}
 */
export const withdrawMerchantDemandPlan = (responseId: number | string) => {
  return request({
    url: `/data-trade/trade/demand/response/withdrawPlan/${responseId}`,
    method: 'post'
  });
};

/**
 * 当前登录数商可选数据产品
 * @author anran
 * @date 2026-07-21
 * @returns {*}
 */
export const listMerchantSelectableProducts = (): Promise<SupplierProductOptionVO[]> => {
  return request({
    url: '/data-trade/trade/demand/response/myProducts',
    method: 'get'
  }).then((res: any) => res?.data || []);
};

/**
 * 供应商承接评估
 * @author anran
 * @date 2026-07-24
 * @param data 承接评估参数
 * @returns {*}
 */
export const submitMerchantDemandResponse = (data: SubmitDemandResponsePayload) => {
  return request({
    url: '/data-trade/trade/demand/response/submit',
    method: 'post',
    data
  });
};

/**
 * 查询需求详情
 * @author anran
 * @date 2026-07-24
 * @param id 需求主键
 * @returns {AxiosPromise<any>}
 */
export const getDataTradeDemand = (id: string | number): AxiosPromise<any> => {
  return request({
    url: `/dataTrade/demand/${id}`,
    method: 'get'
  });
};

/**
 * 平台管理后台需求详情
 * @author anran
 * @date 2026-07-24
 * @param demandId 需求ID
 * @returns {Promise<PlatformAdminDemandDetailResponse>}
 */
export const getPlatformAdminDemandDetail = (demandId: string | number): Promise<PlatformAdminDemandDetailResponse> => {
  return request({
    url: `/data-trade/trade/demand/flow/detail/${demandId}`,
    method: 'get'
  });
};

/**
 * 数商侧需求详情
 * @author anran
 * @date 2026-07-24
 * @param demandId 需求ID
 * @returns {Promise<PlatformAdminDemandDetailResponse>}
 */
export const getMerchantDemandDetail = (demandId: string | number): Promise<PlatformAdminDemandDetailResponse> => {
  return request({
    url: `/data-trade/trade/demand/flow/merchantDetail/${demandId}`,
    method: 'get'
  });
};

/**
 * 查询需求承接关联数字产品详情
 * @author anran
 * @date 2026-07-24
 * @param prodId 产品ID
 * @returns {Promise<ProductManageDetailResponse>}
 */
export const getDataProductManageDetail = (prodId: string | number): Promise<ProductManageDetailResponse> => {
  return request({
    url: `/dataProductManage/${prodId}`,
    method: 'get'
  });
};

/**
 * 提交需求审核
 * @author anran
 * @date 2026-07-24
 * @param data 审核数据，后端字段未确定前暂用宽松结构
 * @returns {*}
 */
export const auditDataTradeDemand = (data: Record<string, any>) => {
  return request({
    url: '/dataTrade/demand/audit',
    method: 'put',
    data
  });
};

/**
 * 匹配数商
 * @author anran
 * @date 2026-07-24
 * @param data 匹配数据，后端字段未确定前暂用宽松结构
 * @returns {*}
 */
export const matchDataTradeDemandMerchant = (data: Record<string, any>) => {
  return request({
    url: '/dataTrade/demand/matchMerchant',
    method: 'post',
    data
  });
};

/**
 * 提交响应方案审核
 * @author anran
 * @date 2026-07-24
 * @param data 方案审核数据，后端字段未确定前暂用宽松结构
 * @returns {*}
 */
export const submitDataTradeDemandSolutionAudit = (data: Record<string, any>) => {
  return request({
    url: '/dataTrade/demand/solutionAudit',
    method: 'post',
    data
  });
};

/**
 * 管理方下架需求（不走流程审核）
 * @author anran
 * @date 2026-07-21
 * @param demandId 需求ID
 * @returns {*}
 */
export const unpublishDataTradeDemand = (demandId: AdminDownDemandPathParams['demandId']) => {
  return request({
    url: `/data-trade/trade/demand/flow/adminDownDemand/${demandId}`,
    method: 'post'
  });
};

/**
 * 删除需求
 * @author anran
 * @date 2026-07-24
 * @param id 需求主键
 * @returns {*}
 */
export const delDataTradeDemand = (id: string | number) => {
  return request({
    url: `/dataTrade/demand/${id}`,
    method: 'put'
  });
};
