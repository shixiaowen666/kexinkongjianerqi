/**
 * 标题：      certificate/index.ts
 * 功能：      数据资源证书管理接口
 * 说明：      对接 Apifox「基础支撑模块平台 / 数据相关接口 / 数据资源证书管理」
 */
import request from '@/utils/request';
import type {
  ResourceCertificateCancelBo,
  ResourceCertificateDetailVO,
  ResourceCertificateListResult,
  ResourceCertificateQuery
} from './types';

const baseUrl = '/basic-support';

/**
 * 分页查询数据资源证书
 * GET /basic-support/resource-certificate/page
 */
export const pageResourceCertificate = (query?: ResourceCertificateQuery): Promise<ResourceCertificateListResult> => {
  return request({
    url: `${baseUrl}/resource-certificate/page`,
    method: 'get',
    params: query
  });
};

/**
 * 查询数据资源证书详情
 * GET /basic-support/resource-certificate/{certificateId}
 */
export const getResourceCertificate = (certificateId: string): Promise<{ data: ResourceCertificateDetailVO }> => {
  return request({
    url: `${baseUrl}/resource-certificate/${certificateId}`,
    method: 'get'
  });
};

/**
 * 注销数据资源证书
 * POST /basic-support/resource-certificate/cancel
 */
export const cancelResourceCertificate = (data: ResourceCertificateCancelBo) => {
  return request({
    url: `${baseUrl}/resource-certificate/cancel`,
    method: 'post',
    data
  });
};
