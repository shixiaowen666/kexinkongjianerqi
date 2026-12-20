/**
 * 标题：      api/trustspace/message/types.ts
 * 功能：      消息中心（P19）类型契约
 * 说明：      与后端 org.dromara.trustspace.message.domain.{vo,bo} 字段一致。
 * 当前版本：   2.0
 * 创建信息：   AI研发(W3) 2026-12-11
 */
import type { PageQuery } from '../types';

export type MsgType = 'AUDIT_RESULT' | 'TASK_REMIND' | 'DEMAND_MATCH' | 'NOTICE' | 'PLATFORM';
export type MsgTargetType = 'USER' | 'ROLE' | 'SPACE' | 'ALL';

export interface TsMessageVo {
  messageId: number | string;
  spaceId?: number | string;
  msgType: MsgType;
  title: string;
  content?: string;
  senderId?: number | string;
  senderName?: string;
  bizType?: string;
  bizId?: number | string;
  routePath?: string;
  targetType: MsgTargetType;
  targetIds?: string;
  sendTime: string;
  createTime?: string;
  readFlag?: boolean;
  readTime?: string;
  targetCount?: number;
  readCount?: number;
}

export interface TsMessageQuery extends PageQuery {
  keyword?: string;
  msgTypes?: string[];
  unreadOnly?: boolean;
  spaceId?: number | string;
  sentByMe?: boolean;
}

export interface TsMessagePublishBo {
  msgType: MsgType | '';
  title: string;
  content?: string;
  targetType: MsgTargetType;
  targetIds?: string[];
  spaceId?: number | string;
  routePath?: string;
}
