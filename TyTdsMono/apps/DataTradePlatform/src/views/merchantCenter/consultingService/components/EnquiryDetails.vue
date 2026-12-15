<!--
  标题：         EnquiryDetails.vue
  功能：         咨询详情 / 回复弹框（商户中心私有组件）
  说明：         详情直接使用接口 VO 字段（no/type/content/createUser 等），不做字段重命名映射
  当前版本：     1.3
  创建信息：     Created by  黄斌斌 on 2026-06-11
  修改记录：
        - 2026-07-21：接口联调 yaolei
        - 2026-10-27：咨询弹窗UI改造  yaolei

 -->
<template>
  <el-dialog
    v-model="dialogVisible"
    :title="getDialogTitle()"
    width="680px"
    align-center
    :close-on-click-modal="false"
    class="enquiry-details-dialog"
  >
    <div v-loading="detailLoading">
      <div class="info-card">
        <div class="info-main">
          <div class="info-left">
            <div class="section-title">
              <span class="section-title-text">咨询概览</span>
              <dict-tag :options="mer_consulting_service_status" :value="String(detail?.status ?? '')" />
            </div>
            <div class="info-item">
              <span class="info-label">咨询编号</span>
              <span class="info-value">{{ formatDetailCell(detail?.no) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">咨询类型</span>
              <span class="info-value">{{ formatDetailCell(resolveConsultTypeLabel(detail?.type)) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">数据产品名称</span>
              <span class="info-value">{{ formatDetailCell(detail?.productName) }}</span>
            </div>
          </div>
          <div class="info-right">
            <div class="icon-wrapper">
              <img :src="statusImage" alt="" class="status-image" />
            </div>
          </div>
        </div>
        <div class="info-item info-meta">
          <div class="info-pair">
            <span class="info-label">创建人</span>
            <span class="info-value">{{ formatDetailCell(detail?.createUser) }}</span>
          </div>
          <div class="info-pair">
            <span class="info-label">创建时间：</span>
            <span class="info-value">{{ formatDetailCell(detail?.createTime) }}</span>
          </div>
        </div>
      </div>
      <div class="desc-block">
        <div class="desc-title">问题描述</div>
        <div class="desc-content">{{ formatDetailCell(detail?.content) }}</div>
      </div>

      <div class="chat-section">
        <div class="chat-title">沟通记录</div>
        <div class="chat-panel">
          <div v-if="!messages.length" class="chat-empty">暂无沟通记录~</div>
          <div v-else class="chat-list">
            <div v-for="(msg, index) in messages" :key="index" class="chat-message" :class="{ 'is-me': msg.isMe || msg.sender === '我' }">
              <div class="message-meta">
                <div class="message-avatar">
                  <img v-if="showMessageAvatar(msg, index)" :src="resolveAvatarUrl(msg.avatar)" alt="" @error="handleAvatarError(msg, index)" />
                  <span v-else>{{ avatarFallback(msg.userName || getSenderName(msg)) }}</span>
                </div>
                <span class="message-sender">{{ getSenderName(msg) }}</span>
                <span class="message-time">{{ formatReplyTime(msg.time) }}</span>
              </div>
              <div class="message-content">{{ msg.content }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <template v-if="showInput" #footer>
      <div class="reply-input-wrapper">
        <el-input
          v-model="replyContent"
          placeholder="请详细描述您的问题..."
          class="reply-input"
          :disabled="replyLoading"
          @keydown.enter.prevent="handleSend"
        />
        <el-button type="primary" class="send-btn" :loading="replyLoading" :disabled="replyLoading" @click="handleSend">发送</el-button>
      </div>
    </template>

    <template v-else #footer>
      <div class="dialog-footer-close">
        <el-button type="primary" @click="handleClose">关闭</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts" name="EnquiryDetails">
import { getCurrentInstance, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import imageAwaiting from '@/assets/images/awaiting.png';
import imageProcessing from '@/assets/images/processing.png';
import imageProcessed from '@/assets/images/processed.png';
import { isHttp } from '@/utils/validate';
import { getConsultDetail, replyConsult } from '@/api/dataManagement/consultingService';
import { CONSULT_STATUS, resolveConsultTypeLabel, type ConsultDetailVO, type ConsultReplyVO } from '@/api/dataManagement/consultingService/types';
import { useUserStore } from '@/store/modules/user';

/** 空值占位文本（详情字段为空时统一展示「无」） */
const EMPTY_PLACEHOLDER = '无';

/** 详情文本：null/undefined/空字符串统一展示「无」 */
const formatCell = (value?: string | number | null) => {
  if (value === undefined || value === null) return EMPTY_PLACEHOLDER;
  if (typeof value === 'string' && value.trim() === '') return EMPTY_PLACEHOLDER;
  return value;
};

/** 详情加载期间不展示「无」，避免接口请求时先看到空值占位 */
const formatDetailCell = (value?: string | number | null) => {
  if (detailLoading.value) return '';
  return formatCell(value);
};

/** 对话区展示模型（由 replyList 转换，仅 UI 结构） */
interface Message {
  sender: string;
  userName?: string;
  avatar?: string;
  content: string;
  time: string;
  isMe?: boolean;
}

const emit = defineEmits<{
  replied: [];
}>();

/** 打开模式：reply 可回复；detail 仅查看 */
type OpenMode = 'reply' | 'detail';

const STATUS_IMAGE_MAP: Record<string, string> = {
  待处理: imageAwaiting,
  处理中: imageProcessing,
  已处理: imageProcessed
};

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
/** 咨询状态字典，用于详情状态文案回显 */
const { mer_consulting_service_status } = toRefs<any>(proxy?.useDict('mer_consulting_service_status'));

const userStore = useUserStore();
const dialogVisible = ref(false);
const detailLoading = ref(false);
const replyLoading = ref(false);
const replyContent = ref('');
const openMode = ref<OpenMode>('detail');
/** 详情直接挂接口 VO */
const detail = ref<ConsultDetailVO | null>(null);
const messages = ref<Message[]>([]);

/** 状态展示文案：字典 mer_consulting_service_status */
const statusLabel = computed(() => {
  const raw = detail.value?.status;
  if (raw == null || raw === '') return '';
  return (proxy as any)?.selectDictLabel?.(mer_consulting_service_status.value, raw) || String(raw);
});

const isCurrentUserReply = (reply: ConsultReplyVO) => {
  if (reply.userId == null || reply.userId === '') {
    return false;
  }
  return String(reply.userId) === String(userStore.userId);
};

/** replyList → 对话气泡列表（UI 结构转换，非业务字段重命名） */
const buildMessages = (replyList: ConsultReplyVO[] = []): Message[] => {
  return replyList.map((item) => {
    const isMe = isCurrentUserReply(item);
    return {
      sender: isMe ? '我' : item.userName || detail.value?.createUser || '咨询人',
      userName: item.userName,
      avatar: item.avatar,
      content: item.content ?? '',
      time: item.replyTime ?? '',
      isMe
    };
  });
};

/** 拉取详情：res.data 直接赋给 detail */
const loadDetail = async (consultId: string | number) => {
  detailLoading.value = true;
  try {
    const res = await getConsultDetail(consultId);
    const vo = (res?.data ?? res) as ConsultDetailVO | null;
    if (!vo || (vo.id == null && !vo.no)) {
      ElMessage.error('未获取到咨询详情');
      return;
    }
    detail.value = vo;
    messages.value = buildMessages(vo.replyList);
  } catch (err) {
    console.error('咨询详情请求失败：', err);
  } finally {
    detailLoading.value = false;
  }
};

/**
 * 打开弹框并加载详情
 * @param mode reply 可回复；detail 仅查看
 */
const open = async (consultId: string | number, mode: OpenMode = 'detail') => {
  if (consultId == null || consultId === '') {
    ElMessage.warning('未找到咨询记录');
    return;
  }

  openMode.value = mode;
  dialogVisible.value = true;
  replyContent.value = '';
  brokenAvatarKeys.value = {};
  detail.value = { id: consultId };
  messages.value = [];

  await loadDetail(consultId);
};

const handleClose = () => {
  dialogVisible.value = false;
};

/** 提交回复：POST /data-trade/consult/reply */
const handleSend = async () => {
  const content = replyContent.value.trim();
  if (!content) {
    ElMessage.warning('请输入回复内容');
    return;
  }
  if (detail.value?.id == null || detail.value.id === '') {
    ElMessage.warning('未找到咨询记录');
    return;
  }

  replyLoading.value = true;
  try {
    await replyConsult({
      consultId: detail.value.id,
      content
    });
    ElMessage.success('回复成功');
    replyContent.value = '';
    await loadDetail(detail.value.id);
    emit('replied');
  } catch (err) {
    console.error('咨询回复失败：', err);
  } finally {
    replyLoading.value = false;
  }
};

const brokenAvatarKeys = ref<Record<string, boolean>>({});

const messageKey = (_msg: Message, index: number) => String(index);

const showMessageAvatar = (msg: Message, index: number) => !!msg.avatar && !brokenAvatarKeys.value[messageKey(msg, index)];

const handleAvatarError = (msg: Message, index: number) => {
  brokenAvatarKeys.value = { ...brokenAvatarKeys.value, [messageKey(msg, index)]: true };
};

const avatarFallback = (name?: string) => (name || '').trim().slice(0, 1) || '无';

const resolveAvatarUrl = (avatar?: string) => {
  const url = (avatar || '').trim();
  if (!url || isHttp(url) || url.startsWith('data:') || url.startsWith('blob:')) return url;
  const base = import.meta.env.VITE_APP_BASE_API || '';
  return `${base}${url.startsWith('/') ? url : `/${url}`}`;
};

const formatReplyTime = (value?: string | null) => {
  if (value === undefined || value === null || value.trim() === '') return '';
  const matched = value.trim().match(/^(\d{4})[-/.](\d{2})[-/.](\d{2})[ T](\d{2}):(\d{2})/);
  if (!matched) return value;
  return `${matched[1]}.${matched[2]}.${matched[3]} ${matched[4]}:${matched[5]}`;
};

const statusImage = computed(() => STATUS_IMAGE_MAP[statusLabel.value] || imageAwaiting);

const getDialogTitle = () => {
  return statusLabel.value && statusLabel.value !== '-' ? `咨询详情（${statusLabel.value}）` : '咨询详情';
};

const getSenderName = (msg: Message) => {
  if (msg.isMe || msg.sender === '我') return '我';
  return msg.sender || '咨询人';
};

/** 仅回复模式且非已处理时展示输入框（按字典 value/label 判断） */
const showInput = computed(() => {
  if (openMode.value !== 'reply') return false;
  const raw = String(detail.value?.status ?? '');
  if (raw === String(CONSULT_STATUS.PROCESSED)) return false;
  const processed = (mer_consulting_service_status.value || []).find(
    (item: DictDataOption) => String(item.value) === String(CONSULT_STATUS.PROCESSED)
  );
  if (processed && (raw === String(processed.label) || statusLabel.value === processed.label)) {
    return false;
  }
  return true;
});

defineExpose({ open });
</script>

<style lang="scss" scoped>
.enquiry-details-dialog {
  :deep(.el-dialog__header) {
    padding: 16px 20px;
    margin-right: 0;
    border-bottom: 1px solid #e4e7ed;

    .el-dialog__title {
      font-size: 16px;
      font-weight: 600;
      color: #303133;
    }
  }

  :deep(.el-dialog__body) {
    padding: 20px;
    max-height: 520px;
    overflow-y: auto;
  }

  :deep(.el-dialog__footer) {
    padding: 12px 20px;
    border-top: 1px solid #e4e7ed;
  }
}

.info-card {
  background-color: #f8f8f8;
  border-radius: 6px;
  padding: 20px;
  margin-bottom: 20px;
}

.info-main {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  font-size: 16px;
  font-weight: 700;
  color: #404040;
}

.section-title-text {
  flex-shrink: 0;
  text-align: left;
}

.desc-block {
  margin-bottom: 20px;
}

.desc-title {
  margin-bottom: 12px;
  font-size: 16px;
  font-weight: 800;
  line-height: 1.4;
  color: #000000;
}

.desc-content {
  padding: 16px 20px;
  border-radius: 6px;
  background-color: #f8f8f8;
  font-size: 14px;
  line-height: 22px;
  color: #262626;
  word-break: break-all;
}

.info-item.info-meta {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 24px;
  margin-top: 8px;
  padding-top: 12px;
  border-top: 1px solid #e7e7e7;
}

.info-pair {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  min-width: 0;
}

.info-meta .info-label {
  width: auto;
  text-align: left;
}

.info-meta .info-value {
  flex: none;
  margin-right: 0;
  text-align: left;
}

.info-left {
  flex: 1;
}

.info-right {
  flex-shrink: 0;
  margin-left: 20px;
}

.icon-wrapper {
  width: 70px;
  height: 70px;
  display: flex;
  align-items: center;
  justify-content: center;

  .status-image {
    width: 70px;
    height: 70px;
    object-fit: contain;
  }
}

.info-item {
  display: flex;
  align-items: flex-start;
  gap: 20px;
  line-height: 24px;
  padding: 8px 0;
}

.info-label {
  text-align: left;
  width: auto;
  flex-shrink: 0;
  font-size: 14px;
  font-weight: 500;
  color: #404040;
}

.info-value {
  flex: 1;
  font-size: 14px;
  color: #262626;
  text-align: left;
  word-break: break-all;
}

.chat-section {
  .chat-title {
    margin-bottom: 12px;
    font-size: 16px;
    font-weight: 800;
    line-height: 1.4;
    color: #000000;
  }
}

.chat-panel {
  padding: 16px;
  border-radius: 8px;
  background-color: #fafafa;
}

.chat-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 120px;
  font-size: 14px;
  color: #909399;
}

.chat-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.chat-message {
  .message-meta {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 8px;
  }

  .message-avatar {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    overflow: hidden;
    border-radius: 50%;
    background-color: #177fff;
    color: #ffffff;
    font-size: 14px;
    font-weight: 600;
    line-height: 36px;

    img {
      display: block;
      width: 36px;
      height: 36px;
      object-fit: cover;
    }
  }

  .message-sender,
  .message-time {
    font-size: 14px;
    font-weight: 500;
    color: #262626;
  }

  .message-content {
    display: inline-block;
    max-width: calc(100% - 48px);
    margin-left: 44px;
    padding: 12px 16px;
    border-radius: 4px;
    background-color: #ffffff;
    font-size: 14px;
    line-height: 22px;
    color: #333333;
    word-break: break-all;
  }

  &.is-me {
    .message-meta {
      flex-direction: row-reverse;
    }

    .message-content {
      display: table;
      margin-right: 44px;
      margin-left: auto;
    }
  }
}

.reply-input-wrapper {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;

  .reply-input {
    flex: 1;
  }

  .send-btn {
    flex-shrink: 0;
    height: 40px;
    min-width: 72px;
    border-radius: 4px;
  }
}

.dialog-footer-close {
  display: flex;
  justify-content: flex-end;

  .el-button {
    min-width: 72px;
    height: 34px;
    border-radius: 2px;
  }
}
</style>
