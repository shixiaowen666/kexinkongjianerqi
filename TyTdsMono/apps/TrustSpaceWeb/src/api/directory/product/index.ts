import { omitPageParams } from '@/utils/dict';
import request from '@/utils/request';
import { AxiosPromise } from 'axios';

/**
 * @date 2026-07-20
 * @author 黄斌斌
 * 接口描述：数据产品目录列表
 */
export const listDataProduct = (data?: any): AxiosPromise<[]> => {
  return request({
    url: '/basic-support/dataCatalog/dataProductCatalog?pageNum=' + data.pageNum + '&pageSize=' + data.pageSize,
    method: 'post',
    data: omitPageParams(data),
    headers: { repeatSubmit: false }
  });
};

/**
 * @date 2026-07-25
 * @author 黄斌斌
 * 获取数据产品详情
 */
export const getDataProductDetail = (id: string): AxiosPromise<[]> => {
  return request({
    url: '/basic-support/dataCatalog/dataProductCatalogDetail/' + id,
    method: 'get'
  });
};

/**
 * @date 2026-08-14
 * @author 黄斌斌
 * 接口描述：数据产品目录列表导出
 */
export const exportDataProductList = (params?: any): Promise<Blob> => {
  return request({
    url: '/basic-support/dataCatalog/dataProductCatalog/export',
    method: 'post',
    data: omitPageParams(params),
    responseType: 'blob'
  });
};
