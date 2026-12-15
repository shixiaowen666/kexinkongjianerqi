import request from '@/utils/request';
import type {
  ProductCertificateCancelBody,
  ProductCertificateDetailRequest,
  ProductCertificateDetailResult,
  ProductCertificateListResult,
  ProductCertificateOperateResult,
  ProductCertificatePageQuery
} from './types';

const baseUrl = 'basic-support';

/**
 * 查询证书列表
 * @author anran
 * @date 2026-07-21
 * @param query
 * @returns {*}
 */
export const listProductCertificate = (query?: ProductCertificatePageQuery): Promise<ProductCertificateListResult> => {
  return request({
    url: `${baseUrl}/dataProductCertificate/list`,
    method: 'get',
    params: query
  });
};

/**
 * 获取证书详情
 * @author anran
 * @date 2026-07-21
 * @param certificateId
 * @returns {*}
 */
export const getProductCertificateDetail = ({ certificateId }: ProductCertificateDetailRequest): Promise<ProductCertificateDetailResult> => {
  return request({
    url: `${baseUrl}/dataProductCertificate/${certificateId}`,
    method: 'get'
  });
};

/**
 * 注销证书
 * @author anran
 * @date 2026-07-21
 * @param data
 * @returns {*}
 */
export const cancelProductCertificate = (data: ProductCertificateCancelBody): Promise<ProductCertificateOperateResult> => {
  return request({
    url: `${baseUrl}/dataProductCertificate/cancel`,
    method: 'post',
    data
  });
};
