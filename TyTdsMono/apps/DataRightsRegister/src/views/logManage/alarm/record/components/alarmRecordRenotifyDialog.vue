<!--
  标题：      alarmRecordRenotifyDialog.vue
  功能：      告警记录重新通知弹窗
  说明：      选项来自 failed-detail（userId/username/channels）；提交 POST .../retry
  当前版本：  1.6
  创建信息：  Created by 杨一良 on 2026-08-11
  修改记录：
  修改人：        杨一良
    -  2026-08-14：联调手动重试通知接口（无 body）
    -  2026-08-14：失败项按 notifyStatus=1 组装
    -  2026-08-15：提交 body 对齐 receiverIds / forceAll
    -  2026-08-15：选项数据改为 failed-detail 失败渠道列表
    -  2026-08-15：对齐 failed-detail 字段 userId / username / channels
  修改人：       沈鑫
  -  2026-11-20：弹窗取消按钮统一补充 type="primary" plain（沈鑫）
  修改人：        沈鑫
    -  2026-12-08：从基础支撑平台复制日志管理模块至数据交易平台；接口网关前缀适配为 /data-trade，并按目标平台规范格式化及补充 lint 兼容注释（功能逻辑保持一致）；从数据交易平台复刻至产权登记系统（接口前缀沿用 /data-trade）
-->
<template>
  <el-dialog
    v-model="dialogVisible"
    :title="ALARM_RECORD_DIALOG_TITLES.renotify"
    width="560px"
    append-to-body
    destroy-on-close
    :close-on-click-modal="false"
    @close="handleClose"
  >
    <div class="renotify-tip">提示:仅补发本次所有失败渠道，不重复推送已送达消息</div>
    <div v-loading="loading" class="renotify-panel">
      <el-checkbox-group v-model="checkedValues" class="renotify-group">
        <el-checkbox v-for="item in options" :key="item.value" :value="item.value" class="renotify-item">
          {{ item.label }}
        </el-checkbox>
      </el-checkbox-group>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain @click="handleClose">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="handleSubmit">确定</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts" name="AlarmRecordRenotifyDialog">
