<!--
  标题：      auditDetailDialog.vue
  功能：      审计日志详情弹窗
  说明：      只读展示审计日志基础信息（对齐 RemoteOperLogVo）
  当前版本：  1.2
  创建信息：  Created by 杨一良 on 2026-08-03
  修改记录：
  修改人：        杨一良
    -  2026-08-14：字段对齐 operId / businessType / status
    -  2026-08-15：操作类型/结果改用 sys_oper_type、sys_common_status 字典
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
        <span class="detail-label">审计编号</span>
        <span class="detail-value">{{ detail?.operId ?? '无' }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">账号</span>
        <span class="detail-value">{{ detail?.operName || '无' }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">操作类型</span>
        <span class="detail-value">
          <dict-tag
            v-if="detail?.businessType !== undefined && detail?.businessType !== null && detail?.businessType !== ''"
            :options="sys_oper_type"
            :value="detail.businessType"
          />
          <span v-else>无</span>
        </span>
      </div>
      <div class="detail-item">
        <span class="detail-label">操作人</span>
        <span class="detail-value">{{ detail?.operName || '无' }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">操作时间</span>
        <span class="detail-value">{{ detail?.operTime || '无' }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">源IP</span>
        <span class="detail-value">{{ detail?.operIp || '无' }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">操作结果</span>
        <span class="detail-value">
          <dict-tag :options="sys_common_status" :value="detail?.status" />
        </span>
      </div>
      <div class="detail-item detail-item--block">
        <span class="detail-label">操作详情</span>
        <div class="detail-content">{{ detail?.content || detail?.title || '无' }}</div>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" plain @click="handleClose">关闭</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts" name="AuditDetailDialog">
import { computed, getCurrentInstance, toRefs } from 'vue';
import type { AuditLogVo } from '@/api/logManage/audit/types';
import { AUDIT_DIALOG_TITLES, SYS_COMMON_STATUS_DICT, SYS_OPER_TYPE_DICT } from '../constants';

const props = withDefaults(
  defineProps<{
    visible: boolean;
    detail?: AuditLogVo | null;
    loading?: boolean;
    title?: string;
  }>(),
  {
    detail: null,
    loading: false,
    title: AUDIT_DIALOG_TITLES.detail
  }
);

const emit = defineEmits<{
  close: [];
}>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { sys_oper_type, sys_common_status } = toRefs<any>(proxy?.useDict(SYS_OPER_TYPE_DICT, SYS_COMMON_STATUS_DICT));

const dialogVisible = computed({
  get: () => props.visible,
  set: (val: boolean) => {
    if (!val) emit('close');
  }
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

.detail-content {
  flex: 1;
  min-width: 0;
  color: #262626;
  word-break: break-all;
  white-space: pre-wrap;
}

.dialog-footer {
  display: flex;
  justify-content: center;
}
</style>
