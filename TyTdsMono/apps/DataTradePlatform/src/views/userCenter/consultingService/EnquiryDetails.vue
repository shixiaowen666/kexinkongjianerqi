<!--
  标题：         EnquiryDetails.vue
  功能：         咨询详情 / 回复弹框（买方中心）
  当前版本：     1.4
  创建信息：     Created by  黄斌斌 on 2026-06-11
  修改记录：
     - 2026-07-20：对接咨询管理详情接口 yaolei
     - 2026-10-27：咨询弹窗UI改造  yaolei
     - 2026-11-24：状态标签改用字典 mer_consulting_service_status 渲染（dict-tag，resolveStatusValue 兼容码值/中文），移除本地判色函数与色阶样式  沈鑫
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
              <dict-tag v-if="enquiryData.status" :options="mer_consulting_service_status" :value="resolveStatusValue(enquiryData.status)" />
            </div>
            <div class="info-item">
              <span class="info-label">咨询编号</span>
              <span class="info-value">{{ formatDetailCell(enquiryData.consultCode) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">咨询类型</span>
              <span class="info-value">{{ formatDetailCell(enquiryData.consultType) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">数据产品名称</span>
              <span class="info-value">{{ formatDetailCell(enquiryData.productName) }}</span>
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
            <span class="info-value">{{ formatDetailCell(enquiryData.creator) }}</span>
          </div>
          <div class="info-pair">
            <span class="info-label">创建时间：</span>
            <span class="info-value">{{ formatDetailCell(enquiryData.createTime) }}</span>
          </div>
        </div>
      </div>
      <div class="desc-block">
        <div class="desc-title">问题描述</div>
        <div class="desc-content">{{ formatDetailCell(enquiryData.questionDesc) }}</div>
      </div>

      <div class="chat-section">
        <div class="chat-title">沟通记录</div>
        <div class="chat-panel">
          <div v-if="!enquiryData.messages.length" class="chat-empty">暂无沟通记录~</div>
          <div v-else class="chat-list">
            <div v-for="(msg, index) in enquiryData.messages" :key="index" class="chat-message" :class="{ 'is-me': msg.isMe || msg.sender === '我' }">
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
            <div ref="chatBottomRef" class="chat-bottom-anchor"></div>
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
import imageAwaiting from '@/assets/images/awaiting.png';
import imageProcessing from '@/assets/images/processing.png';
import imageProcessed from '@/assets/images/processed.png';
import { isHttp } from '@/utils/validate';
import { getConsultDetail, replyConsult } from '@/api/userCenter/consultingService';
import type { ConsultDetailVO, ConsultReplyVO } from '@/api/userCenter/consultingService/types';
import { useUserStore } from '@/store/modules/user';
import type { ComponentInternalInstance } from 'vue';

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

interface Message {
  sender: string;
  userName?: string;
  avatar?: string;
  content: string;
  time: string;
  isMe?: boolean;
}

interface EnquiryData {
  id: number | string;
  consultCode: string;
  consultType: string;
  questionDesc: string;
  productName: string;
  status: string;
  creator: string;
  createTime: string;
  messages: Message[];
}

/** reply 可回复；detail 仅查看（底部关闭） */
type OpenMode = 'reply' | 'detail';

const emit = defineEmits<{
  replied: [];
}>();

const STATUS_IMAGE_MAP: Record<string, string> = {
  待处理: imageAwaiting,
  处理中: imageProcessing,
  已处理: imageProcessed
};

const userStore = useUserStore();
const dialogVisible = ref(false);
const detailLoading = ref(false);
const replyLoading = ref(false);
const replyContent = ref('');
const openMode = ref<OpenMode>('detail');
const chatBottomRef = ref<HTMLElement>();

const enquiryData = ref<EnquiryData>({
  id: 0,
  consultCode: '',
  consultType: '',
  questionDesc: '',
  productName: '',
  status: '',
  creator: '',
  createTime: '',
  messages: []
});

const isCurrentUserReply = (reply: ConsultReplyVO) => {
  if (reply.userId == null || reply.userId === '') return false;
  return String(reply.userId) === String(userStore.userId);
};

const mapReplyListToMessages = (replyList?: ConsultReplyVO[] | null): Message[] => {
  return (replyList ?? []).map((item) => {
    const isMe = isCurrentUserReply(item);
    return {
      sender: isMe ? '我' : item.userName || '客服',
      userName: item.userName,
      avatar: item.avatar,
      content: item.content ?? '',
      time: item.replyTime ?? '',
      isMe
    };
  });
};

const scrollToBottom = async () => {
  await nextTick();
  chatBottomRef.value?.scrollIntoView({ behavior: 'smooth', block: 'end' });
};

const applyDetail = (detail: ConsultDetailVO) => {
  enquiryData.value = {
    id: detail.id ?? 0,
    consultCode: detail.no ?? '',
    consultType: detail.type != null && detail.type !== '' ? String(detail.type) : '',
    questionDesc: detail.content ?? '',
    productName: detail.productName ?? '',
    status: detail.status != null && detail.status !== '' ? String(detail.status) : '',
    creator: detail.createUser ?? '',
    createTime: detail.createTime ?? '',
    messages: mapReplyListToMessages(detail.replyList)
  };
};

const loadDetail = async (consultId: string | number) => {
  detailLoading.value = true;
  try {
    const res = await getConsultDetail(consultId);
    const raw = res as any;
    // 兼容 data 包裹 / 字段直接挂在响应根上
    const detail = (raw?.data != null && typeof raw.data === 'object' && !Array.isArray(raw.data) ? raw.data : raw) as ConsultDetailVO | undefined;
    if (!detail || (detail.id == null && !detail.no)) {
      ElMessage.error('未获取到咨询详情');
      return;
    }
    applyDetail(detail);
    await scrollToBottom();
  } catch (err) {
    console.error('咨询详情请求失败：', err);
  } finally {
    detailLoading.value = false;
  }
};

/** 打开弹框并加载详情；detail 仅查看，reply 可回复 */
const open = async (consultId: string | number, mode: OpenMode = 'detail') => {
  if (consultId == null || consultId === '') {
    ElMessage.warning('未找到咨询记录');
    return;
  }

  openMode.value = mode;
  dialogVisible.value = true;
  replyContent.value = '';
  brokenAvatarKeys.value = {};
  enquiryData.value = {
    id: consultId,
    consultCode: '',
    consultType: '',
    questionDesc: '',
    productName: '',
    status: '',
    creator: '',
    createTime: '',
    messages: []
  };

  await loadDetail(consultId);
};

const handleClose = () => {
  dialogVisible.value = false;
};

const handleSend = async () => {
  const content = replyContent.value.trim();
  if (!content) {
    ElMessage.warning('请输入回复内容');
    return;
  }
  if (enquiryData.value.id == null || enquiryData.value.id === '') {
    ElMessage.warning('未找到咨询记录');
    return;
  }

  replyLoading.value = true;
  try {
    await replyConsult({
      consultId: enquiryData.value.id,
      content
    });
    ElMessage.success('回复成功');
    replyContent.value = '';
    await loadDetail(enquiryData.value.id);
    emit('replied');
  } catch (err) {
    console.error('咨询回复失败：', err);
  } finally {
    replyLoading.value = false;
  }
};

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
/** 咨询状态字典 mer_consulting_service_status（与列表页同源） */
const { mer_consulting_service_status } = toRefs<any>(proxy?.useDict('mer_consulting_service_status'));

/**
 * 将状态归一成字典 value
 * 接口可能回 value（0/1/2）或 label（待处理/处理中/已处理），统一按字典解析
 */
const resolveStatusValue = (status?: string | number) => {
  if (status == null || status === '') return '';
  const raw = String(status);
  const options = mer_consulting_service_status.value || [];
  const byValue = options.find((item: any) => String(item.value) === raw);
  if (byValue) return String(byValue.value);
  const byLabel = options.find((item: any) => String(item.label) === raw);
  return byLabel ? String(byLabel.value) : raw;
};

const brokenAvatarKeys = ref<Record<string, boolean>>({});

const messageKey = (msg: Message, index: number) => String(index);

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

const statusImage = computed(() => STATUS_IMAGE_MAP[enquiryData.value.status] || imageAwaiting);

const getDialogTitle = () => {
  return enquiryData.value.status ? `咨询详情（${enquiryData.value.status}）` : '咨询详情';
};

const getSenderName = (msg: Message) => {
  if (msg.isMe || msg.sender === '我') return '我';
  return msg.sender || '客服';
};

/** 仅回复模式且非已处理时展示输入框；详情模式底部始终关闭 */
const showInput = computed(() => openMode.value === 'reply' && enquiryData.value.status !== '已处理');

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
