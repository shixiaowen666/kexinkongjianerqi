/**
 * 站内信相关类型声明
 * 与 api/message/index.ts 配套使用
 */

/**
 * 未读消息数量返回结构
 * （先按后端实际返回打印观察，字段可调整）
 */
export interface UnreadCountResult {
  total?: number;
  [key: string]: any;
}

/**
 * 消息列表查询参数
 */
export interface MessageListParams {
  pageNum: number;
  pageSize: number;
  msgType?: number;
  title?: string;
}

/**
 * 删除消息参数
 */
export interface DeleteMessagesParams {
  /** 消息类型 1=系统 2=审核 3=待办 4=咨询；“全部”Tab 下删除时传空字符串 */
  msgType?: number | string;
  /** 要删除的消息 ID 列表；按分类“全部删除”时传空数组 */
  msgIds?: Array<string | number>;
}

/** 未读数变化事件携带的明细 */
export interface MessageUnreadChangedDetail {
  /**
   * 最新未读总条数
   * SSE 等推送方收到推送时携带，顶部铃铛可直接用该值更新红点，无需再请求接口；
   * 未携带时（如列表页本地已读/删除）由监听方调接口获取
   */
  unreadCount?: number;
}

/**
 * 消息详情返回结构
 * GET /data-trade/message/detail/{id}
 */
export interface MessageDetailResult {
  /** 消息主键 */
  id?: string | number;
  /** 发送方 ID */
  senderId?: string | number | null;
  /** 接收用户 ID */
  userId?: string | number;
  /** 业务 ID（占位符 {0} 替换来源） */
  bizId?: string | number;
  /** 业务类型（order 等，用于点击链接跳转） */
  bizType?: string;
  /** 消息正文（可能含 {0} 占位符） */
  content?: string;
  /** 发送时间 */
  createTime?: string;
  /** 读取时间 */
  readTime?: string;
  /** 消息类型 1=系统 2=审核 3=待办 4=咨询 */
  msgType?: number;
  /** 消息状态 0=未读 1=已读 */
  status?: number;
  /** 模板编码 */
  templateCode?: string;
  /** 消息标题 */
  title?: string;
}
