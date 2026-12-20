<!--
  标题：      alarmRuleDetailDialog.vue
  功能：      告警规则详情弹窗
  说明：      只读展示规则基础信息
  当前版本：  1.2
  创建信息：  Created by 杨一良 on 2026-08-03
  修改记录：
  修改人：        杨一良
    -  2026-08-13：联调对齐 RemoteAlertRuleVo 字段
    -  2026-08-13：通知对象按用户 ID 解析展示名
    -  2026-08-13：通知渠道改用字典 notify_channel
    -  2026-08-13：告警级别改用字典 alert_level
    -  2026-08-13：采集源改用字典 service_code
    -  2026-08-18：监控指标改用字典 metric_code
    -  2026-09-09：启用/停用状态色对齐全局状态颜色规范
  修改人：        沈鑫
    -  2026-12-08：从基础支撑平台复制日志管理模块至数据交易平台；接口网关前缀适配为 /data-trade，并按目标平台规范格式化及补充 lint 兼容注释（功能逻辑保持一致）；从数据交易平台复刻至产权登记系统（接口前缀沿用 /data-trade）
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
        <span class="detail-label">规则名称</span>
        <span class="detail-value">{{ detail?.ruleName || '无' }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">监控指标</span>
        <span class="detail-value">{{ metricText }}</span>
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
        <span class="detail-label">采集源</span>
        <span class="detail-value">{{ collectSourceText }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">创建时间</span>
        <span class="detail-value">{{ detail?.createTime || '无' }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">创建人</span>
        <span class="detail-value">{{ detail?.createdBy || '无' }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">状态</span>
        <span class="detail-value">
          <dict-tag
            v-if="detail && detail.status !== undefined && detail.status !== null && detail.status !== ''"
            :options="alert_rule_status"
            :value="detail.status"
          />
          <span v-else>无</span>
        </span>
      </div>
      <div class="detail-item">
        <span class="detail-label">告警内容</span>
        <span class="detail-value">{{ detail?.notifyMessage || '无' }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">通知方式</span>
        <span class="detail-value">{{ notifyChannelsText }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">重复通知间隔</span>
        <span class="detail-value">
          {{ detail?.notifyRepeatIntervalMinutes != null ? `${detail.notifyRepeatIntervalMinutes}分钟` : '无' }}
        </span>
      </div>
      <div class="detail-item">
        <span class="detail-label">通知对象</span>
        <span class="detail-value">{{ notifyReceiversText }}</span>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain @click="handleClose">关闭</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts" name="AlarmRuleDetailDialog">
import { computed, getCurrentInstance, ref, toRefs, watch } from 'vue';
import type { AlarmRuleVo } from '@/api/logManage/alarm/rule/types';
import { optionSelect } from '@/api/system/user';
import {
  ALARM_RULE_DIALOG_TITLES,
  ALERT_LEVEL_DICT_TYPE,
  buildTriggerConditionText,
  collectNotifyReceiverIds,
  getCollectSourceText,
  getMetricLabel,
  getNotifyChannelsText,
  getNotifyReceiversText,
  METRIC_CODE_DICT_TYPE,
  NOTIFY_CHANNEL_DICT_TYPE,
  SERVICE_CODE_DICT_TYPE
} from '../constants';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { notify_channel, alert_level, service_code, metric_code, alert_rule_status } = toRefs<any>(
  proxy?.useDict(NOTIFY_CHANNEL_DICT_TYPE, ALERT_LEVEL_DICT_TYPE, SERVICE_CODE_DICT_TYPE, METRIC_CODE_DICT_TYPE, 'alert_rule_status')
);

const props = withDefaults(
  defineProps<{
    visible: boolean;
    detail?: AlarmRuleVo | null;
    loading?: boolean;
    title?: string;
    /** 列表页已解析的通知人姓名，优先复用，避免重复 optionselect */
    receiverNameMap?: Record<string, string>;
  }>(),
  {
    detail: null,
    loading: false,
    title: ALARM_RULE_DIALOG_TITLES.detail,
    receiverNameMap: () => ({})
  }
);

const emit = defineEmits<{
  close: [];
}>();

const localReceiverNameMap = ref<Record<string, string>>({});
/** 防止详情二次赋值触发并发重复请求 */
let resolveReceiversSeq = 0;

const dialogVisible = computed({
  get: () => props.visible,
  set: (val: boolean) => {
    if (!val) emit('close');
  }
});

const mergedReceiverNameMap = computed(() => ({
  ...props.receiverNameMap,
  ...localReceiverNameMap.value
}));

const triggerConditionText = computed(() => (props.detail ? buildTriggerConditionText(props.detail) : '无'));
const metricText = computed(() => getMetricLabel(props.detail, metric_code.value || []));
const collectSourceText = computed(() => (props.detail ? getCollectSourceText(props.detail, service_code.value || []) : '无'));
const notifyChannelsText = computed(() => {
  if (!props.detail) return '无';
  if (props.detail.notifyEnabled === 0) return '不通知';
  return getNotifyChannelsText(props.detail.notifyChannels, notify_channel.value || []);
});
const notifyReceiversText = computed(() => {
  if (!props.detail || props.detail.notifyEnabled === 0) return '无';
  return getNotifyReceiversText(props.detail.notifyReceivers, mergedReceiverNameMap.value);
});

/**
 * 仅在详情可见且加载完成后补查一次缺失姓名的通知人。
 * 列表已解析过的 ID 直接复用 receiverNameMap，不再打 optionselect。
 */
watch(
  () => [props.visible, props.loading, props.detail] as const,
  async ([visible, loading, detail]) => {
    if (!visible) {
      localReceiverNameMap.value = {};
      return;
    }
    if (loading || !detail || detail.notifyEnabled === 0) return;

    const ids = collectNotifyReceiverIds([detail]).filter((id) => !props.receiverNameMap?.[id] && !localReceiverNameMap.value[id]);
    if (!ids.length) return;

    const seq = ++resolveReceiversSeq;
    try {
      const res = await optionSelect(ids);
      if (seq !== resolveReceiversSeq) return;
      const next: Record<string, string> = { ...localReceiverNameMap.value };
      (res.data || []).forEach((user) => {
        const id = String(user.userId);
        next[id] = user.nickName || user.userName || id;
      });
      localReceiverNameMap.value = next;
    } catch {
      if (seq !== resolveReceiversSeq) return;
    }
  }
);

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
}

.detail-label {
  flex: 0 0 88px;
  color: #8c8c8c;
}

.detail-value {
  flex: 1;
  min-width: 0;
  color: #262626;
  word-break: break-all;
}

.dialog-footer {
  display: flex;
  justify-content: center;
}
</style>
