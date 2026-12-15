import request from '@/utils/request';
import type {
  DrivenOperationListQuery,
  DrivenOperationListResponse,
  MerchantBizDetailQuery,
  MerchantBizDetailResponse,
  MerchantBizEditBO,
  MerchantOperationCustomerManagerResponse,
  RVoid
} from './types';

export * from './types';

/**
 * 分页查询数商运营列表
 * @author anran
 * @date 2026-08-05
 */
export const getDrivenOperationList = (query?: DrivenOperationListQuery) => {
  return request<DrivenOperationListResponse>({
    url: '/data-trade/merchantOperation/merchantList',
    method: 'get',
    params: query
  }) as unknown as Promise<DrivenOperationListResponse>;
};

/**
 * 导出数商列表
 * @author anran
 * @date 2026-08-12
 */
export const exportDrivenOperationList = (query?: Omit<DrivenOperationListQuery, 'pageNum' | 'pageSize'>) => {
  return request<Blob>({
    url: '/data-trade/merchantOperation/export',
    method: 'post',
    params: query,
    responseType: 'blob'
  }) as unknown as Promise<Blob>;
};

/**
 * 查询数商详情
 * @author anran
 * @date 2026-08-12
 */
export const getDrivenOperationDetail = (query: MerchantBizDetailQuery) => {
  return request<MerchantBizDetailResponse>({
    url: '/data-trade/merchantOperation/bizDetail',
    method: 'get',
    params: query
  }) as unknown as Promise<MerchantBizDetailResponse>;
};

/** 查询数商运营可选推荐人 */
export const getDrivenOperationCustomerManagers = () => {
  return request<MerchantOperationCustomerManagerResponse>({
    url: '/data-trade/user/customerManagers',
    method: 'get'
  }) as unknown as Promise<MerchantOperationCustomerManagerResponse>;
};

/**
 * 编辑数商运营信息
 * @author anran
 * @date 2026-08-12
 */
export const editDrivenOperation = (data: MerchantBizEditBO) => {
  return request<RVoid>({
    url: '/data-trade/merchantOperation/editBiz',
    method: 'put',
    data
  }) as unknown as Promise<RVoid>;
};
