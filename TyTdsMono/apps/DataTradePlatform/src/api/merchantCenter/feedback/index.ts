import request from '@/utils/request';
import type { FeedbackDetailVo, FeedbackListQuery, FeedbackVo, R, TableDataInfo } from './types';

export type { FeedbackDetailVo, FeedbackListQuery, FeedbackVo, R, TableDataInfo } from './types';

/** 商户端体验产品反馈接口前缀。 */
const baseUrl = '/data-trade/feedback';

/**
 * 查询商户端体验产品反馈分页列表
 * @author anran
 * @date 2026-08-21
 */
export const listMerchantFeedback = (query: FeedbackListQuery): Promise<TableDataInfo<FeedbackVo>> => {
  return request({ url: `${baseUrl}/list`, method: 'get', params: query });
};

/**
 * 查询商户端体验产品反馈详情
 * @author anran
 * @date 2026-08-21
 */
export const getMerchantFeedbackDetail = (commentId: string | number): Promise<R<FeedbackDetailVo>> => {
  return request({ url: `${baseUrl}/${commentId}`, method: 'get' });
};

/**
 * 删除商户端体验产品反馈
 * @author anran
 * @date 2026-08-21
 */
export const deleteMerchantFeedback = (commentId: string | number): Promise<R<null>> => {
  return request({ url: `${baseUrl}/${commentId}`, method: 'put' });
};
