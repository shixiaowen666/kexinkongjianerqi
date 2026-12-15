import { omitPageParams } from '@/utils/dict';
import request from '@/utils/request';
import { AxiosPromise } from 'axios';

/**
 * @date 2026-07-20
 * @author 黄斌斌
 * 接口描述：数据资源目录列表
 */
export const listDataResource = (data?: any): AxiosPromise<[]> => {
  return request({
    url: '/basic-support/dataCatalog/dataResourceCatalog?pageNum=' + data.pageNum + '&pageSize=' + data.pageSize,
    method: 'post',
    data: omitPageParams(data),
    headers: { repeatSubmit: false }
  });
};

/**
 * @date 2026-07-20
 * @author 黄斌斌
 * 接口描述：数据资源目录详情
 */
export const getDataResourceDetail = (id: string): AxiosPromise<[]> => {
  return request({
    url: `/basic-support/dataCatalog/dataResourceCatalogDetail/${id}`,
    method: 'get'
  });
};

/**
 * @date 2026-08-13
 * @author 黄斌斌
 * 接口描述：数据资源目录列表导出
 */
export const exportDataResource = (data?: any): Promise<Blob> => {
  return request({
    url: '/basic-support/dataCatalog/dataResourceCatalog/export',
    method: 'post',
    data: omitPageParams(data),
    responseType: 'blob'
  });
};
