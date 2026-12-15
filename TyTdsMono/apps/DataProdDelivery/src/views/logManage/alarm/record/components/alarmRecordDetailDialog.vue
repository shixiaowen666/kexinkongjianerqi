<!--
  标题：      alarmRecordDetailDialog.vue
  功能：      告警记录详情弹窗
  说明：      只读展示告警记录基础信息与通知明细（对齐 RemoteAlertRecordDetailVo）
  当前版本：  1.3
  创建信息：  Created by 杨一良 on 2026-08-03
  修改记录：
  修改人：        杨一良
    -  2026-08-11：按原型补充通知方式/状态/明细与灰底详情面板
    -  2026-08-14：联调字段展示
    -  2026-08-14：对齐 ruleDetail / triggerValue / notifyList
    -  2026-09-23：触发条件支持规则快照与阈值回退
    -  2026-09-23：通知明细渠道状态 0 失败 / 1 成功
-->
<template>
  <el-dialog
    v-model="dialogVisible"
    :title="title"
    width="560px"
    class="log-detail-dialog--sm"
    append-to-body
    destroy-on-close
    align-center
    @close="handleClose"
  >
    <div class="detail-panel" :class="{ 'is-loading': loading }">
      <div class="detail-item">
        <span class="detail-label">告警编号</span>
        <span class="detail-value">{{ displayId }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">告警名称</span>
        <span class="detail-value">{{ detail?.ruleName || '无' }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">触发条件</span>
        <span class="detail-value">{{ triggerConditionText }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">告警级别</span>
        <span class="detail-value">
          <dict-tag v-if="detail?.alertLevel" :options="alert_level" :value="detail.alertLevel" />
          <span v-else>无</span>
        </span>
      </div>
      <div class="detail-item">
        <span class="detail-label">当前值</span>
        <span class="detail-value">{{ triggerValueText }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">采集源</span>
        <span class="detail-value">{{ serviceCodeText }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">触发时间</span>
        <span class="detail-value">{{ triggerTimeText }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">通知方式</span>
        <span class="detail-value">{{ notifyMethodText }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">通知状态</span>
        <span class="detail-value">
          <dict-tag v-if="notifyStatusValue" :options="log_notify_status" :value="notifyStatusValue" />
          <span v-else>无</span>
        </span>
      </div>
      <div class="detail-item detail-item--block">
        <span class="detail-label">通知明细</span>
        <div class="detail-value notify-detail">
          <template v-if="notifyRecipients.length">
            <div
              v-for="(recipient, index) in notifyRecipients"
              :key="`${recipient.recipientName}-${index}`"
              class="notify-recipient"
            >
              <div class="notify-recipient__name">[接收人:{{ recipient.recipientName }}]</div>
              <div
                v-for="(channel, cIndex) in recipient.channels"
                :key="`${channel.channel}-${channel.id || cIndex}`"
                class="notify-channel"
              >
                {{ formatChannelResult(channel) }}
              </div>
            </div>
            <div v-if="resendRecords.length" class="notify-resend">
              <div
                v-for="(record, rIndex) in resendRecords"
                :key="`resend-${record.id || record.channel}-${rIndex}`"
                class="notify-resend__item"
              >
                {{ formatChannelResult(record) }}
              </div>
            </div>
          </template>
          <span v-else>无</span>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain @click="handleClose">关闭</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts" name="AlarmRecordDetailDialog">
import { computed, getCurrentInstance, toRefs } from 'vue';
import type { AlarmRecordNotifyVo, AlarmRecordVo } from '@/api/logManage/alarm/record/types';
import {
  ALARM_RECORD_DIALOG_TITLES,
  ALERT_LEVEL_DICT_TYPE,
  NOTIFY_CHANNEL_DICT_TYPE,
  NOTIFY_STATUS_DICT_TYPE,
  SERVICE_CODE_DICT_TYPE,
  getAlarmRecordDisplayId,
  getNotifyChannelLabel,
  getNotifyMethodText,
  getResendNotifyList,
  getServiceCodeLabel,
  getTriggerConditionText,
  getTriggerTime,
  getTriggerValueText,
  groupNotifyListByReceiver,
  isNotifyChannelSuccess,
  normalizeNotifyStatusDictValue
} from '../constants';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { alert_level, notify_channel, service_code, log_notify_status } = toRefs<any>(
  proxy?.useDict(ALERT_LEVEL_DICT_TYPE, NOTIFY_CHANNEL_DICT_TYPE, SERVICE_CODE_DICT_TYPE, NOTIFY_STATUS_DICT_TYPE)
);

const props = withDefaults(
  defineProps<{
    visible: boolean;
    detail?: AlarmRecordVo | null;
    loading?: boolean;
    title?: string;
  }>(),
  {
    detail: null,
    loading: false,
    title: ALARM_RECORD_DIALOG_TITLES.detail
  }
);

const emit = defineEmits<{
  close: [];
}>();

const dialogVisible = computed({
  get: () => props.visible,
  set: (val: boolean) => {
    if (!val) emit('close');
  }
});

const displayId = computed(() => getAlarmRecordDisplayId(props.detail));
const triggerConditionText = computed(() => getTriggerConditionText(props.detail));
const triggerValueText = computed(() => getTriggerValueText(props.detail));
const serviceCodeText = computed(() => getServiceCodeLabel(props.detail, service_code.value || []));
const triggerTimeText = computed(() => getTriggerTime(props.detail));
const notifyStatusValue = computed(() => normalizeNotifyStatusDictValue(props.detail?.notifyStatus));
const notifyMethodText = computed(() => getNotifyMethodText(props.detail?.notifyList || [], notify_channel.value || []));
const notifyRecipients = computed(() => groupNotifyListByReceiver(props.detail?.notifyList || []));
const resendRecords = computed(() => getResendNotifyList(props.detail?.notifyList || []));

/** 渠道结果文案：成功带时间，失败带原因；补发加「(补发)」 */
const formatChannelResult = (channel: AlarmRecordNotifyVo) => {
  const nameBase = getNotifyChannelLabel(channel.channel, notify_channel.value || []);
  const name = channel.isResend ? `${nameBase}(补发)` : nameBase;
  if (isNotifyChannelSuccess(channel)) {
    return `${name}:成功(${channel.notifyTime || '无'})`;
  }
  return `${name}:失败(${channel.failReason || '未知原因'})`;
};

/** 关闭详情 */
const handleClose = () => {
  emit('close');
};
</script>

<style scoped lang="scss">
.detail-panel {
  min-height: 120px;
  padding: 16px 20px;
  border-radius: 4px;
  background: #f5f7fa;

  &.is-loading {
    opacity: 0.65;
    pointer-events: none;
  }
}

.detail-item {
  display: flex;
  align-items: flex-start;
  margin-bottom: 12px;
  line-height: 22px;
  font-size: 14px;

  &:last-child {
    margin-bottom: 0;
  }

  &--block {
    align-items: flex-start;
  }
}

.detail-label {
  flex: 0 0 72px;
  color: #8c8c8c;
}

.detail-value {
  flex: 1;
  min-width: 0;
  color: #262626;
  word-break: break-all;
}

.notify-detail {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.notify-recipient {
  line-height: 22px;
}

.notify-recipient__name {
  margin-bottom: 2px;
  color: #262626;
}

.notify-channel {
  color: #595959;
  line-height: 22px;
}

.notify-resend {
  margin-top: 4px;
  padding: 10px 12px;
  border-radius: 4px;
  background: #fff;
}

.notify-resend__item {
  color: #595959;
  line-height: 22px;
}

.dialog-footer {
  display: flex;
  justify-content: center;
}
</style>
