/*
 * 标题：      comment.ts
 * 功能：      订单评价 API
 * 开发信息：   Created by 李杰 2026-07-18
 * 修改记录：
 * 修改人：     李杰
 *   - 2026-07-18：新增评价接口
 */
import request from '@/utils/request';

/**
 * 评论信息
 */
export interface CommentBo {
  /** 主键（可选） */
  id?: string;
  /** 订单ID */
  orderId: string;
  /** 评论内容（可选） */
  content?: string;
  /** 评分（1-5） */
  grade: number;
  /** 产品类型：1-正式产品，2-体验产品 */
  productType: 1 | 2;
}

/**
 * 评论响应
 */
export interface CommentResult {
  code: number;
  msg: string;
  data: number;
}

/**
 * 新增评论
 * @description 买方对订单进行评价
 * @param params 评论信息
 * @returns Promise<CommentResult>
 */
export const postComment = (params: CommentBo) => {
  return request<CommentResult>({
    url: '/data-trade/comment',
    method: 'post',
    data: params
  });
};
