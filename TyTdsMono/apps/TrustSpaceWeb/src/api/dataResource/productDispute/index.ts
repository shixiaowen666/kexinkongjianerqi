import request from '@/utils/request';
import type {
  ProductPublicityDetailRequest,
  ProductPublicityDetailResult,
  ProductPublicityHandleBody,
  ProductPublicityListResult,
  ProductPublicityObjectionDetailRequest,
  ProductPublicityObjectionDetailResult,
  ProductPublicityObjectionListResult,
  ProductPublicityObjectionPageQuery,
  ProductPublicityOperateResult,
  ProductPublicityPageQuery
} from './types';

const baseUrl = 'basic-support';

/**
 * 查询数据产品公示列表
 * @author anran
 * @date 2026-07-21
 * @param query 查询参数
 * @returns {*}
 */
export const listProductPublicity = (query?: ProductPublicityPageQuery): Promise<ProductPublicityListResult> => {
  return request({
    url: `${baseUrl}/productPublicity/list`,
    method: 'get',
    params: query
  });
};

/**
 * 获取数据产品公示详细信息
 * @author anran
 * @date 2026-07-21
 * @param publicityId 公示ID
 * @returns {*}
 */
export const getProductPublicityDetail = ({ publicityId }: ProductPublicityDetailRequest): Promise<ProductPublicityDetailResult> => {
  return request({
    url: `${baseUrl}/productPublicity/${publicityId}`,
    method: 'get'
  });
};

/**
 * 提前结束公示并下发产品证书
 * POST /basic-support/productPublicity/end/{publicityId}
 * @param publicityId 公示 ID
 */
export const endProductPublicity = (publicityId: string | number): Promise<ProductPublicityOperateResult> => {
  return request({
    url: `${baseUrl}/productPublicity/end/${publicityId}`,
    method: 'post'
  });
};

/**
 * 查询数据产品公示异议列表
 * @author anran
 * @date 2026-07-21
 * @param query 查询参数
 * @returns {*}
 */
export const listProductPublicityObjection = (query?: ProductPublicityObjectionPageQuery): Promise<ProductPublicityObjectionListResult> => {
  return request({
    url: `${baseUrl}/productPublicityObjection/list`,
    method: 'get',
    params: query
  });
};

/**
 * 获取数据产品公示异议详细信息
 * @author anran
 * @date 2026-07-21
 * @param objectionId 异议ID
 * @returns {*}
 */
export const getProductPublicityObjectionDetail = ({
  objectionId
}: ProductPublicityObjectionDetailRequest): Promise<ProductPublicityObjectionDetailResult> => {
  return request({
    url: `${baseUrl}/productPublicityObjection/${objectionId}`,
    method: 'get'
  });
};

/**
 * 批量/单条处理异议
 * @author anran
 * @date 2026-07-21
 * @param data 处理参数
 * @returns {*}
 */
export const handleProductPublicityObjection = (data: ProductPublicityHandleBody): Promise<ProductPublicityOperateResult> => {
  return request({
    url: `${baseUrl}/productPublicity/objections/handle`,
    method: 'put',
    data
  });
};
