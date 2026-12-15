<!--
  标题：         StationMessageCenter.vue
  功能：         顶栏站内信入口 + 点击弹出的站内信中心浮窗（系统/审核/待办/咨询）
  当前版本：     1.0
  创建信息：     Created by 姚磊 2026-09-05
-->
<template>
  <el-popover v-model:visible="visible" placement="bottom" :width="420" trigger="click" popper-class="station-message-popper">
    <template #reference>
      <div class="station-message-bell" aria-label="站内信">
        <el-badge is-dot :hidden="unreadCount === 0">
          <svg-icon icon-class="bell" class="station-message-bell__icon" />
        </el-badge>
      </div>
    </template>

    <!-- 站内信面板 -->
    <div class="station-message">
      <div class="station-message__tabs">
        <div
          v-for="tab in tabs"
          :key="tab.key"
          class="station-message__tab"
          :class="{ active: activeTab === tab.key }"
          @click="handleSwitchTab(tab.key)"
        >
          <span class="station-message__tab-text">{{ tab.label }}</span>
          <span v-if="unreadMap[tab.key] > 0" class="station-message__tab-badge">
            {{ unreadMap[tab.key] > 99 ? '99+' : unreadMap[tab.key] }}
          </span>
        </div>
      </div>

      <div ref="listRef" class="station-message__list" @scroll="handleScroll">
        <template v-if="currentList.length > 0">
          <div v-for="item in currentList" :key="item.id" class="station-message__card" :class="{ read: item.read }">
            <!-- 卡片头：图标 + 分类 + 时间 -->
            <div class="station-message__card-head">
              <div class="station-message__card-title">
                <span class="station-message__card-icon">
                  <svg-icon icon-class="bell" />
                </span>
                <span>{{ item.category }}</span>
              </div>
              <div class="station-message__card-time">{{ item.time }}</div>
            </div>

            <!-- 小标题 + 未读红点 -->
            <div class="station-message__card-subtitle">
              <span class="station-message__dot" :class="{ read: item.read }" />
              <span class="station-message__card-subtitle-text">{{ item.title }}</span>
            </div>

            <!-- 内容 -->
            <div class="station-message__card-content" :class="{ expand: item.expand }">
              {{ item.content }}
            </div>

            <!-- 卡片尾：查看详情 -->
            <div class="station-message__card-foot" @click.stop="handleOpenDetail(item)">
              <span class="station-message__card-link">
                查看详情
                <el-icon class="station-message__card-link-arrow"><ArrowRight /></el-icon>
              </span>
            </div>
          </div>
        </template>
        <el-empty v-else-if="!pageParams.loading" description="暂无消息" :image-size="80" />
        <div v-if="pageParams.loading || (!pageParams.hasMore && currentList.length > 0)" class="station-message__list-end">
          <template v-if="pageParams.loading">
            <el-icon class="is-loading"><Loading /></el-icon>
            加载中...
          </template>
          <template v-else>已经到底啦</template>
        </div>
      </div>

      <div class="station-message__footer">
        <span class="station-message__footer-btn" @click="handleReadAll">全部已读</span>
        <span class="station-message__footer-btn" @click="handleViewAll">
          查看全部通知
          <el-icon class="station-message__footer-arrow"><ArrowRight /></el-icon>
        </span>
      </div>
    </div>
  </el-popover>
</template>

<script setup lang="ts" name="StationMessageCenter">
import { getUnreadCount, getUnreadCountByType, getMessageList, readAllMessages, MESSAGE_UNREAD_CHANGED_EVENT } from '@/api/message';
import type { MessageUnreadChangedDetail } from '@/api/message/types';
import { ArrowRight, Loading } from '@element-plus/icons-vue';

type MessageType = 'system' | 'audit' | 'todo' | 'consult';

interface StationMessage {
  id: number;
  type: MessageType;
  category: string;
  title: string;
  content: string;
  time: string;
  read: boolean;
  expand: boolean;
}

const router = useRouter();

const visible = ref(false);
const activeTab = ref<MessageType>('system');

