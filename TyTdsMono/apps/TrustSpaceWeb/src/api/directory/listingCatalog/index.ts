/**
 * 标题：      listingCatalog/index.ts
 * 功能：      产品上架目录接口
 * 说明：      列表查询
 * 当前版本：   1.1
 * 开发信息：   Created by 黄斌斌 2026-08-11
 * 修改记录：
 *   2026-08-11  修正分页 URL 拼接
 */
import { omitPageParams } from '@/utils/dict';
import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import type { ListingCatalogDetail, ListingCatalogItem, ListingCatalogPageQuery } from './types';

/**
 * @date 2026-08-11
 * @author 黄斌斌
 * 接口描述：产品上架目录列表
 */
export const productListingDirectory = (data?: ListingCatalogPageQuery): AxiosPromise<ListingCatalogItem[]> => {
  return request({
    url: '/basic-support/dataCatalog/productListingCatalog?pageNum=' + data?.pageNum + '&pageSize=' + data?.pageSize,
    method: 'post',
    data: omitPageParams(data),
    headers: { repeatSubmit: false }
  });
};

/**
 * @date 2026-08-11
 * @author 黄斌斌
 * 接口描述：产品上架目录详情
 */
export const productListingDirectoryDetail = (id: string | number): AxiosPromise<ListingCatalogDetail> => {
  return request({
    url: '/basic-support/dataCatalog/productListingCatalogDetail/' + id,
    method: 'get'
  });
};

/**
 * @date 2026-08-13
 * @author 黄斌斌
 * 接口描述：产品上架目录列表导出
 */
export const exportProductListingDirectory = (params?: ListingCatalogPageQuery): Promise<Blob> => {
  return request({
    url: '/basic-support/dataCatalog/productListingCatalog/export',
    method: 'post',
    data: omitPageParams(params),
    responseType: 'blob'
  });
};
