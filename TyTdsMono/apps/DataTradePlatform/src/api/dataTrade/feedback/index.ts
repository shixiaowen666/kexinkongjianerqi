import request from '@/utils/request';
import type { FeedbackDetailVo, FeedbackListQuery, FeedbackVo, R, TableDataInfo } from './types';

export type { FeedbackDetailVo, FeedbackListQuery, FeedbackVo, R, TableDataInfo } from './types';

/** 交易后台体验产品反馈接口前缀。 */
const baseUrl = '/data-trade/feedback';

/**
 * 查询交易后台体验产品反馈分页列表
 * @author anran
 * @date 2026-08-21
 */
export const listDataTradeFeedback = (query: FeedbackListQuery): Promise<TableDataInfo<FeedbackVo>> => {
  return request({ url: `${baseUrl}/list`, method: 'get', params: query });
};

/**
 * 查询交易后台体验产品反馈详情
 * @author anran
 * @date 2026-08-21
 */
export const getDataTradeFeedbackDetail = (commentId: string | number): Promise<R<FeedbackDetailVo>> => {
  return request({ url: `${baseUrl}/${commentId}`, method: 'get' });
};

/**
 * 删除交易后台体验产品反馈
 * @author anran
 * @date 2026-08-21
 */
export const deleteDataTradeFeedback = (commentId: string | number): Promise<R<null>> => {
  return request({ url: `${baseUrl}/${commentId}`, method: 'put' });
};