const tabs = [
  { key: 'system' as MessageType, label: '系统通知' },
  { key: 'audit' as MessageType, label: '审核通知' },
  { key: 'todo' as MessageType, label: '待办通知' },
  { key: 'consult' as MessageType, label: '咨询通知' }
];

// 站内信列表（当前 Tab 的数据）
const messages = ref<StationMessage[]>([]);

const currentList = computed(() => messages.value);

// 分类 → 后端 msgType
const tabCodeMap: Record<MessageType, number> = {
  system: 1,
  audit: 2,
  todo: 3,
  consult: 4
};

// Tab 未读数映射：1=系统通知 2=审核通知 3=待办通知 4=咨询通知
const typeCodeMap: Record<number, MessageType> = {
  1: 'system',
  2: 'audit',
  3: 'todo',
  4: 'consult'
};

const tabUnreadMap = reactive<Record<MessageType, number>>({
  system: 0,
  audit: 0,
  todo: 0,
  consult: 0
});

const unreadMap = computed(() => tabUnreadMap);

// 分页与滚动加载
const listRef = ref<HTMLElement | null>(null);
const pageParams = reactive({
  pageNum: 1,
  pageSize: 10,
  total: 0,
  loading: false,
  hasMore: true,
  /** 首屏内容不足一屏时自动补拉的页数计数（防止死循环） */
  autoFill: 0
});

// 顶部铃铛红点：由独立接口控制，与面板内列表数据分开
const unreadCount = ref(0);

/** 更新铃铛红点：总未读数大于 0 显示红点，否则隐藏 */
const applyUnreadCount = (count: unknown) => {
  const num = Number(count);
  unreadCount.value = Number.isFinite(num) && num > 0 ? num : 0;
};

/** 调接口获取未读总数（推送未携带总数时的兜底） */
const fetchUnreadCount = async () => {
  try {
    const res: any = await getUnreadCount();
    // 接口返回 { code, msg, data }，data 为未读总数
    applyUnreadCount(res?.data ?? 0);
  } catch (error) {
    console.error('[未读消息数获取失败]', error);
  }
};

onMounted(() => {
  fetchUnreadCount();
  window.addEventListener(MESSAGE_UNREAD_CHANGED_EVENT, handleUnreadChanged);
});

onBeforeUnmount(() => {
  window.removeEventListener(MESSAGE_UNREAD_CHANGED_EVENT, handleUnreadChanged);
});

/** 点击铃铛展开浮窗时，按类型拉取未读数 */
const fetchUnreadCountByType = async () => {
  try {
    const res: any = await getUnreadCountByType();
    const data = res?.data || {};
    Object.keys(data).forEach((key) => {
      const type = typeCodeMap[Number(key)];
      if (type) {
        tabUnreadMap[type] = Number(data[key]) || 0;
      }
    });
  } catch (error) {
    console.error('[按类型未读数获取失败]', error);
  }
};

watch(visible, (val) => {
  if (val) {
    // 每次展开都重新拉取红点总未读数 + 各 Tab 未读数
    fetchUnreadCount();
    fetchUnreadCountByType();
    loadMessages(true);
  }
});

/**
 * 收到未读数变化广播后：刷新红点与各 Tab 角标
 * - 广播方带上了最新未读总数（SSE 推送）：直接用该值更新铃铛红点，不再请求接口
 * - 未带总数（列表页已读/删除等本地操作）：调接口获取
 */
const handleUnreadChanged = (evt?: Event) => {
  const pushed = (evt as CustomEvent<MessageUnreadChangedDetail> | undefined)?.detail?.unreadCount;
  if (typeof pushed === 'number' && Number.isFinite(pushed)) {
    applyUnreadCount(pushed);
  } else {
    fetchUnreadCount();
  }
  // 各 Tab 角标/列表仅在面板展开时才有意义，收起状态不请求
  if (visible.value) {
    fetchUnreadCountByType();
    loadMessages(true);
  }
};