import { computed, getCurrentInstance, ref, toRefs, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { retryAlarmRecord, type AlarmRecordFailedReceiverVo, type AlarmRecordVo, type AlarmRenotifyOption } from '@/api/logManage/alarm/record';
import {
  ALARM_RECORD_DIALOG_TITLES,
  NOTIFY_CHANNEL_DICT_TYPE,
  RENOTIFY_FORCE_ALL_VALUE,
  getAlarmRecordId,
  getNotifyChannelLabel
} from '../constants';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { notify_channel } = toRefs<any>(proxy?.useDict(NOTIFY_CHANNEL_DICT_TYPE));

const props = withDefaults(
  defineProps<{
    visible: boolean;
    detail?: AlarmRecordVo | null;
    failedList?: AlarmRecordFailedReceiverVo[];
    loading?: boolean;
  }>(),
  {
    detail: null,
    failedList: () => [],
    loading: false
  }
);

const emit = defineEmits<{
  close: [];
  success: [];
}>();

const dialogVisible = computed({
  get: () => props.visible,
  set: (val: boolean) => {
    if (!val) emit('close');
  }
});

const checkedValues = ref<string[]>([]);
const submitLoading = ref(false);
const options = ref<AlarmRenotifyOption[]>([]);

/** 根据 failed-detail 组装补发选项 */
const buildOptions = (failedList: AlarmRecordFailedReceiverVo[] = []): AlarmRenotifyOption[] => {
  const list: AlarmRenotifyOption[] = failedList.map((item) => {
    const receiverId = item.userId;
    const name = item.username?.trim() || (receiverId != null ? `接收人(${receiverId})` : '接收人');
    const channels = (item.channels || []).map((ch) => String(ch || '')).filter(Boolean);
    const channelText = channels.map((ch) => getNotifyChannelLabel(ch, notify_channel.value || [])).join('、') || '渠道';
    return {
      value: receiverId != null ? String(receiverId) : `${name}__${channels.join(',')}`,
      label: `${name}:补发${channelText}`,
      recipientName: name,
      receiverId,
      channels
    };
  });

  list.push({
    value: RENOTIFY_FORCE_ALL_VALUE,
    label: '强制重发所有渠道(含已成功消息)',
    forceAll: true
  });
  return list;
};

watch(
  () => [props.visible, props.failedList, notify_channel.value] as const,
  ([visible]) => {
    if (!visible) return;
    options.value = buildOptions(props.failedList);
    const failedOptions = options.value.filter((item) => !item.forceAll).map((item) => item.value);
    checkedValues.value = failedOptions.length ? failedOptions : options.value.filter((item) => item.forceAll).map((item) => item.value);
  },
  { immediate: true, deep: true }
);

/** 关闭弹窗 */
const handleClose = () => {
  checkedValues.value = [];
  emit('close');
};

/**
 * 组装重发请求体
 * - 全选失败项 / 未选具体接收人：receiverIds 为空（等价重发全部失败渠道）
 * - 仅勾选部分接收人：传入对应 receiverIds
 * - forceAll 独立控制是否强制重发全部渠道
 */
const buildRetryBody = () => {
  const forceAll = checkedValues.value.includes(RENOTIFY_FORCE_ALL_VALUE);
  const failedOptions = options.value.filter((item) => !item.forceAll);
  const selectedFailed = failedOptions.filter((item) => checkedValues.value.includes(item.value));
  const isAllFailedSelected = failedOptions.length > 0 && selectedFailed.length === failedOptions.length;
  const receiverIds =
    !selectedFailed.length || isAllFailedSelected
      ? []
      : selectedFailed.map((item) => item.receiverId).filter((id): id is string | number => id !== undefined && id !== null && `${id}` !== '');

  return { receiverIds, forceAll, selectedFailed, isAllFailedSelected };
};

/** 提交重新通知 */
const handleSubmit = async () => {
  const recordId = getAlarmRecordId(props.detail);
  if (!recordId) {
    ElMessage.warning('缺少告警编号');
    return;
  }
  if (!checkedValues.value.length) {
    ElMessage.warning('请至少选择一项');
    return;
  }

  const { receiverIds, forceAll, selectedFailed, isAllFailedSelected } = buildRetryBody();
  if (selectedFailed.length && !isAllFailedSelected && selectedFailed.some((item) => item.receiverId == null || `${item.receiverId}` === '')) {
    ElMessage.warning('缺少接收人标识，无法按指定接收人重发');
    return;
  }

  submitLoading.value = true;
  try {
    await retryAlarmRecord(recordId, { receiverIds, forceAll });
    ElMessage.success('重新通知已提交');
    emit('success');
    handleClose();
  } catch (err: any) {
    ElMessage.error(err?.message || '重新通知失败');
  } finally {
    submitLoading.value = false;
  }
};
</script>

<style scoped lang="scss">
.renotify-tip {
  margin-bottom: 12px;
  color: #595959;
  font-size: 14px;
  line-height: 22px;
}

.renotify-panel {
  min-height: 120px;
  padding: 16px 20px;
  border-radius: 4px;
  background: #f5f7fa;
}

.renotify-group {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 12px;
}

.renotify-item {
  display: flex;
  align-items: center;
  height: auto;
  margin-right: 0;
  white-space: normal;
  line-height: 22px;

  :deep(.el-checkbox__input) {
    align-self: center;
  }

  :deep(.el-checkbox__inner) {
    vertical-align: middle;
  }

  :deep(.el-checkbox__label) {
    display: inline-flex;
    align-items: center;
    padding-left: 8px;
    color: #262626;
    font-size: 14px;
    line-height: 22px;
    white-space: normal;
  }
}

.dialog-footer {
  display: flex;
  justify-content: center;
  gap: 12px;
}
</style>
