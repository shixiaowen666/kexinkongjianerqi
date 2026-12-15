import { getToken } from '@/utils/auth';
import { ElNotification } from 'element-plus';
import { useNoticeStore } from '@/store/modules/notice';
import { notifyMessageUnreadChanged } from '@/api/message';

/**
 * 站内信 SSE 实时推送
 * 后端通过 /resource/sse 推送后：
 *  1. 未读数推送 {"type":"unreadCount","unreadCount":2}：取 unreadCount 作为最新未读总条数，
 *     直接交给顶部铃铛更新红点（>0 显示红点、=0 隐藏），不弹提示、不写通知中心、不再请求接口
 *  2. 其他推送：广播未读数变化（铃铛据此调 /message/unread-count 刷新）并弹提示 + 写入通知中心
 */

/** 当前 SSE 连接的关闭函数（登出 / 布局卸载时调用） */
let closeCurrentSSE: (() => void) | null = null;

/** 解析推送内容：JSON 推送（如 {"type":"unreadCount","unreadCount":2}）返回对象，普通文本返回 null */
const parsePushPayload = (message: string): Record<string, any> | null => {
  try {
    const parsed = JSON.parse(message);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
};

/** 初始化站内信 SSE 连接 */
export const initSSE = () => {
  if (import.meta.env.VITE_APP_SSE === 'false') {
    return;
  }

  // 避免重复连接
  closeCurrentSSE?.();

  const url = `${import.meta.env.VITE_APP_BASE_API}/resource/sse?Authorization=Bearer ${getToken()}&clientid=${import.meta.env.VITE_APP_CLIENT_ID}`;

  const { data, error, status, close } = useEventSource(url, [], {
    // 站内信需长期在线：断线后持续重连直到恢复，避免重试次数用尽后彻底失联
    autoReconnect: {
      retries: () => true,
      delay: 5000
    }
  });

  closeCurrentSSE = close;

  // 连接状态：CONNECTING / OPEN / CLOSED
  watch(status, (val) => console.log('[SSE 状态]', val));

  // EventSource 没有区分正常/异常关闭的事件，任何断开都会触发 error，
  // 断线重连属于正常现象，这里静默消费掉，避免污染控制台
  watch(error, () => {
    error.value = null;
  });

  watch(data, () => {
    if (!data.value) return;
    const message = data.value;
    data.value = null;

    console.log('[SSE 收到推送]', message);

    // 心跳等无意义推送直接忽略
    if (/^(ping|pong|heartbeat)$/i.test(message)) return;

    const payload = parsePushPayload(message);

    // 未读数推送：直接取 unreadCount 作为最新未读总条数，让顶部铃铛立刻更新红点
    if (payload && (payload.type === 'unreadCount' || payload.unreadCount !== undefined)) {
      const total = Number(payload.unreadCount);
      // 取到有效数字就用推送值；结构异常时传 undefined，回退为铃铛自行调接口获取
      notifyMessageUnreadChanged(Number.isFinite(total) ? total : undefined);
      return;
    }

    // 1. 通知顶部铃铛刷新未读数（内部走 /message/unread-count 接口）
    notifyMessageUnreadChanged();

    // 2. 弹提示 + 写入通知中心
    useNoticeStore().addNotice({ message, read: false, time: new Date().toLocaleString() });
    ElNotification({ title: '消息', message, type: 'success', duration: 3000 });
  });
};

/** 关闭站内信 SSE 连接 */
export const closeSSE = () => {
  closeCurrentSSE?.();
  closeCurrentSSE = null;
};