/** 后端行数据 → 组件消息结构 */
const mapMessage = (row: any): StationMessage => {
  const msgType = Number(row.msgType ?? row.messageType ?? row.type ?? tabCodeMap[activeTab.value]);
  const type = typeCodeMap[msgType] || activeTab.value;
  return {
    id: row.id ?? row.messageId ?? Date.now(),
    type,
    category: tabs.find((t) => t.key === type)?.label || '系统通知',
    title: row.title ?? row.msgTitle ?? row.messageTitle ?? '',
    content: row.content ?? row.msgContent ?? row.messageContent ?? '',
    time: row.createTime ?? row.time ?? row.publishTime ?? '',
    read: row.read ?? (row.readFlag ?? row.status) === 1,
    expand: false
  };
};

/** 加载消息列表 */
const loadMessages = async (reset = false) => {
  if (pageParams.loading || (!reset && !pageParams.hasMore)) return;

  if (reset) {
    pageParams.pageNum = 1;
    pageParams.total = 0;
    pageParams.hasMore = true;
    pageParams.autoFill = 0;
    messages.value = [];
    if (listRef.value) {
      listRef.value.scrollTop = 0;
    }
  }

  pageParams.loading = true;
  try {
    const res: any = await getMessageList({
      pageNum: pageParams.pageNum,
      pageSize: pageParams.pageSize,
      msgType: tabCodeMap[activeTab.value]
    });
    // 兼容 RuoYi { rows, total } / MyBatis-Plus { records, total } / data 内嵌 list|content 等返回结构
    const payload = res?.data ?? res;
    const rows = payload?.rows ?? payload?.records ?? payload?.list ?? payload?.content ?? (Array.isArray(payload) ? payload : []);
    const total = Number(payload?.total ?? res?.total ?? 0) || 0;

    messages.value.push(...rows.map(mapMessage));
    pageParams.total = total;
    // 双保险：拿得到 total 按 total 判断；后端不返回 total 时按「是否返回满一页」判断
    pageParams.hasMore = total > 0 ? messages.value.length < total : rows.length >= pageParams.pageSize;
    pageParams.pageNum++;

    // 首屏内容高度不足一屏（无法触发滚动）且还有下一页时，自动继续补拉，避免用户以为加载不出
    await nextTick();
    if (pageParams.hasMore && pageParams.autoFill < 5 && listRef.value && listRef.value.scrollHeight <= listRef.value.clientHeight) {
      pageParams.autoFill++;
      await loadMessages(false);
    }
  } catch (error) {
    console.error('[消息列表获取失败]', error);
  } finally {
    pageParams.loading = false;
  }
};

/** 滚动到底部加载下一页 */
const handleScroll = () => {
  const el = listRef.value;
  if (!el || pageParams.loading || !pageParams.hasMore) return;
  if (el.scrollTop + el.clientHeight >= el.scrollHeight - 10) {
    loadMessages(false);
  }
};

const handleSwitchTab = (key: MessageType) => {
  activeTab.value = key;
  loadMessages(true);
};

/**
 * 打开详情：跳转消息中心列表页，携带 msgId，
 * 列表页加载后默认查询该条消息详情并展开弹窗
 */
const handleOpenDetail = (item: StationMessage) => {
  markRead(item);
  visible.value = false;
  router.push({ path: '/message/center', query: { msgId: String(item.id) } });
};

/** 点开即已读 */
const markRead = (item: StationMessage) => {
  if (!item.read) item.read = true;
};

/** 全部已读（按当前 Tab 类型） */
const handleReadAll = async () => {
  try {
    const msgType = tabCodeMap[activeTab.value];
    await readAllMessages(msgType);
    // 1. 直接清除当前 Tab 的未读数
    tabUnreadMap[activeTab.value] = 0;
    // 2. 重新拉取按类型未读数，刷新各 Tab 角标
    fetchUnreadCountByType();
    // 3. 重新拉取外层铃铛总未读数
    fetchUnreadCount();
    // 4. 刷新当前 Tab 列表，重新加载后均为已读灰点
    loadMessages(true);
  } catch (error) {
    console.error('[全部已读失败]', error);
  }
};

/** 查看全部通知：跳转通知列表页，可自行改成真实通知中心路由 */
const handleViewAll = () => {
  visible.value = false;
  router.push('/message/center');
};
</script>

