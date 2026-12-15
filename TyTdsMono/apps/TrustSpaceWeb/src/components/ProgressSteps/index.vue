<!--
  标题：      ProgressSteps/index.vue
  功能：      横向流程步骤条（基于 el-steps 二次封装）
  说明：      按字典 dictValue 查项，节点样式仅由 listClass 决定
              listClass：default/info 灰、primary 蓝、success 绿、warning 橙、danger 红
  当前版本：   2.3
  开发信息：   Created by 郭旭东 2026-07-25
  修改记录：
    - 2026-07-28：拆分 dict / enum 两种样式展示方式
    - 2026-07-30：dict 模式仅按字典 listClass 映射节点样式
    - 2026-07-30：删除 enum 模式，只保留字典方式
    - 2026-09-16：termination 强制灰图标（见 types 覆盖规则）
-->
<template>
  <div v-if="normalizedSteps.length" class="progress-steps">
    <el-steps :active="activeIndex" align-center finish-status="success" process-status="process">
      <el-step
        v-for="(step, index) in normalizedSteps"
        :key="step.key ?? index"
        :class="`is-list-${step.listClass}`"
        :title="step.label"
        :description="step.time || undefined"
        :status="step.elStatus"
      />
    </el-steps>
  </div>
  <div v-else-if="emptyText" class="progress-steps-empty">{{ emptyText }}</div>
</template>

<script lang="ts" setup name="ProgressSteps">
import { computed, ref, watch } from 'vue';
import { getDicts } from '@/api/system/dict/data';
import { useDictStore } from '@/store/modules/dict';
import {
  DEFAULT_PROGRESS_DICT_TYPE,
  resolveByDictValue,
  resolveListClassByDictValue,
  type DictListClass,
  type ElStepStatus,
  type ProgressStepItem
} from './types';

const props = withDefaults(
  defineProps<{
    /** 步骤列表 */
    steps?: ProgressStepItem[];
    /** 无数据时的占位文案；为空则不渲染占位 */
    emptyText?: string;
    /** 字典类型，默认 wf_task_status */
    dictType?: string;
  }>(),
  {
    steps: () => [],
    emptyText: '',
    dictType: DEFAULT_PROGRESS_DICT_TYPE
  }
);

/** 当前字典选项 */
const dictOptions = ref<DictDataOption[]>([]);

const loadDictOptions = async (dictType: string) => {
  if (!dictType) {
    dictOptions.value = [];
    return;
  }

  const store = useDictStore();
  const cached = store.getDict(dictType);
  if (cached) {
    dictOptions.value = cached;
    return;
  }

  try {
    const resp = await getDicts(dictType);
    const options = (resp.data || []).map(
      (p): DictDataOption => ({
        label: p.dictLabel,
        value: p.dictValue,
        elTagType: p.listClass,
        elTagClass: p.cssClass
      })
    );
    store.setDict(dictType, options);
    dictOptions.value = options;
  } catch (err) {
    console.warn(`ProgressSteps 加载字典失败：${dictType}`, err);
    dictOptions.value = [];
  }
};

watch(
  () => props.dictType,
  (dictType) => {
    loadDictOptions(dictType || DEFAULT_PROGRESS_DICT_TYPE);
  },
  { immediate: true }
);

interface NormalizedStep {
  label: string;
  time: string;
  status: string;
  key?: string | number;
  listClass: DictListClass;
  elStatus: ElStepStatus;
}

const normalizedSteps = computed<NormalizedStep[]>(() =>
  (props.steps || []).map((step) => {
    const status = String(step.status ?? '');
    return {
      label: step.label || '-',
      time: step.time || '',
      status,
      key: step.key,
      listClass: resolveListClassByDictValue(status, dictOptions.value),
      elStatus: resolveByDictValue(status, dictOptions.value)
    };
  })
);

/** 当前激活步：优先进行中/异常，否则落在最后一个已完成之后 */
const activeIndex = computed(() => {
  const list = normalizedSteps.value;
  const processIdx = list.findIndex((step) => step.elStatus === 'process' && step.listClass !== 'warning');
  if (processIdx >= 0) return processIdx;

  const warningIdx = list.findIndex((step) => step.listClass === 'warning');
  if (warningIdx >= 0) return warningIdx;

  const rejectedIdx = list.findIndex((step) => step.elStatus === 'error');
  if (rejectedIdx >= 0) return rejectedIdx;

  let lastDone = -1;
  list.forEach((step, index) => {
    if (step.elStatus === 'success') lastDone = index;
  });
  if (lastDone < 0) return 0;
  return lastDone + 1;
});
</script>

<style lang="scss" scoped>
.progress-steps {
  padding: 20px 40px 30px;
  margin-bottom: 10px;

  :deep(.el-steps) {
    width: 100%;
  }

  /* 节点与下方文案拉开间距 */
  :deep(.el-step__main) {
    margin-top: 12px;
  }

  :deep(.el-step__title) {
    font-size: 14px;
    line-height: 1.4;
    color: #606266;
    font-weight: 400;
  }

  :deep(.el-step__description) {
    margin-top: 4px;
    font-size: 14px;
    line-height: 1.4;
    color: #909399;
    padding-left: 10%;
    padding-right: 10%;
  }

  :deep(.el-step__icon) {
    width: 32px;
    height: 32px;
    font-size: 14px;
    font-weight: 500;
  }

  /* 连接线与圆点留出间距，避免紧贴节点 */
  :deep(.el-step.is-center .el-step__line) {
    left: calc(50% + 56px);
    right: calc(-50% + 56px);
  }

  :deep(.el-step__line) {
    height: 1px;
    top: 15px;
  }

  /* success：绿底白勾 */
  :deep(.el-step.is-list-success .el-step__head) {
    color: #67c23a;
    border-color: #67c23a;

    .el-step__icon {
      background: #67c23a;
      border-color: #67c23a;
      color: #fff;
    }
  }

  /* primary：蓝底白数字 */
  :deep(.el-step.is-list-primary .el-step__head) {
    color: #409eff;
    border-color: #409eff;

    .el-step__icon {
      background: #409eff;
      border-color: #409eff;
      color: #fff;
    }
  }

  /* warning：橙底白数字 */
  :deep(.el-step.is-list-warning .el-step__head) {
    color: #e6a23c;
    border-color: #e6a23c;

    .el-step__icon {
      background: #e6a23c;
      border-color: #e6a23c;
      color: #fff;
    }
  }

  /* danger：红底白叉 */
  :deep(.el-step.is-list-danger .el-step__head) {
    color: #f56c6c;
    border-color: #f56c6c;

    .el-step__icon {
      background: #f56c6c;
      border-color: #f56c6c;
      color: #fff;
    }
  }

  /* default / info：灰底白数字 */
  :deep(.el-step.is-list-default .el-step__head),
  :deep(.el-step.is-list-info .el-step__head) {
    color: #a8abb2;
    border-color: #a8abb2;

    .el-step__icon {
      background: #a8abb2;
      border-color: #a8abb2;
      color: #fff;
    }
  }

  :deep(.el-step__icon-inner) {
    font-weight: 500;
  }

  :deep(.el-step__title.is-success),
  :deep(.el-step__title.is-process),
  :deep(.el-step__title.is-wait),
  :deep(.el-step__title.is-error) {
    color: #606266;
  }

  :deep(.el-step__description.is-success),
  :deep(.el-step__description.is-process),
  :deep(.el-step__description.is-wait),
  :deep(.el-step__description.is-error) {
    color: #909399;
  }
}

.progress-steps-empty {
  padding: 24px 0;
  color: #909399;
  font-size: 13px;
  text-align: center;
}
</style>
