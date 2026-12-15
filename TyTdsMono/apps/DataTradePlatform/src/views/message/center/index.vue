<!--
  标题：         index.vue
  功能：         站内信后台管理入口
  当前版本：     1.1
  创建信息：     Created by 姚磊 2026-09-05
  修改记录：
  修改人：       姚磊
    - 2026-10-19：查询、重置与筛选条件保持同一行水平对齐
  修改人：       沈鑫
    - 2026-11-09：分页器统一固定底部：根容器套用 fixed-pagination-page、列表卡片套用 fixed-pagination-card 公共规范，表格启用 height=100% 内部滚动
-->
<template>
  <!-- fixed-pagination-page：全局公共规范，页面纵向 flex，分页器固定底部 -->
  <div class="p-2 message-center-page fixed-pagination-page">
    <!-- 顶部标题：点击返回进入本页的来源菜单 -->
    <div class="back-header" @click="handleBack">
      <img src="@/assets/images/back.png" alt="返回" />
      <span class="back-header-title">消息中心</span>
    </div>
    <!-- 筛选/操作区 -->
    <div class="search-card">
      <!-- 分类 Tab -->
      <el-tabs v-model="activeTab" class="message-tabs" @tab-change="handleTabChange">
        <el-tab-pane v-for="tab in tabs" :key="tab.key" :label="tab.label" :name="tab.key" />
      </el-tabs>

      <!-- 搜索区 -->
      <el-form ref="queryFormRef" :model="queryParams" :inline="true" class="search-bar">
        <el-form-item label="消息标题" prop="title">
          <el-input v-model="queryParams.title" placeholder="请输入消息标题" clearable @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item label="消息分类" prop="msgType">
          <el-select v-model="queryParams.msgType" placeholder="全部消息" clearable @change="handleCategoryChange">
            <el-option label="全部消息" value="" />
            <el-option label="系统消息" :value="1" />
            <el-option label="审核消息" :value="2" />
            <el-option label="待办消息" :value="3" />
            <el-option label="咨询消息" :value="4" />
          </el-select>
        </el-form-item>
        <el-form-item class="search-actions">
          <el-button type="primary" icon="Search" @click="handleQuery">查询</el-button>
          <el-button type="primary" plain icon="Refresh" @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <!-- 列表区：表格工具栏 + 表格 + 分页 -->
    <!-- fixed-pagination-card：全局公共规范，分页器固定卡片底部，表格内部滚动 -->
    <div class="table-card fixed-pagination-card">
      <!-- 批量操作 -->
      <div class="toolbar">
        <el-button type="primary" plain icon="Delete" :disabled="!selectedIds.length" @click="handleDelete"> 删除 </el-button>
        <el-button type="primary" plain icon="Delete" @click="handleDeleteAll"> 全部删除 </el-button>
        <el-button type="primary" plain :disabled="!selectedIds.length" @click="handleMarkRead">
          <template #icon><svg-icon icon-class="yd" /></template>
          标记为已读
        </el-button>
        <el-button type="primary" plain @click="handleReadAll">
          <template #icon><svg-icon icon-class="yd" /></template>
          全部已读
        </el-button>
      </div>

      <!-- 列表 -->
      <!-- height=100%：启用表格内部滚动，配合 flex:1 占满卡片剩余空间 -->
      <el-table v-loading="loading" :data="messageList" row-key="id" height="100%" @selection-change="handleSelectionChange">
        <el-table-column type="selection" width="55" align="center" />
        <el-table-column label="消息标题" min-width="220">
          <template #default="{ row }">
            <div class="msg-title-cell" @click="handleOpenDetail(row)">
              <span class="msg-dot" :class="{ read: row.read }" />
              <div class="msg-title-body">
                <div class="msg-title">{{ row.title }}</div>
                <div class="msg-summary">{{ row.content }}</div>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="消息分类" prop="category" width="160" />
        <el-table-column label="消息时间" align="center" width="180">
          <template #default="{ row }">
            <span>{{ row.time }}</span>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <pagination v-show="total > 0" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" :total="total" @pagination="getList" />

      <!-- 消息详情弹窗 -->
      <el-dialog
        v-model="detailVisible"
        title="消息详情"
        width="560px"
        align-center
        :close-on-click-modal="false"
        append-to-body
        destroy-on-close
        class="message-detail-dialog"
        @closed="handleCloseDetail"
      >
        <div v-loading="detailLoading" class="message-detail-body">
          <div class="message-detail-title">{{ currentDetail.title || '-' }}</div>
          <div class="message-detail-time">发送时间：{{ currentDetail.createTime || '-' }}</div>
          <div class="message-detail-content" @click="handleDetailContentClick" v-html="formatDetailContent(currentDetail)" />
        </div>
        <template #footer>
          <div class="message-detail-footer">
            <el-button type="primary" @click="handleCloseDetail">我知道了</el-button>
          </div>
        </template>
      </el-dialog>
    </div>
  </div>
