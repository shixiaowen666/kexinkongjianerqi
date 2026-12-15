/**
 * 标题：         message/index.ts
 * 功能：         站内信（消息中心）相关接口
 * 说明：         数据交易平台前缀统一为 /data-trade/message
 * 当前版本：     1.0
 * 创建信息：     Created by 姚磊 on 2026-09-16
 */
import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import type { UnreadCountResult, MessageListParams, DeleteMessagesParams, MessageUnreadChangedDetail, MessageDetailResult } from './types';

/**
 * 站内信接口前缀
 * 后端路径若有差异，只需调整此常量
 */
const MESSAGE_BASE_URL = '/data-trade/message';

/**
 * @date 2026-09-16
 * @author 姚磊
 * 获取未读消息总数
 * GET /data-trade/message/unread-count
 */
export function getUnreadCount(): AxiosPromise<UnreadCountResult> {
  return request({
    url: `${MESSAGE_BASE_URL}/unread-count`,
    method: 'get'
  });
}

/**
 * @date 2026-09-16
 * @author 姚磊
 * 按类型获取未读消息数
 * GET /data-trade/message/unread-count-by-type
 */
export function getUnreadCountByType(): AxiosPromise<any> {
  return request({
    url: `${MESSAGE_BASE_URL}/unread-count-by-type`,
    method: 'get'
  });
}

/**
 * @date 2026-09-16
 * @author 姚磊
 * 获取消息列表
 * GET /data-trade/message/list
 * @param params 分页及筛选条件（pageNum、pageSize、msgType、title）
 */
export function getMessageList(params: MessageListParams): AxiosPromise<any> {
  return request({
    url: `${MESSAGE_BASE_URL}/list`,
    method: 'get',
    params
  });
}

/**
 * @date 2026-09-16
 * @author 姚磊
 * 全部标记已读（按类型）
 * PUT /data-trade/message/read-all
 * @param msgType 消息类型 1=系统 2=审核 3=待办 4=咨询，不传表示全部
 */
export function readAllMessages(msgType?: number): AxiosPromise<any> {
  return request({
    url: `${MESSAGE_BASE_URL}/read-all`,
    method: 'put',
    params: msgType !== undefined ? { msgType } : {}
  });
}

/**
 * @date 2026-09-16
 * @author 姚磊
 * 删除消息
 * DELETE /data-trade/message/delete
 * body 规则：
 *  - 具体分类 Tab 勾选删除：{ msgType, msgIds: [...] }
 *  - 具体分类 Tab 全部删除：{ msgType, msgIds: [] }
 *  - “全部”Tab 勾选删除：{ msgIds: [...] }（不传 msgType）
 *  - “全部”Tab 全部删除：无 body，直接调接口
 * @param params 删除参数（msgType、msgIds）
 */
export function deleteMessages(params?: DeleteMessagesParams): AxiosPromise<any> {
  return request({
    url: `${MESSAGE_BASE_URL}/delete`,
    method: 'put',
    ...(params ? { data: params } : {})
  });
}

/**
 * @date 2026-09-16
 * @author 姚磊
 * 获取消息详情
 * GET /data-trade/message/detail/{id}
 * @param id 消息 ID
 */
export function getMessageDetail(id: string | number): AxiosPromise<MessageDetailResult> {
  return request({
    url: `${MESSAGE_BASE_URL}/detail/${id}`,
    method: 'get'
  });
}

/**
 * @date 2026-09-16
 * @author 姚磊
 * 站内信未读数变化事件名
 * 消息列表页执行已读/删除等操作后广播，顶部铃铛（StationMessageCenter）监听后刷新红点
 */
export const MESSAGE_UNREAD_CHANGED_EVENT = 'station-message:unread-changed';

/**
 * @date 2026-09-16
 * @author 姚磊
 * 广播站内信未读数变化，通知顶部铃铛刷新
 * @param unreadCount 已知的最新未读总条数（如 SSE 推送内容），传入后铃铛直接用该值更新红点，不再请求接口
 */
export function notifyMessageUnreadChanged(unreadCount?: number): void {
  window.dispatchEvent(
    new CustomEvent(MESSAGE_UNREAD_CHANGED_EVENT, {
      detail: { unreadCount } as MessageUnreadChangedDetail
    })
  );
}
