<!--
  标题：      trustspace/common/TodoList.vue
  功能：      我的待办列表（通用）：按端 / 空间加载，「去办理」按 perms 判可用并跳转 routePath
  说明：      数据来源 GET /trustspace/todo/list；供两端工作台「查看更多」抽屉与顶栏复用。
  当前版本：   2.0
  创建信息：   AI研发 2026-12-11
-->
<template>
  <div v-loading="loading">
    <div v-if="!rows.length && !loading" class="empty-tip">暂无待办</div>
    <el-timeline v-else>
      <el-timeline-item v-for="t in rows" :key="t.todoId" :timestamp="fmtTime(t.createTime)" placement="top" :type="t.priority === 'HIGH' ? 'danger' : 'primary'">
        <div class="flex items-start gap-2">
          <div class="flex-1 min-w-0">
            <div class="text-sm text-gray-800">{{ t.title }}</div>
            <div class="text-xs text-gray-400 mt-1">
              <span :class="pillClass(t.status)">{{ todoTypeLabel(t.todoType) }}</span>
              <span class="ml-2">{{ t.bizNo }}</span>
            </div>
          </div>
          <el-button link type="primary" :disabled="!canEnter(t)" @click="enter(t)">去办理</el-button>
        </div>
      </el-timeline-item>
    </el-timeline>
  </div>
</template>

<script setup lang="ts">
import { listMyTodos } from '@/api/trustspace/workbench';
import type { TsTodoVo } from '@/api/trustspace/workbench/types';
import { pillClass } from '@/enums/trustspace';
import { checkPermi } from '@/utils/permission';
import { fmtTime } from '@/utils/trustspace/format';

const props = withDefaults(defineProps<{ endType?: 'SPACE' | 'ECO'; spaceId?: string | number; limit?: number }>(), { limit: 100 });
const router = useRouter();
const loading = ref(false);
const rows = ref<TsTodoVo[]>([]);

const TODO_TYPE_LABEL: Record<string, string> = {
  SPACE_APPLY: '空间申请', SHELF_APPLY: '上架审批', DEMAND_SHELF: '需求上架', PARTNER_APPLY: '入驻审核', RES_APPLY: '资源申请',
  TASK_ACCEPT: '任务受理', TASK_ACCEPTANCE: '任务验收', CLUE_FOLLOW: '线索跟进', DEMAND_CLAIM: '需求认领', PROJECT_RISK: '项目风险'
};
const todoTypeLabel = (t: string) => TODO_TYPE_LABEL[t] || t;

const load = async () => {
  loading.value = true;
  try {
    const res = await listMyTodos({ endType: props.endType, spaceId: props.spaceId || undefined, limit: props.limit });
    rows.value = res.data || [];
  } finally {
    loading.value = false;
  }
};
const canEnter = (t: TsTodoVo) => !!t.routePath && (!t.perms || checkPermi([t.perms]));
const enter = (t: TsTodoVo) => canEnter(t) && router.push(t.routePath as string);

watch(() => [props.endType, props.spaceId], load, { immediate: true });
defineExpose({ reload: load });
</script>