</template>

<script setup name="MessageCenter" lang="ts">
import { ElMessage, ElMessageBox } from 'element-plus';
import { ElMessageBoxOptions } from 'element-plus/es/components/message-box/src/message-box.type';
import { useRoute, useRouter } from 'vue-router';
import { getMessageList, getMessageDetail, readAllMessages, deleteMessages, notifyMessageUnreadChanged } from '@/api/message';
import type { MessageDetailResult } from '@/api/message/types';

const route = useRoute();
const router = useRouter();

/** 返回上一页 */
const handleBack = () => {
  router.back();
};

/** Tab 类型 */
type TabKey = 'all' | 'system' | 'audit' | 'todo' | 'consult';

interface MessageItem {
  id: number;
  type: TabKey;
  category: string;
  title: string;
  content: string;
  time: string;
  read: boolean;
}

/** 分类 Tab（按 UI 顺序：全部 / 系统 / 审核 / 待办 / 咨询，与顶部铃铛保持一致） */
const tabs = [
  { key: 'all' as TabKey, label: '全部' },
  { key: 'system' as TabKey, label: '系统消息' },
  { key: 'audit' as TabKey, label: '审核消息' },
  { key: 'todo' as TabKey, label: '待办消息' },
  { key: 'consult' as TabKey, label: '咨询消息' }
];

/** 后端 msgType → 前端 Tab */
const typeCodeMap: Record<number, TabKey> = {
  1: 'system',
  2: 'audit',
  3: 'todo',
  4: 'consult'
};

/** 前端 Tab → 后端 msgType（全部不对应具体 msgType） */
const tabCodeMap: Record<TabKey, number | undefined> = {
  all: undefined,
  todo: 3,
  audit: 2,
  consult: 4,
  system: 1
};

const activeTab = ref<TabKey>('all');
const queryFormRef = ref();
const loading = ref(false);
const total = ref(0);
const messageList = ref<MessageItem[]>([]);
const selectedRows = ref<MessageItem[]>([]);
const selectedIds = computed(() => selectedRows.value.map((r) => r.id));

/** 详情弹窗状态 */
const detailVisible = ref(false);
const currentDetail = ref<MessageDetailResult>({});
const detailLoading = ref(false);

const queryParams = reactive({
  pageNum: 1,
  pageSize: 10,
  title: '',
  msgType: '' as number | string
});

/** 后端行 → 组件结构 */
const mapMessage = (row: any): MessageItem => {
  const msgType = Number(row.msgType ?? row.messageType ?? row.type ?? queryParams.msgType);
  const type = typeCodeMap[msgType] || 'system';
  const category = tabs.find((t) => t.key === type)?.label || '系统消息';
  return {
    id: row.id ?? row.messageId ?? Date.now(),
    type,
    category,
    title: row.title ?? row.msgTitle ?? row.messageTitle ?? '',
    content: row.content ?? row.msgContent ?? row.messageContent ?? '',
    time: row.createTime ?? row.time ?? row.publishTime ?? '',
    read: row.read ?? (row.readFlag ?? row.status) === 1
  };
};