<style lang="scss" scoped>
.station-message-bell {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  margin-right: 12px;
  border-radius: var(--app-radius-md);
  cursor: pointer;

  &:hover {
    background: var(--el-fill-color-light);
  }

  &__icon {
    width: 18px;
    height: 18px;
    font-size: 18px;
  }

  :deep(.el-badge__content) {
    transform: translate(30%, -30%);
  }
}

.station-message {
  display: flex;
  flex-direction: column;
  width: 100%;
  box-sizing: border-box;

  /* ===== Tab 栏 ===== */
  &__tabs {
    display: flex;
    align-items: center;
    border-bottom: 1px solid var(--el-border-color-lighter);
    flex-shrink: 0;
  }

  &__tab {
    position: relative;
    flex: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-width: 0;
    padding: 13px 8px;
    cursor: pointer;
    color: var(--el-text-color-regular);
    transition: color 0.2s ease;

    &:hover {
      color: var(--el-color-primary);
    }

    &.active {
      color: var(--el-color-primary);
      font-weight: 600;

      &::after {
        content: '';
        position: absolute;
        left: 50%;
        bottom: 0;
        transform: translateX(-50%);
        width: 24px;
        height: 2px;
        background: var(--el-color-primary);
        border-radius: 2px 2px 0 0;
      }
    }
  }

  &__tab-text {
    font-size: 14px;
    white-space: nowrap;
  }

  &__tab-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 16px;
    height: 16px;
    padding: 0 5px;
    box-sizing: border-box;
    font-size: 11px;
    line-height: 16px;
    color: #fff;
    background: var(--el-color-danger);
    border-radius: 8px;
    font-style: normal;
  }

  /* ===== 列表 ===== */
  &__list {
    max-height: 380px;
    overflow-y: auto;
    padding: 12px;
    background: #f7f8fa;
  }

  &__list-end {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    padding: 6px 0;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  &__card {
    padding: 12px 14px;
    margin-bottom: 10px;
    background: #fff;
    border-radius: 8px;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);

    &:last-child {
      margin-bottom: 0;
    }
  }

  &__card-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;
  }

  &__card-title {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    font-weight: 500;
    color: var(--el-text-color-primary);
  }

  &__card-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: var(--el-color-primary);

    .svg-icon {
      width: 18px;
      height: 18px;
    }
  }

  &__card-time {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  &__card-subtitle {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 6px;
  }

  &__dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--el-color-danger);
    flex-shrink: 0;

    &.read {
      background: #999999;
    }
  }

  &__card-subtitle-text {
    font-size: 13px;
    font-weight: 600;
    color: var(--el-text-color-primary);
  }

  &__card-content {
    font-size: 13px;
    line-height: 1.6;
    color: var(--el-text-color-secondary);
    margin-bottom: 10px;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    /* 引号包裹的订单号默认整段换行，会把前一个汉字一起带下去 */
    word-break: break-all;
    line-break: anywhere;

    &.expand {
      display: block;
      -webkit-line-clamp: unset;
    }
  }

  &__card-foot {
    display: flex;
    align-items: center;
    cursor: pointer;
  }

  &__card-link {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    font-size: 12px;
    color: var(--el-text-color-secondary);
    transition: color 0.2s ease;

    &:hover {
      color: var(--el-color-primary);
    }
  }

  &__card-link-arrow {
    font-size: 14px;
  }

  /* ===== 底部 ===== */
  &__footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px;
    border-top: 1px solid var(--el-border-color-lighter);
    flex-shrink: 0;
  }

  &__footer-btn {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 13px;
    color: var(--el-text-color-regular);
    cursor: pointer;
    transition: color 0.2s ease;

    &:hover {
      color: var(--el-color-primary);
    }
  }

  &__footer-arrow {
    font-size: 13px;
  }

  :deep(.el-empty__description p) {
    font-size: 13px;
  }
}
</style>

<!-- popover 定位到 body，scoped 样式不生效，补一层非 scoped 样式 -->
<style lang="scss">
.station-message-popper.el-popover.el-popper {
  padding: 0;
  overflow: hidden;
  border-radius: 10px;
}
</style>
