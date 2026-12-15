/**
 * 标题：      tsMessage.ts
 * 功能：      二期消息中心轻量 store：未读数（顶栏角标）
 * 说明：      未读数接口 GET /trustspace/message/unreadCount 由 W3（生态伙伴 / 消息中心）实现，已在 main；接口异常时静默失败、角标为 0。
 * 当前版本：   2.0
 * 创建信息：   AI研发 2026-12-11
 */
import { defineStore } from 'pinia';
import request from '@sx2a/utils/request';

export const useTsMessageStore = defineStore('sx2aMessage', () => {
  const unreadCount = ref(0);
  const lastRefresh = ref(0);

  /** 刷新未读数（30s 内不重复请求） */
  const refreshUnread = async (force = false) => {
    const now = Date.now();
    if (!force && now - lastRefresh.value < 30_000) return;
    lastRefresh.value = now;
    try {
      const res: any = await request({ url: '/trustspace/message/unreadCount', method: 'get', headers: { silent: 'true' } });
      unreadCount.value = Number(res?.data ?? 0) || 0;
    } catch {
      unreadCount.value = 0;
    }
  };

  const setUnread = (n: number) => {
    unreadCount.value = Math.max(0, n);
  };

  return { unreadCount, refreshUnread, setUnread };
});