/** 加载列表 */
const getList = async () => {
  loading.value = true;
  try {
    const params: any = {
      pageNum: queryParams.pageNum,
      pageSize: queryParams.pageSize
    };
    // Tab 与下拉框同步取 msgType
    const msgType = activeTab.value === 'all' ? Number(queryParams.msgType) || undefined : tabCodeMap[activeTab.value];
    if (msgType !== undefined) {
      params.msgType = msgType;
    }
    if (queryParams.title) {
      params.title = queryParams.title;
    }

    const res: any = await getMessageList(params);
    const payload = res?.data ?? res;
    const rows = payload?.rows ?? payload?.records ?? payload?.list ?? payload?.content ?? (Array.isArray(payload) ? payload : []);
    const t = Number(payload?.total ?? res?.total ?? 0) || 0;

    console.log('[消息中心列表]', { pageNum: queryParams.pageNum, rowsCount: rows.length, total: t, res });

    messageList.value = rows.map(mapMessage);
    total.value = t;
  } catch (error) {
    console.error('[消息中心列表获取失败]', error);
  } finally {
    loading.value = false;
  }
};

/** Tab 切换 */
const handleTabChange = (name: TabKey) => {
  activeTab.value = name;
  queryParams.msgType = tabCodeMap[name] ?? '';
  queryParams.pageNum = 1;
  getList();
};

/** 分类下拉切换 */
const handleCategoryChange = () => {
  const code = Number(queryParams.msgType);
  const key = code ? typeCodeMap[code] : 'all';
  activeTab.value = key || 'all';
  queryParams.pageNum = 1;
  getList();
};

/** 查询 */
const handleQuery = () => {
  queryParams.pageNum = 1;
  if (queryParams.msgType) {
    const key = typeCodeMap[Number(queryParams.msgType)];
    activeTab.value = key || 'all';
  } else {
    activeTab.value = 'all';
  }
  getList();
};

/** 重置 */
const resetQuery = () => {
  queryFormRef.value?.resetFields();
  queryParams.pageNum = 1;
  queryParams.title = '';
  queryParams.msgType = '';
  activeTab.value = 'all';
  getList();
};

/** 多选变化 */
const handleSelectionChange = (selection: MessageItem[]) => {
  selectedRows.value = selection;
};

