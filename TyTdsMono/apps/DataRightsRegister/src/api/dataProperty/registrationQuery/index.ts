import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import type { RegistrationQueryParams, RegistrationQueryResponse, RegistrationRecord } from './types';

const BASE_URL = '/data-trade/dataProperty/registrationQuery';

/**
 * 查询登记记录列表（分页）
 * @param params 查询参数
 */
export const listRegistrationQuery = (params?: RegistrationQueryParams): AxiosPromise<RegistrationQueryResponse> => {
  return request({
    url: `${BASE_URL}/list`,
    method: 'get',
    params
  });
};

/**
 * 查询登记记录详情
 * @param id 登记记录主键
 */
export const getRegistrationDetail = (id: string | number): AxiosPromise<RegistrationRecord> => {
  return request({
    url: `${BASE_URL}/${id}`,
    method: 'get'
  });
};

/**
 * 导出登记记录
 * @param params 查询参数
 */
export const exportRegistrationQuery = (params?: RegistrationQueryParams): AxiosPromise<Blob> => {
  return request({
    url: `${BASE_URL}/export`,
    method: 'get',
    params,
    responseType: 'blob'
  });
};
