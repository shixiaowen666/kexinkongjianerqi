import { omitPageParams } from '@/utils/dict';
import request from '@/utils/request';
import { AxiosPromise } from 'axios';

/**
 * @date 2026-08-06
 * @author 黄斌斌
 * 接口描述：全域-数据资源目录列表
 */
export const listDataResource = (data?: any): AxiosPromise<[]> => {
  return request({
    url: '/basic-support/dataCatalog/whole_resource_page?pageNum=' + data.pageNum + '&pageSize=' + data.pageSize,
    method: 'post',
    data: omitPageParams(data),
    headers: { repeatSubmit: false }
  });
};

/**
 * @date 2026-08-06
 * @author 黄斌斌
 * 接口描述：全域-数据产品目录列表
 */
export const listDataProduct = (data?: any): AxiosPromise<[]> => {
  return request({
    url: '/basic-support/dataCatalog/whole_product_page?pageNum=' + data.pageNum + '&pageSize=' + data.pageSize,
    method: 'post',
    data: omitPageParams(data),
    headers: { repeatSubmit: false }
  });
};

/**
 * @date 2026-08-10
 * @author 黄斌斌
 * 接口描述：全域-数据资源详情
 */
export const getDataResourceDetail = (id: any): AxiosPromise<[]> => {
  return request({
    url: '/basic-support/dataCatalog/whole_resource/' + id,
    method: 'get'
  });
};

/**
 * @date 2026-08-10
 * @author 黄斌斌
 * 接口描述：全域-数据产品详情
 */
export const getDataProductDetail = (id: any): AxiosPromise<[]> => {
  return request({
    url: '/basic-support/dataCatalog/whole_product/' + id,
    method: 'get'
  });
};