/** 删除（选中项） */
const handleDelete = async () => {
  if (!selectedIds.value.length) return;
  try {
    await ElMessageBox.confirm(`确定删除选中的 ${selectedIds.value.length} 条消息吗？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    } as ElMessageBoxOptions);
  } catch {
    // 用户取消
    return;
  }
  try {
    if (activeTab.value === 'all') {
      // "全部" Tab：只传 msgIds，不传 msgType
      await deleteMessages({ msgIds: selectedIds.value });
    } else {
      // 具体分类 Tab：传 msgType + msgIds
      await deleteMessages({ msgType: tabCodeMap[activeTab.value], msgIds: selectedIds.value });
    }
    ElMessage.success('删除成功');
    selectedRows.value = [];
    await getList();
    notifyMessageUnreadChanged();
  } catch (error) {
    console.error('[删除失败]', error);
    ElMessage.error('删除失败');
  }
};

/** 全部删除 */
const handleDeleteAll = async () => {
  const currentTabLabel = tabs.find((t) => t.key === activeTab.value)?.label || '';
  try {
    await ElMessageBox.confirm(
      activeTab.value === 'all' ? '确定删除全部消息吗？删除后不可恢复。' : `确定删除「${currentTabLabel}」分类下的全部消息吗？删除后不可恢复。`,
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      } as ElMessageBoxOptions
    );
  } catch {
    // 用户取消
    return;
  }
  try {
    if (activeTab.value === 'all') {
      // "全部" Tab：msgType 传空字符串，msgIds 传空数组
      await deleteMessages({ msgType: '', msgIds: [] });
    } else {
      // 具体分类 Tab：传 msgType，msgIds 传空数组
      await deleteMessages({ msgType: tabCodeMap[activeTab.value], msgIds: [] });
    }
    ElMessage.success('全部删除成功');
    selectedRows.value = [];
    await getList();
    notifyMessageUnreadChanged();
  } catch (error) {
    console.error('[全部删除失败]', error);
    ElMessage.error('全部删除失败');
  }
};

/** 标记已读（选中项） */
const handleMarkRead = async () => {
  let changed = 0;
  selectedRows.value.forEach((row) => {
    if (!row.read) {
      row.read = true;
      changed++;
    }
  });
  if (changed > 0) {
    notifyMessageUnreadChanged();
    ElMessage.success('标记为已读成功');
  }
};

/** 全部已读 */
const handleReadAll = async () => {
  try {
    if (activeTab.value === 'all' && !queryParams.msgType) {
      // "全部" 分类且无筛选：传空，由后端一次性处理全部消息
      await readAllMessages();
    } else {
      const msgType = activeTab.value === 'all' ? Number(queryParams.msgType) : tabCodeMap[activeTab.value];
      if (msgType !== undefined) {
        await readAllMessages(msgType);
      }
    }
    notifyMessageUnreadChanged();
    await getList();
    ElMessage.success('全部已读成功');
  } catch (error) {
    console.error('[全部已读失败]', error);
    ElMessage.error('全部已读失败');
  }
};

/** 打开详情：调详情接口并展示弹窗，同时标记已读 */
const handleOpenDetail = async (row: MessageItem) => {
  detailLoading.value = true;
  try {
    const res: any = await getMessageDetail(row.id);
    const data = (res?.data ?? res) as MessageDetailResult | undefined;
    currentDetail.value = data || {};
    detailVisible.value = true;
  } catch (error) {
    console.error('[消息详情获取失败]', error);
  } finally {
    detailLoading.value = false;
  }
  if (!row.read) {
    row.read = true;
    notifyMessageUnreadChanged();
  }
};

/** 关闭详情弹窗 */
const handleCloseDetail = () => {
  detailVisible.value = false;
  currentDetail.value = {};
};

/**
 * 详情正文中的链接点击：目前只打印，后续按 bizType + bizId 扩展跳转
 */
const handleDetailLinkClick = () => {
  const { bizType, bizId } = currentDetail.value;
  console.log('[消息详情链接点击]', { bizType, bizId, detail: currentDetail.value });
  // TODO: 根据 bizType 跳转到对应业务详情页
};

/**
 * 详情正文内容格式化：
 * 1. 将 {0} 替换为 bizId
 * 2. 将「链接」二字渲染为蓝色可点击样式
 */
const formatDetailContent = (detail: MessageDetailResult): string => {
  const content = detail.content || '';
  const bizId = detail.bizId;
  const replaced = content.replace(/\{0\}/g, bizId !== undefined && bizId !== null ? String(bizId) : '');
  return replaced.replace(/链接/g, '<a class="msg-detail-link">链接</a>');
};

/** 内容区点击事件委托：命中 .msg-detail-link 时触发链接跳转 */
const handleDetailContentClick = (event: MouseEvent) => {
  const target = event.target as HTMLElement;
  if (target && target.classList.contains('msg-detail-link')) {
    handleDetailLinkClick();
  }
};

/** 按消息 ID 打开详情弹窗（用于铃铛浮窗“查看详情”跳转进来后默认展示） */
const openDetailById = async (msgId: string | number) => {
  detailLoading.value = true;
  try {
    const res: any = await getMessageDetail(msgId);
    const data = (res?.data ?? res) as MessageDetailResult | undefined;
    currentDetail.value = data || {};
    detailVisible.value = true;
  } catch (error) {
    console.error('[消息详情获取失败]', error);
  } finally {
    detailLoading.value = false;
  }
};

onMounted(() => {
  getList();
});

// 铃铛浮窗“查看详情”跳转携带 msgId：默认查询该条消息并展开详情弹窗
// 注意：页面被 keep-alive 缓存后再次跳转（同 path 不同 query）onMounted 不会再触发，
// 必须用 watch 监听 query 变化；immediate 覆盖首次进入的场景
watch(
  () => route.query.msgId,
  (msgId) => {
    if (msgId) {
      openDetailById(msgId as string);
    }
  },
  { immediate: true }
);
</script>

<style lang="scss" scoped>
.message-center-page {
  /* 顶部返回栏不参与高度分配（fixed-pagination-page 公共规范） */
  .back-header {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    height: 56px;
    box-sizing: border-box;
    margin-bottom: 12px;
    padding: 0 20px;
    background: #fff;
    border-radius: 8px;
    cursor: pointer;

    img {
      width: 24px;
      height: 24px;
    }

    .back-header-title {
      font-size: 16px;
      font-weight: 600;
      color: #303133;
    }
  }

  /* 卡片 flex 拉伸、表格内部滚动与分页固定由全局 fixed-pagination-card 公共规范承担 */
  .search-card {
    padding: 4px 20px 14px;
    margin-bottom: 12px;
    background: #fff;
    border-radius: 8px;
  }

  .table-card {
    padding: 12px 20px 20px;
    background: #fff;
    border-radius: 8px;
  }

  .message-tabs {
    :deep(.el-tabs__header) {
      margin-bottom: 20px;
    }
  }

  .search-bar {
    display: flex;
    align-items: center;
    flex-wrap: nowrap;
    width: 100%;
    margin-bottom: 0;

    :deep(.el-form-item) {
      margin-bottom: 0;
      align-items: center;
      flex: 0 0 auto;
    }

    :deep(.search-actions.el-form-item) {
      width: auto;
      margin-right: 0;
      margin-left: auto;
    }

    :deep(.search-actions .el-form-item__content) {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      flex-wrap: nowrap;
      gap: 16px;
    }

    :deep(.search-actions .el-button) {
      margin-left: 0;
    }
  }

  .toolbar {
    flex-shrink: 0;
    margin-bottom: 12px;

    // 禁用态：无背景，字体与边框统一 #E2E2E2
    :deep(.el-button.is-disabled.is-plain) {
      color: #e2e2e2;
      border-color: #e2e2e2;
      background-color: transparent;

      &:hover,
      &:focus {
        color: #e2e2e2;
        border-color: #e2e2e2;
        background-color: transparent;
      }
    }
  }

  .msg-title-cell {
    display: inline-flex;
    align-items: flex-start;
    gap: 8px;
    cursor: pointer;

    .msg-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--el-color-danger);
      flex-shrink: 0;
      margin-top: 8px;

      &.read {
        background: #999;
      }
    }

    .msg-title-body {
      flex: 1;
      min-width: 0;

      .msg-title {
        font-size: 14px;
        font-weight: 600;
        color: var(--el-text-color-primary);
        margin-bottom: 4px;
        transition: color 0.2s;
      }

      .msg-summary {
        font-size: 12px;
        color: var(--el-text-color-secondary);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
    }

    // 移入名称高亮
    &:hover .msg-title {
      color: #3d93ff;
    }
  }
}

// 消息详情弹窗样式
// 注意：弹窗 append-to-body 后 DOM 被移到 body 下，不再位于 .message-center-page 内，
// 这些样式必须放顶层，不能嵌在 .message-center-page 里，否则选择器匹配不到
.message-detail-dialog {
  :deep(.el-dialog__header) {
    display: none;
  }

  :deep(.el-dialog__body) {
    padding: 24px 24px 8px;
  }

  :deep(.el-dialog__footer) {
    padding: 12px 24px 24px;
  }
}

.message-detail-body {
  .message-detail-title {
    font-size: 17px;
    font-weight: 700;
    color: #1f1f1f;
    margin-bottom: 10px;
    line-height: 1.5;
  }

  .message-detail-time {
    font-size: 13px;
    color: #8c8c8c;
    margin-bottom: 20px;
    line-height: 1.5;
  }

  .message-detail-content {
    font-size: 14px;
    font-weight: 400;
    color: #262626;
    line-height: 1.8;
    word-break: break-all;

    :deep(.msg-detail-link) {
      color: #1890ff;
      cursor: pointer;
      text-decoration: none;

      &:hover {
        text-decoration: underline;
      }
    }
  }
}

.message-detail-footer {
  text-align: center;
}
</style>
