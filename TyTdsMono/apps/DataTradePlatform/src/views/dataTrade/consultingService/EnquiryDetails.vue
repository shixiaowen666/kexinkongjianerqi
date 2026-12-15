<!--
  标题：         EnquiryDetails.vue
  功能：         回复弹框
  当前版本：     1.1
  创建信息：     Created by  黄斌斌 on 2026-06-11
  修改记录：     
         - 2026-07-21：姚磊 接口联调
         - 2026-09-23：CodeBuddy 回复成功后透出 replied 事件通知父组件刷新列表，并重新拉取详情同步咨询状态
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
              <span class="info-value">{{ formatDetailCell(enquiryData.no) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">咨询类型</span>
              <span class="info-value">{{ formatDetailCell(enquiryData.type) }}</span>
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
            <span class="info-value">{{ formatDetailCell(enquiryData.createUser) }}</span>
          </div>
          <div class="info-pair">
            <span class="info-label">创建时间：</span>
            <span class="info-value">{{ formatDetailCell(enquiryData.createTime) }}</span>
          </div>
        </div>
      </div>
      <div class="desc-block">
        <div class="desc-title">问题描述</div>
        <div class="desc-content">{{ formatDetailCell(enquiryData.content) }}</div>
      </div>
    </div>

    <div class="chat-section">
      <div class="chat-title">沟通记录</div>
      <div class="chat-panel">
        <div v-if="enquiryData.replyList.length === 0" class="chat-empty">暂无沟通记录~</div>
        <div v-else class="chat-list">
          <div v-for="(msg, index) in enquiryData.replyList" :key="msg.id ?? index" class="chat-message" :class="{ 'is-me': isSelfMessage(msg) }">
            <div class="message-meta">
              <div class="message-avatar">
                <img v-if="showMessageAvatar(msg, index)" :src="resolveAvatarUrl(msg.avatar)" alt="" @error="handleAvatarError(msg, index)" />
                <span v-else>{{ avatarFallback(msg.userName) }}</span>
              </div>
              <span class="message-sender">{{ displayText(msg.userName) }}</span>
              <span class="message-time">{{ formatReplyTime(msg.replyTime) }}</span>
            </div>
            <div class="message-content">{{ displayText(msg.content) }}</div>
          </div>
          <div ref="chatBottomRef" class="chat-bottom-anchor"></div>
        </div>
      </div>
    </div>

    <!-- 底部输入区 -->
    <template v-if="showInput" #footer>
      <div class="reply-input-wrapper">
        <el-input v-model="replyContent" placeholder="请详细描述您的问题..." class="reply-input" @keydown.enter.prevent="handleSend" />
        <el-button type="primary" class="send-btn" @click="handleSend">发送</el-button>
      </div>
    </template>

    <!-- 已处理状态：仅关闭按钮 -->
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
import { DetailResponse, ReplyItem, TableRow } from '@/api/dataTrade/consultingService/types';
import { getConsultingServiceDetail, replyConsultingService } from '@/api/dataTrade/consultingService';
import { useUserStore } from '@/store/modules/user';
import { isHttp } from '@/utils/validate';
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

const STATUS_IMAGE_MAP: Record<string, string> = {
  待处理: imageAwaiting,
  处理中: imageProcessing,
  已处理: imageProcessed
};

const userStore = useUserStore();
const dialogVisible = ref(false);
const detailLoading = ref(false);
const replyContent = ref('');
const chatBottomRef = ref<HTMLElement>();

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

/** 回复成功事件：通知父组件刷新咨询列表 */
const emit = defineEmits<{
  replied: [];
}>();

const enquiryData = ref<DetailResponse>({
  id: 0,
  no: '',
  orderNo: '',
  type: '',
  status: '',
  productNo: '',
  productName: '',
  content: '',
  createUser: '',
  createTime: '',
  replyList: []
});

/** 空值统一展示「无」 */
const displayText = (value?: string | number | null) => (value === undefined || value === null || value === '' ? '无' : String(value));

/** 头像加载失败的消息，回退为首字 */
const brokenAvatarKeys = ref<Record<string, boolean>>({});

const messageKey = (msg: ReplyItem, index: number) => String(msg.id ?? index);

const showMessageAvatar = (msg: ReplyItem, index: number) => !!msg.avatar && !brokenAvatarKeys.value[messageKey(msg, index)];

const handleAvatarError = (msg: ReplyItem, index: number) => {
  brokenAvatarKeys.value = { ...brokenAvatarKeys.value, [messageKey(msg, index)]: true };
};

const avatarFallback = (name?: string) => (name || '').trim().slice(0, 1) || '无';

/** 相对路径补上接口前缀，完整地址直接用 */
const resolveAvatarUrl = (avatar?: string) => {
  const url = (avatar || '').trim();
  if (!url || isHttp(url) || url.startsWith('data:') || url.startsWith('blob:')) return url;
  const base = import.meta.env.VITE_APP_BASE_API || '';
  return `${base}${url.startsWith('/') ? url : `/${url}`}`;
};

/** 提出方在左；当前账号，以及非提出方的回复在右 */
const isSelfMessage = (msg: ReplyItem) => {
  if (msg.userId != null && String(msg.userId) !== '' && String(userStore.userId) !== '' && String(msg.userId) === String(userStore.userId)) {
    return true;
  }
  const selfNames = [userStore.nickname, userStore.name].filter((item) => !!item);
  if (msg.userName && selfNames.includes(msg.userName)) return true;
  const creator = enquiryData.value.createUser;
  return !!creator && !!msg.userName && msg.userName !== creator;
};

/** 沟通时间展示为 2026.07.25 18:49 */
const formatReplyTime = (value?: string | null) => {
  if (value === undefined || value === null || value.trim() === '') return '无';
  const matched = value.trim().match(/^(\d{4})[-/.](\d{2})[-/.](\d{2})[ T](\d{2}):(\d{2})/);
  if (!matched) return value;
  return `${matched[1]}.${matched[2]}.${matched[3]} ${matched[4]}:${matched[5]}`;
};

/** 对话列表滚动到底部 */
const scrollToBottom = async () => {
  await nextTick();
  chatBottomRef.value?.scrollIntoView({ behavior: 'smooth', block: 'end' });
};

/** 拉取咨询详情并写入弹框数据（不改变弹框显隐），供打开弹框与回复后同步复用 */
const loadDetail = async (id: number) => {
  detailLoading.value = true;
  try {
    const res = await getConsultingServiceDetail(id);
    enquiryData.value = res.data;
    if (!enquiryData.value.replyList) {
      enquiryData.value.replyList = [];
    }
  } finally {
    detailLoading.value = false;
  }
};

// 打开弹框
const open = async (row: TableRow) => {
  await loadDetail(row.id);
  dialogVisible.value = true;
};

// 关闭弹框
const handleClose = () => {
  dialogVisible.value = false;
};

// 发送回复
const handleSend = async () => {
  const content = replyContent.value.trim();
  if (!content) return;
  try {
    await replyConsultingService({
      consultId: enquiryData.value.id,
      content
    });
    ElMessage.success('回复成功');
    replyContent.value = '';
    // 重新拉取详情：对话记录与咨询状态以服务端为准
    await loadDetail(enquiryData.value.id);
    scrollToBottom();
    // 通知父组件刷新咨询列表（回复后列表状态会变化）
    emit('replied');
  } catch (err) {
    console.error('咨询回复失败：', err);
  }
};

// 获取状态插图
const statusImage = computed(() => STATUS_IMAGE_MAP[enquiryData.value.status] || imageAwaiting);

// 获取弹框标题
const getDialogTitle = () => {
  return enquiryData.value.status ? `咨询详情（${enquiryData.value.status}）` : '咨询详情';
};

// 是否显示回复输入（已处理仅展示关闭按钮）
const showInput = computed(() => enquiryData.value.status !== '已处理');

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

/* 基本信息卡片 */
.info-card {
  background-color: #f8f8f8;
  border-radius: 6px;
  padding: 20px;
  margin-bottom: 20px;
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
  color: #1f1f1f;
}

.info-card .section-title {
  gap: 8px;
  color: #404040;
}

.section-title-text {
  flex-shrink: 0;
  text-align: left;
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

.desc-content {
  padding: 16px 20px;
  border-radius: 6px;
  background-color: #f8f8f8;
  font-size: 14px;
  line-height: 22px;
  color: #262626;
  word-break: break-all;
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

  .message-sender {
    font-size: 14px;
    font-weight: 500;
    color: #262626;
  }

  .message-time {
    font-size: 14px;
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

/* 回复输入框 */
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

/* 关闭按钮 */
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
