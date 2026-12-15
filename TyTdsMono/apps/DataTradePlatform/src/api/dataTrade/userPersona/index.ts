import request from '@/utils/request';
import type {
  RBoolean,
  RVoid,
  TenantOperationDetailQuery,
  TenantOperationDetailResponse,
  TenantOperationListQuery,
  TenantOperationListResponse,
  TenantUserEditDto,
  TenantUserListQuery,
  TenantUserListResponse,
  TenantUserStatusQuery
} from './types';

export * from './types';

/**
 * - 分页查询租户运营列表
 * - @author anran
 * - @date 2026-08-04
 */
export const getUserPersonaList = (query?: TenantOperationListQuery) => {
  return request<TenantOperationListResponse>({
    url: '/data-trade/merchantOperation/tenantList',
    method: 'get',
    params: query
  }) as unknown as Promise<TenantOperationListResponse>;
};

/**
 * - 查询租户运营详情
 * - @author anran
 * - @date 2026-08-04
 */
export const getUserPersonaDetail = (query: TenantOperationDetailQuery) => {
  return request<TenantOperationDetailResponse>({
    url: '/data-trade/merchantOperation/detail',
    method: 'get',
    params: query
  }) as unknown as Promise<TenantOperationDetailResponse>;
};

/**
 * - 分页查询租户用户列表
 * - @author anran
 * - @date 2026-08-04
 */
export const getUserPersonaUserList = (query: TenantUserListQuery) => {
  return request<TenantUserListResponse>({
    url: '/data-trade/merchantOperation/userList',
    method: 'get',
    params: query
  }) as unknown as Promise<TenantUserListResponse>;
};

/**
 * - 禁用用户
 * - @author anran
 * - @date 2026-08-04
 */
export const changeUserPersonaUserStatus = (query: TenantUserStatusQuery) => {
  return request<RBoolean>({
    url: '/data-trade/merchantOperation/changeStatus',
    method: 'put',
    params: query
  }) as unknown as Promise<RBoolean>;
};

/**
 * - 编辑用户
 * - @author anran
 * - @date 2026-08-04
 */
export const editUserPersonaUser = (data: TenantUserEditDto) => {
  return request<RVoid>({
    url: '/data-trade/merchantOperation/edit',
    method: 'put',
    data
  }) as unknown as Promise<RVoid>;
};

/**
 * - 下载可信身份凭证
 * - @author anran
 * - @date 2026-08-04
 */
export const downloadUserPersonaTrusted = (userId: number) => {
  return request({
    url: '/data-trade/merchantOperation/downloadTrusted',
    method: 'get',
    params: { userId },
    responseType: 'blob'
  }) as unknown as Promise<Blob>;
};
