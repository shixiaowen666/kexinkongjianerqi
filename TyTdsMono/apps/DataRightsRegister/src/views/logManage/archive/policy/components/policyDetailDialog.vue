<!--
  标题：      policyDetailDialog.vue
  功能：      清理策略详情弹窗
  说明：      只读展示策略基础信息
  当前版本：  1.1
  创建信息：  Created by 杨一良 on 2026-08-03
  修改记录：
  修改人：        杨一良
    -  2026-08-13：联调对齐 SysLogCleanStrategyVo
    -  2026-08-13：适用范围/执行方式/周几改用数据字典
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
        <span class="detail-label">策略名称</span>
        <span class="detail-value">{{ detail?.strategyName || '无' }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">适用范围</span>
        <span class="detail-value">{{ detail ? getLogTypeLabel(detail.logType, clean_log_type) : '无' }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">清理条件类型</span>
        <span class="detail-value">{{ getConditionTypeLabel(detail?.cleanConditionType) }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">保留期限</span>
        <span class="detail-value">{{ detail ? getConfigValueText(detail) : '无' }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">执行方式</span>
        <span class="detail-value">{{ executeTypeDisplay }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">执行时间</span>
        <span class="detail-value">{{ detail?.executeTime || '无' }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">清理条件</span>
        <span class="detail-value">{{ detail?.description || '无' }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">状态</span>
        <span class="detail-value">
          <dict-tag
            v-if="detail && detail.status !== undefined && detail.status !== null && detail.status !== ''"
            :options="policy_status"
            :value="detail.status"
          />
          <span v-else>无</span>
        </span>
      </div>
      <div class="detail-item">
        <span class="detail-label">上次执行</span>
        <span class="detail-value">{{ detail?.lastExecuteTime || '无' }}</span>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain @click="handleClose">关闭</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts" name="PolicyDetailDialog">
import { computed, getCurrentInstance, toRefs } from 'vue';
import type { CleanupPolicyVo } from '@/api/logManage/archive/policy/types';
import {
  CLEAN_LOG_TYPE_DICT,
  getConditionTypeLabel,
  getConfigValueText,
  getExecuteTypeLabel,
  getLogTypeLabel,
  getWeekDayLabel,
  LOG_CLEAN_EXECUTE_TYPE_DICT,
  POLICY_DIALOG_TITLES,
  WEEK_DAY_DICT
} from '../constants';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { clean_log_type, log_clean_execute_type, week_day, policy_status } = toRefs<any>(
  proxy?.useDict(CLEAN_LOG_TYPE_DICT, LOG_CLEAN_EXECUTE_TYPE_DICT, WEEK_DAY_DICT, 'policy_status')
);

const props = withDefaults(
  defineProps<{
    visible: boolean;
    detail?: CleanupPolicyVo | null;
    loading?: boolean;
    title?: string;
  }>(),
  {
    detail: null,
    loading: false,
    title: POLICY_DIALOG_TITLES.detail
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

const executeTypeDisplay = computed(() => {
  if (!props.detail) return '无';
  const base = getExecuteTypeLabel(props.detail.executeType, log_clean_execute_type.value || []);
  if (String(props.detail.executeType || '').toUpperCase() === 'WEEK' && props.detail.weekDay != null) {
    return `${base}（${getWeekDayLabel(props.detail.weekDay, week_day.value || [])}）`;
  }
  return base;
});

const handleClose = () => emit('close');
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
