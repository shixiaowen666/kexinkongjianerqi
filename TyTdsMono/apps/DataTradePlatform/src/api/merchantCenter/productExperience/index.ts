import request from '@/utils/request';
import type { DataProductExperienceConfigBo, DataProductExperienceQuery, DataProductExperienceVo, R, TableDataInfo } from './types';

export type {
  DataProductExperienceConfigBo,
  DataProductExperienceOssFileVo,
  DataProductExperienceQuery,
  DataProductExperienceVo,
  R,
  TableDataInfo
} from './types';

/**
 * 查询体验产品管理分页列表
 * @author anran
 * @date 2026-08-20
 */
export const listProductExperience = (query?: DataProductExperienceQuery): Promise<TableDataInfo<DataProductExperienceVo>> => {
  return request({ url: '/data-trade/product_experience/page', method: 'post', params: query });
};

/**
 * 查询体验产品详情
 * @author anran
 * @date 2026-08-20
 */
export const getProductExperienceDetail = (prodId: string | number): Promise<R<DataProductExperienceVo>> => {
  return request({ url: `/data-trade/product_experience/detail/${prodId}`, method: 'get' });
};

/**
 * 提交体验产品上架申请
 * @author anran
 * @date 2026-08-20
 */
export const submitProductExperienceOnline = (data: DataProductExperienceConfigBo): Promise<R<null>> => {
  return request({ url: '/data-trade/product_experience/online', method: 'post', data });
};

/**
 * 提交体验产品更新申请
 * @author anran
 * @date 2026-08-20
 */
export const submitProductExperienceUpdate = (data: DataProductExperienceConfigBo): Promise<R<null>> => {
  return request({ url: '/data-trade/product_experience/update', method: 'post', data });
};

/**
 * 提交体验产品下架申请
 * @author anran
 * @date 2026-08-20
 */
export const submitProductExperienceOffline = (prodId: string | number): Promise<R<null>> => {
  return request({ url: `/data-trade/product_experience/offline/${prodId}`, method: 'post' });
};
