import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import { CommentQuery, CommentVO } from './types';

const baseUrl = '/data-trade';

/**
 * 评价管理端身份：使用方中心传 BuyerUser，提供方中心传 MerchantUser，平台方传 PlatformAdmin。
 * 不传时由 request 拦截器按用户角色自动补（双身份账号会被补成 MerchantUser）。
 */
export type CommentClientRole = 'BuyerUser' | 'MerchantUser' | 'PlatformAdmin' | 'caiwu' | 'deptManger';

/** 只有显式指定端身份时才写入 client-role 请求头 */
const roleHeaders = (clientRole?: CommentClientRole) => (clientRole ? { 'client-role': clientRole } : undefined);

/**
 * @date 2026-07-10
 * @author 姚磊
 * 查询评价列表
 * @param query 查询条件
 * @param clientRole 端身份：使用方中心传 'BuyerUser'
 */
export const listComment = (query?: CommentQuery, clientRole?: CommentClientRole): AxiosPromise<any> => {
  return request({
    url: `${baseUrl}/comment/list`,
    method: 'get',
    params: query,
    headers: roleHeaders(clientRole)
  });
};

/**
 * @date 2026-07-10
 * @author 姚磊
 * 查询评价详情
 * @param commentId 评价主键
 * @param clientRole 端身份：使用方中心传 'BuyerUser'
 */
export const getComment = (commentId: string | number, clientRole?: CommentClientRole): AxiosPromise<CommentVO> => {
  return request({
    url: `${baseUrl}/comment/${commentId}`,
    method: 'get',
    headers: roleHeaders(clientRole)
  });
};

/**
 * @date 2026-07-10
 * @author 姚磊
 * 删除评价
 * @param commentId 评价主键
 * @param clientRole 端身份：使用方中心传 'BuyerUser'
 */
export const delComment = (commentId: string | number, clientRole?: CommentClientRole): AxiosPromise<any> => {
  return request({
    url: `${baseUrl}/comment/${commentId}`,
    method: 'put',
    headers: roleHeaders(clientRole)
  });
};

/**
 * @date 2026-07-14
 * @author 姚磊
 * 更新评论状态（隐藏/发布）
 * @param commentId 评价主键
 * @param status 状态：0-隐藏，1-显示
 * @param clientRole 端身份：使用方中心传 'BuyerUser'
 */
export const updateCommentStatus = (commentId: string | number, status: 0 | 1, clientRole?: CommentClientRole): AxiosPromise<any> => {
  return request({
    url: `${baseUrl}/comment/${commentId}`,
    method: 'put',
    params: { status },
    headers: roleHeaders(clientRole)
  });
};
