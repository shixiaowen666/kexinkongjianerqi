import request from '@/utils/request';
import type { AxiosPromise } from 'axios';
import type {
  CertificateQuery,
  DataResourceCertificateDetailVo,
  RegistrationQuery,
  TableDataInfoDataAssetRegistrationVo,
  ResourcePublicityQuery,
  TableDataInfoDataResourcePublicityVo,
  RDataResourcePublicityVo,
  ProductPublicityQuery,
  TableDataInfoDataProductPublicityVo,
  RDataProductPublicityVo,
  DataResourcePublicityObjectionBo,
  RVoid
} from './types';

const BASE = '/data-trade-portal/publicity-hall';

// ==================== 1. 数据资产证书查询 ====================

/** 数据资产证书查询（GET /publicity-hall/certificate/{certificateNo}） */
export const getCertificate = (
  certificateNo: string,
  params?: CertificateQuery
): AxiosPromise<DataResourceCertificateDetailVo> => {
  return request({
    url: `${BASE}/certificate/${certificateNo}`,
    method: 'get',
    params
  });
};

// ==================== 2. 数据资产登记查询 ====================

/** 数据资产登记查询（GET /publicity-hall/registrations） */
export const getRegistrations = (
  params: RegistrationQuery
): AxiosPromise<TableDataInfoDataAssetRegistrationVo> => {
  return request({
    url: `${BASE}/registrations`,
    method: 'get',
    params
  });
};

// ==================== 3. 数据资源公示分页 ====================

/** 数据资源公示分页（GET /publicity-hall/resources） */
export const getResources = (
  params: ResourcePublicityQuery
): AxiosPromise<TableDataInfoDataResourcePublicityVo> => {
  return request({
    url: `${BASE}/resources`,
    method: 'get',
    params
  });
};

// ==================== 4. 数据产品公示分页 ====================

/** 数据产品公示分页（GET /publicity-hall/products） */
export const getProducts = (
  params: ProductPublicityQuery
): AxiosPromise<TableDataInfoDataProductPublicityVo> => {
  return request({
    url: `${BASE}/products`,
    method: 'get',
    params
  });
};

// ==================== 5. 数据资源公示详情 ====================

/** 数据资源公示详情（GET /publicity-hall/resources/{publicityId}） */
export const getResourceDetail = (
  publicityId: string
): AxiosPromise<RDataResourcePublicityVo> => {
  return request({
    url: `${BASE}/resources/${publicityId}`,
    method: 'get'
  });
};

// ==================== 6. 数据产品公示详情 ====================

/** 数据产品公示详情（GET /publicity-hall/products/{publicityId}） */
export const getProductDetail = (
  publicityId: string
): AxiosPromise<RDataProductPublicityVo> => {
  return request({
    url: `${BASE}/products/${publicityId}`,
    method: 'get'
  });
};

// ==================== 7. 提交公示异议 ====================

/** 提交公示异议（POST /publicity-hall/publicities/{publicityId}/objections） */
export const submitObjection = (
  publicityId: string,
  data: DataResourcePublicityObjectionBo
): AxiosPromise<RVoid> => {
  return request({
    url: `${BASE}/publicities/${publicityId}/objections`,
    method: 'post',
    data
  });
};
