<!--
  标题：      archiveRestoreDialog.vue
  功能：      归档恢复弹窗
  说明：      按原型：恢复说明、卡片式恢复模式、确认信息列表；接口仅传 archiveId
  当前版本：  1.2
  创建信息：  Created by 杨一良 on 2026-08-03
  修改记录：
  修改人：        杨一良
    -  2026-08-11：对齐归档恢复确认原型布局
    -  2026-08-14：字段对齐 SysLogArchiveRecordVo
    -  2026-08-14：任务范围/归档目标改用字典
  修改人：        沈鑫
    -  2026-12-08：从基础支撑平台复制日志管理模块至数据交易平台；接口网关前缀适配为 /data-trade，并按目标平台规范格式化及补充 lint 兼容注释（功能逻辑保持一致）；从数据交易平台复刻至产权登记系统（接口前缀沿用 /data-trade）
-->
<template>
  <el-dialog v-model="dialogVisible" :title="title" width="640px" append-to-body destroy-on-close @close="handleClose">
    <div class="restore-body">
      <div class="restore-heading">归档恢复确认</div>

      <div class="restore-tip">
        <div class="restore-tip__title">
          <el-icon class="restore-tip__icon"><WarningFilled /></el-icon>
          <span>恢复操作说明</span>
        </div>
        <div class="restore-tip__desc">从离线存储恢复到热数据区后，日志可被检索查询；仅影响本批次，原文件不会删除。</div>
      </div>

      <div class="mode-label">恢复模式</div>
      <div class="mode-cards">
        <div
          v-for="item in restoreModeOptions"
          :key="item.value"
          class="mode-card"
          :class="{ 'is-active': restoreMode === item.value }"
          @click="handleSelectMode(item.value)"
        >
          <div class="mode-card__title">{{ item.label }}</div>
          <div class="mode-card__desc">{{ item.desc }}</div>
        </div>
      </div>

      <div class="detail-list">
        <div class="detail-item">
          <span class="detail-label">任务名称</span>
          <span class="detail-value">{{ detail?.archiveName || '无' }}</span>
        </div>
        <div class="detail-item">
          <span class="detail-label">归档范围</span>
          <span class="detail-value">{{ getArchiveScopeText(detail?.archiveScope, clean_log_type) }}</span>
        </div>
        <div class="detail-item">
          <span class="detail-label">时间范围</span>
          <span class="detail-value">{{ timeRangeDisplay }}</span>
        </div>
        <div class="detail-item">
          <span class="detail-label">离线存储位置</span>
          <span class="detail-value">{{ offlineLocationDisplay }}</span>
        </div>
        <div class="detail-item">
          <span class="detail-label">数据量</span>
          <span class="detail-value">{{ formatArchiveSize(detail?.totalSize, 'GB') }}</span>
        </div>
        <div class="detail-item">
          <span class="detail-label">恢复目标</span>
          <span class="detail-value">热数据区 (SSD) — 恢复后可直接查询</span>
        </div>
        <div class="detail-item">
          <span class="detail-label">原归档文件</span>
          <span class="detail-value">保留不删除 (仍占用离线存储空间)</span>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain @click="handleClose">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSubmit">确定</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts" name="ArchiveRestoreDialog">
import { computed, getCurrentInstance, ref, toRefs, watch } from 'vue';
import { WarningFilled } from '@element-plus/icons-vue';
import type { ArchiveTaskVo } from '@/api/logManage/archive/manage/types';
import {
  ARCHIVE_DIALOG_TITLES,
  ARCHIVE_TARGET_DICT,
  CLEAN_LOG_TYPE_DICT,
  RESTORE_MODE_OPTIONS,
  formatArchiveSize,
  getArchiveScopeText,
  getArchiveTargetText
} from '../constants';

const props = withDefaults(
  defineProps<{
    visible: boolean;
    detail?: ArchiveTaskVo | null;
    submitting?: boolean;
    title?: string;
  }>(),
  {
    detail: null,
    submitting: false,
    title: ARCHIVE_DIALOG_TITLES.restore
  }
);

const emit = defineEmits<{
  close: [];
  submit: [mode: 'full' | 'demand'];
}>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { clean_log_type, archive_target } = toRefs<any>(proxy?.useDict(CLEAN_LOG_TYPE_DICT, ARCHIVE_TARGET_DICT));

const restoreModeOptions = RESTORE_MODE_OPTIONS;
const restoreMode = ref<'full' | 'demand'>('full');

const dialogVisible = computed({
  get: () => props.visible,
  set: (val: boolean) => {
    if (!val) emit('close');
  }
});

const timeRangeDisplay = computed(() => {
  const row = props.detail;
  if (!row) return '无';
  if (row.dataStartTime && row.dataEndTime) return `${row.dataStartTime} ~ ${row.dataEndTime}`;
  return row.dataStartTime || row.dataEndTime || '无';
});

const offlineLocationDisplay = computed(() => {
  const row = props.detail;
  if (!row) return '无';
  if (row.filePath) return row.filePath;
  const target = getArchiveTargetText(row.archiveTarget, archive_target.value || []);
  return target !== '无' ? `离线存储——${target}` : '无';
});

watch(
  () => props.visible,
  (val) => {
    if (val) restoreMode.value = 'full';
  }
);

const handleSelectMode = (mode: 'full' | 'demand') => {
  restoreMode.value = mode;
};

const handleClose = () => emit('close');
const handleSubmit = () => emit('submit', restoreMode.value);
</script>

<style scoped lang="scss">
.restore-body {
  padding: 0 4px;
}

.restore-heading {
  margin-bottom: 16px;
  font-size: 16px;
  font-weight: 600;
  color: #262626;
  line-height: 24px;
}

.restore-tip {
  margin-bottom: 20px;
  padding: 12px 16px;
  border-radius: 4px;
  background: #fffbe6;
  border: 1px solid #ffe58f;
}

.restore-tip__title {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 6px;
  font-size: 14px;
  font-weight: 600;
  color: #d48806;
  line-height: 22px;
}

.restore-tip__icon {
  font-size: 16px;
  color: #faad14;
}

.restore-tip__desc {
  padding-left: 22px;
  font-size: 13px;
  line-height: 20px;
  color: #8c6d1f;
}

.mode-label {
  margin-bottom: 10px;
  font-size: 14px;
  color: #262626;
  line-height: 22px;
}

.mode-cards {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-bottom: 20px;
}

.mode-card {
  position: relative;
  padding: 14px 16px;
  border: 1px solid #d9d9d9;
  border-radius: 6px;
  background: #fff;
  cursor: pointer;
  transition:
    border-color 0.2s,
    box-shadow 0.2s;

  &:hover {
    border-color: #91caff;
  }

  &.is-active {
    border-color: #1677ff;
    background: #f0f7ff;
    box-shadow: 0 0 0 1px #1677ff inset;
  }
}

.mode-card__title {
  margin-bottom: 6px;
  font-size: 14px;
  font-weight: 600;
  color: #262626;
  line-height: 22px;
}

.mode-card__desc {
  font-size: 12px;
  line-height: 18px;
  color: #8c8c8c;
}

.detail-list {
  padding: 4px 0 0;
}

.detail-item {
  display: flex;
  align-items: flex-start;
  min-height: 34px;
  padding: 6px 0;
  line-height: 22px;
  font-size: 14px;
}

.detail-label {
  flex: 0 0 108px;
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
  justify-content: flex-end;
  gap: 12px;
}
</style>
