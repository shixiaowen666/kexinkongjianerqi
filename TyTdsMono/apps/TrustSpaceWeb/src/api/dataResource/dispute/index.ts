/**
 * 标题：      dispute/index.ts
 * 功能：      数据资源公示（异议）接口
 * 说明：      对接 Apifox「基础支撑模块平台 / 数据相关接口 / 数据资源公示」
 */
import request from '@/utils/request';
import type {
  ResourcePublicityHandleBo,
  ResourcePublicityListResult,
  ResourcePublicityObjectionListResult,
  ResourcePublicityObjectionQuery,
  ResourcePublicityObjectionSaveBo,
  ResourcePublicityObjectionVO,
  ResourcePublicityQuery,
  ResourcePublicityVO
} from './types';

const baseUrl = '/basic-support';

/**
 * 查询数据资源公示分页列表
 * GET /basic-support/resource-publicity/page
 */
export const pageResourcePublicity = (query?: ResourcePublicityQuery): Promise<ResourcePublicityListResult> => {
  return request({
    url: `${baseUrl}/resource-publicity/page`,
    method: 'get',
    params: query
  });
};

/**
 * 获取数据资源公示详细信息
 * GET /basic-support/resource-publicity/{publicityId}
 */
export const getResourcePublicity = (publicityId: string): Promise<{ data: ResourcePublicityVO }> => {
  return request({
    url: `${baseUrl}/resource-publicity/${publicityId}`,
    method: 'get'
  });
};

/**
 * 提前结束公示并下发资源证书
 * POST /basic-support/resource-publicity/end/{publicityId}
 * @param publicityId 公示 ID
 */
export const endResourcePublicity = (publicityId: string | number) => {
  return request({
    url: `${baseUrl}/resource-publicity/end/${publicityId}`,
    method: 'post'
  });
};

/**
 * 查询数据资源公示异议分页列表
 * GET /basic-support/resource-publicity/objection/page
 */
export const pageResourcePublicityObjection = (
  query?: ResourcePublicityObjectionQuery
): Promise<ResourcePublicityObjectionListResult> => {
  return request({
    url: `${baseUrl}/resource-publicity/objection/page`,
    method: 'get',
    params: query
  });
};

/**
 * 获取数据资源公示异议详细信息
 * GET /basic-support/resource-publicity/objection/{objectionId}
 */
export const getResourcePublicityObjection = (objectionId: string): Promise<{ data: ResourcePublicityObjectionVO }> => {
  return request({
    url: `${baseUrl}/resource-publicity/objection/${objectionId}`,
    method: 'get'
  });
};

/**
 * 批量处理异议
 * PUT /basic-support/resource-publicity/objections/handle
 */
export const handleResourcePublicityObjections = (data: ResourcePublicityHandleBo) => {
  return request({
    url: `${baseUrl}/resource-publicity/objections/handle`,
    method: 'put',
    data
  });
};

