<!--
  标题：      archiveTaskDetailDialog.vue
  功能：      归档任务详情弹窗
  说明：      只读展示归档任务基础信息（对齐 SysLogArchiveRecordVo）
  当前版本：  1.1
  创建信息：  Created by 杨一良 on 2026-08-03
  修改记录：
  修改人：    杨一良
    -  2026-08-14：字段对齐 archive* / retainDay / realExecuteTime
    -  2026-08-14：任务范围/归档目标改用字典
    -  2026-09-09：任务状态色对齐全局状态颜色规范
  修改人：        沈鑫
    -  2026-12-08：从基础支撑平台复制日志管理模块至数据交易平台；接口网关前缀适配为 /data-trade，并按目标平台规范格式化及补充 lint 兼容注释（功能逻辑保持一致）；从数据交易平台复刻至产权登记系统（接口前缀沿用 /data-trade）
-->
<template>
  <el-dialog
    v-model="dialogVisible"
    :title="title"
    width="640px"
    class="log-detail-dialog--md"
    append-to-body
    destroy-on-close
    align-center
    @close="handleClose"
  >
    <div class="detail-panel" :class="{ 'is-loading': loading }">
      <div class="detail-item">
        <span class="detail-label">任务名称</span>
        <span class="detail-value">{{ detail?.archiveName || '无' }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">任务范围</span>
        <span class="detail-value">{{ getArchiveScopeText(detail?.archiveScope, clean_log_type) }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">时间范围</span>
        <span class="detail-value">{{ timeRangeText }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">归档目标</span>
        <span class="detail-value">{{ getArchiveTargetText(detail?.archiveTarget, archive_target) }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">数据量</span>
        <span class="detail-value">{{ formatArchiveSize(detail?.totalSize, 'GB') }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">压缩方式</span>
        <span class="detail-value">{{ getCompressTypeText(detail?.compressType) }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">计划执行</span>
        <span class="detail-value">{{ detail?.planExecuteTime || '无' }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">归档时间</span>
        <span class="detail-value">{{ detail?.realExecuteTime || '无' }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">保留期限</span>
        <span class="detail-value">{{ detail?.retainDay != null ? `${detail.retainDay}天` : '无' }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">任务状态</span>
        <span class="detail-value">
          <dict-tag :options="archive_task_status" :value="normalizeArchiveStatus(detail?.archiveStatus)" />
        </span>
      </div>
      <div v-if="detail?.failReason" class="detail-item detail-item--full">
        <span class="detail-label">失败原因</span>
        <span class="detail-value">{{ detail.failReason }}</span>
      </div>
      <div v-if="detail?.filePath" class="detail-item detail-item--full">
        <span class="detail-label">文件路径</span>
        <span class="detail-value">{{ detail.filePath }}</span>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain @click="handleClose">关闭</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts" name="ArchiveTaskDetailDialog">
import { computed, getCurrentInstance, toRefs } from 'vue';
import type { ArchiveTaskVo } from '@/api/logManage/archive/manage/types';
import {
  ARCHIVE_DIALOG_TITLES,
  ARCHIVE_TARGET_DICT,
  CLEAN_LOG_TYPE_DICT,
  formatArchiveSize,
  getArchiveScopeText,
  getArchiveTargetText,
  getCompressTypeText,
  normalizeArchiveStatus
} from '../constants';

const props = withDefaults(
  defineProps<{
    visible: boolean;
    detail?: ArchiveTaskVo | null;
    loading?: boolean;
    title?: string;
  }>(),
  {
    detail: null,
    loading: false,
    title: ARCHIVE_DIALOG_TITLES.detail
  }
);

const emit = defineEmits<{
  close: [];
}>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { clean_log_type, archive_target, archive_task_status } = toRefs<any>(
  proxy?.useDict(CLEAN_LOG_TYPE_DICT, ARCHIVE_TARGET_DICT, 'archive_task_status')
);

const dialogVisible = computed({
  get: () => props.visible,
  set: (val: boolean) => {
    if (!val) emit('close');
  }
});

const timeRangeText = computed(() => {
  const start = props.detail?.dataStartTime;
  const end = props.detail?.dataEndTime;
  if (start && end) return `${start} ~ ${end}`;
  return start || end || '无';
});

const handleClose = () => emit('close');
</script>

<style scoped lang="scss">
.detail-panel {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px 24px;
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
  line-height: 22px;
  font-size: 14px;

  &--full {
    grid-column: 1 / -1;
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

.dialog-footer {
  display: flex;
  justify-content: center;
}
</style>
