<!--
  标题：      ProgressSteps/index.vue
  功能：      横向流程步骤条（基于 el-steps 二次封装）
  说明：      按字典 dictValue 查项，节点样式由 listClass 决定；
              展示标题、状态文案、完成时间、驳回原因（超长 tooltip）。
              listClass：default/info 灰描边、primary 蓝、success 绿、warning 橙、danger 红
  当前版本：   2.3
  开发信息：   Created by 郭旭东 2026-07-25
  修改记录：
    - 2026-07-28：拆分 dict / enum 两种样式展示方式
    - 2026-07-30：dict 模式仅按字典 listClass 映射节点样式
    - 2026-07-30：删除 enum 模式，只保留字典方式
    - 2026-07-30：对齐审批进度：statusText / message / 节点与连线样式
-->
<template>
  <div v-if="normalizedSteps.length" class="progress-steps">
    <el-steps :active="activeIndex" align-center finish-status="success" process-status="process">
      <el-step
        v-for="(step, index) in normalizedSteps"
        :key="step.key ?? index"
        :class="[`is-list-${step.listClass}`, { 'is-title-muted': step.listClass === 'default' || step.listClass === 'info' }]"
        :title="step.label"
        :status="step.elStatus"
      >
        <template v-if="step.statusText || step.time || step.message" #description>
          <div class="progress-steps__meta">
            <div v-if="step.statusText" class="progress-steps__status-text">{{ step.statusText }}</div>
            <div v-if="step.time" class="progress-steps__time">{{ step.time }}</div>
            <el-tooltip v-if="step.message" :content="step.message" placement="top" :disabled="!messageOverflowMap[index]" :show-after="300">
              <div class="progress-steps__message" @mouseenter="checkMessageOverflow(index, $event)">
                {{ step.message }}
              </div>
            </el-tooltip>
          </div>
        </template>
      </el-step>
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

/** 驳回原因超过可视高度时才启用 tooltip */
const messageOverflowMap = ref<Record<number, boolean>>({});

const checkMessageOverflow = (index: number, event: MouseEvent) => {
  const el = event.currentTarget as HTMLElement | null;
  if (!el) return;
  messageOverflowMap.value = {
    ...messageOverflowMap.value,
    [index]: el.scrollHeight > el.clientHeight
  };
};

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
  statusText: string;
  message: string;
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
      statusText: step.statusText || '',
      message: step.message || '',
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
  width: 100%;
  max-width: 100%;
  min-width: 0;
  padding: 20px 40px 30px;
  margin-bottom: 10px;
  box-sizing: border-box;

  :deep(.el-steps) {
    width: 100%;
  }

  /* 节点与下方文案拉开间距 */
  :deep(.el-step__main) {
    margin-top: 10px;
  }

  :deep(.el-step__title) {
    font-size: 14px;
    line-height: 22px;
    color: #303133;
    font-weight: 400;
    word-break: break-word;
  }

  :deep(.el-step.is-title-muted .el-step__title) {
    color: #909399;
  }

  :deep(.el-step__description) {
    margin-top: 4px;
    padding-left: 8%;
    padding-right: 8%;
  }

  :deep(.el-step__icon) {
    width: 32px;
    height: 32px;
    font-size: 14px;
    font-weight: 600;
  }

  /* 连接线与圆点留出间距；已完成连线用品牌蓝 */
  :deep(.el-step.is-center .el-step__line) {
    left: calc(50% + 48px);
    right: calc(-50% + 48px);
  }

  :deep(.el-step__line) {
    height: 2px;
    top: 15px;
    background-color: #dcdfe6;
  }

  :deep(.el-step.is-success .el-step__line) {
    background-color: #177fff;
    border-color: #177fff;
  }

  /*
   * Element Plus 用 line-inner 的 border 画进度；宽度为 0 时仍会留下 1px 色块。
   * 本组件已用 .el-step__line 背景色表示连线，隐藏 inner 避免左侧色点污染。
   */
  :deep(.el-step__line-inner) {
    display: none;
  }

  /* success：绿底白勾（对齐审批进度） */
  :deep(.el-step.is-list-success .el-step__head) {
    color: #52c41a;
    border-color: #52c41a;

    .el-step__icon {
      background: #52c41a;
      border-color: #52c41a;
      color: #fff;
    }
  }

  /* primary：品牌蓝底白数字 */
  :deep(.el-step.is-list-primary .el-step__head) {
    color: #177fff;
    border-color: #177fff;

    .el-step__icon {
      background: #177fff;
      border-color: #177fff;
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

  /* default / info：白底灰描边（对齐 pending） */
  :deep(.el-step.is-list-default .el-step__head),
  :deep(.el-step.is-list-info .el-step__head) {
    color: #909399;
    border-color: #dcdfe6;

    .el-step__icon {
      background: #fff;
      border: 2px solid #dcdfe6;
      color: #909399;
    }
  }

  :deep(.el-step__icon-inner) {
    font-weight: 600;
  }

  :deep(.el-step__title.is-success),
  :deep(.el-step__title.is-process),
  :deep(.el-step__title.is-wait),
  :deep(.el-step__title.is-error) {
    color: inherit;
  }

  :deep(.el-step__description.is-success),
  :deep(.el-step__description.is-process),
  :deep(.el-step__description.is-wait),
  :deep(.el-step__description.is-error) {
    color: #909399;
  }
}

.progress-steps__meta {
  width: 100%;
  text-align: center;
  word-break: break-word;
}

.progress-steps__status-text,
.progress-steps__time {
  color: #909399;
  font-size: 12px;
  line-height: 20px;
}

.progress-steps__message {
  display: -webkit-box;
  width: 100%;
  overflow: hidden;
  color: #303133;
  font-size: 12px;
  line-height: 20px;
  text-overflow: ellipsis;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  line-clamp: 3;
  cursor: default;
}

:deep(.el-tooltip__trigger) {
  display: block;
  width: 100%;
}

.progress-steps-empty {
  padding: 24px 0;
  color: #909399;
  font-size: 13px;
  text-align: center;
}

@media (max-width: 960px) {
  .progress-steps {
    padding: 16px 16px 24px;

    :deep(.el-step__title) {
      font-size: 13px;
      line-height: 20px;
    }
  }

  .progress-steps__status-text,
  .progress-steps__time,
  .progress-steps__message {
    font-size: 11px;
    line-height: 18px;
  }
}

@media (max-width: 640px) {
  .progress-steps {
    :deep(.el-step__title) {
      font-size: 12px;
      line-height: 18px;
    }

    :deep(.el-step__icon) {
      width: 28px;
      height: 28px;
      font-size: 12px;
    }

    :deep(.el-step__line) {
      top: 13px;
    }
  }
}
</style>
