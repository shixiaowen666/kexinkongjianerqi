import request from '@/utils/request';
import type {
  DataTradeProductExperienceApprovalTypeVo,
  DataTradeProductExperienceQuery,
  DataTradeProductExperienceVo,
  R,
  TableDataInfo
} from './types';

export type {
  DataTradeProductExperienceApprovalTypeVo,
  DataTradeProductExperienceOssFileVo,
  DataTradeProductExperienceQuery,
  DataTradeProductExperienceVo,
  R,
  TableDataInfo
} from './types';

/** 交易后台体验产品管理接口前缀。 */
const baseUrl = '/data-trade/back/productExperience';

/**
 * 查询交易后台体验产品分页列表
 * @author anran
 * @date 2026-08-21
 */
export const listDataTradeProductExperience = (query?: DataTradeProductExperienceQuery): Promise<TableDataInfo<DataTradeProductExperienceVo>> => {
  return request({ url: `${baseUrl}/page`, method: 'post', params: query });
};

/**
 * 查询交易后台体验产品详情
 * @author anran
 * @date 2026-08-21
 */
export const getDataTradeProductExperienceDetail = (prodId: string | number): Promise<R<DataTradeProductExperienceVo>> => {
  return request({ url: `${baseUrl}/detail/${prodId}`, method: 'get' });
};

/**
 * 查询体验产品下架前审批类型
 * @description hasPendingApproval 为 false 可直接下架；为 true 时 approvalType 为 UPDATE/OFFLINE，并附带 recordId
 * @author 吴威振
 * @date 2026-09-15
 */
export const getDataTradeProductExperienceApprovalType = (prodId: string | number): Promise<R<DataTradeProductExperienceApprovalTypeVo>> => {
  return request({ url: `${baseUrl}/approvalType/${prodId}`, method: 'get' });
};

/**
 * 下架体验产品
 * @author anran
 * @date 2026-08-21
 */
export const offlineDataTradeProductExperience = (prodId: string | number): Promise<R<null>> => {
  return request({ url: `${baseUrl}/offline/${prodId}`, method: 'post' });
};
