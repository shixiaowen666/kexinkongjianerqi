<!--
  标题：         analysisDateRangePicker.vue
  功能：         参与主体分析图表时间范围选择
  说明：         蓝湖稿 220×32；默认最近 3 个月；快捷项：最近一月 / 最近3个月 / 最近一年；
                 开始日期不限制，结束日期最多为开始日期后一年
  当前版本：     1.8
  创建信息：     Created by 郭旭东 on 2026-08-10
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-08-10
  修改内容：      外层增加 wrap，修复 scoped :deep 打不到根节点导致宽度样式未生效
  修改人：        郭旭东
  修改时间：      2026-08-11
  修改内容：      初始化默认区间改为最近 3 个月
  修改人：        郭旭东
  修改时间：      2026-08-11
  修改内容：      开始日期不限制；结束日期最多选到开始日期后一年
  修改人：        郭旭东
  修改时间：      2026-08-11
  修改内容：      修复 clearable：去掉隐藏清除图标样式，清空后不再强制回填默认区间
  修改人：        郭旭东
  修改时间：      2026-08-11
  修改内容：      清空区间时不触发 change，避免立刻调接口
  修改人：        郭旭东
  修改时间：      2026-08-21
  修改内容：      最近一年改为「当前月往前 11 个月的 1 号」至今天（如 8/21→去年9/1～8/21）
-->
<template>
  <div class="analysis-date-range-wrap">
    <el-date-picker
      v-model="innerRange"
      class="analysis-date-range"
      type="daterange"
      unlink-panels
      value-format="YYYY-MM-DD"
      range-separator="-"
      start-placeholder="开始日期"
      end-placeholder="结束日期"
      :shortcuts="dateShortcuts"
      :disabled-date="disabledDate"
      clearable
      @calendar-change="handleCalendarChange"
      @visible-change="handleVisibleChange"
      @change="handleRangeChange"
    />
  </div>
</template>

<script lang="ts" setup name="AnalysisDateRangePicker">
import { onMounted, ref, watch } from 'vue';

export interface AnalysisDateRangeValue {
  startDate: string;
  endDate: string;
}

const props = defineProps<{
  /** 外部受控：起止日期 YYYY-MM-DD */
  modelValue?: [string, string] | null;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: [string, string] | null): void;
  (e: 'change', value: AnalysisDateRangeValue): void;
}>();

/** 区间选择过程中已点中的第一个日期（用于限制跨度 ≤ 1 年） */
const pickingDate = ref<Date | null>(null);

/** 格式化为 YYYY-MM-DD */
const formatDate = (date: Date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

/** 归一到当天 0 点 */
const startOfDay = (date: Date) => {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
};

/** 相对基准日期增减年 */
const addYears = (date: Date, years: number) => {
  const next = new Date(date);
  next.setFullYear(next.getFullYear() + years);
  return next;
};

/** 今天 0 点 */
const getToday = () => startOfDay(new Date());

/** 相对今天往前推 N 个月的区间（含今天），如今天 2026-08-11 → 最近一月为 2026-07-11 ~ 2026-08-11 */
const buildMonthRange = (months: number): [Date, Date] => {
  const end = getToday();
  const start = new Date(end);
  start.setMonth(start.getMonth() - months);
  return [start, end];
};

/**
 * 最近一年：结束日为今天，开始日为「当前月份往前 11 个月」的 1 号
 * 例：2026-08-21 → 2025-09-01 ~ 2026-08-21；2026-08-01 → 2025-09-01 ~ 2026-08-01
 */
const buildLastYearRange = (): [Date, Date] => {
  const end = getToday();
  const start = new Date(end.getFullYear(), end.getMonth() - 11, 1);
  return [startOfDay(start), end];
};

/** 默认最近 3 个月 */
const defaultRange = (): [string, string] => {
  const [start, end] = buildMonthRange(3);
  return [formatDate(start), formatDate(end)];
};

const innerRange = ref<[string, string] | null>(props.modelValue?.length === 2 ? [...props.modelValue] : defaultRange());

watch(
  () => props.modelValue,
  (value) => {
    if (value?.length === 2) {
      innerRange.value = [...value];
      return;
    }
    if (value === null) {
      innerRange.value = null;
    }
  }
);

/**
 * 禁用规则：开始日期不限制；
 * 已选开始日期后，结束日期须 ≥ 开始日，且 ≤ 开始日 + 1 年
 * （如开始 2025-07-11，结束最多到 2026-07-11）
 */
const disabledDate = (time: Date) => {
  if (!pickingDate.value) {
    return false;
  }

  const current = startOfDay(time).getTime();
  const start = startOfDay(pickingDate.value).getTime();
  const maxEnd = addYears(pickingDate.value, 1).getTime();
  return current < start || current > maxEnd;
};

/** 选中开始日期时记录，用于限制结束日期 */
const handleCalendarChange = (dates: [Date, Date | null] | null) => {
  if (dates?.[0] && !dates[1]) {
    pickingDate.value = startOfDay(dates[0]);
    return;
  }
  pickingDate.value = null;
};

/** 面板关闭时清空选中过程态 */
const handleVisibleChange = (visible: boolean) => {
  if (!visible) {
    pickingDate.value = null;
  }
};

/** 左侧快捷项：最近一月 / 最近3个月 / 最近一年 */
const dateShortcuts = [
  {
    text: '最近一月',
    value: () => buildMonthRange(1)
  },
  {
    text: '最近3个月',
    value: () => buildMonthRange(3)
  },
  {
    text: '最近一年',
    value: () => buildLastYearRange()
  }
];

const emitChange = (range: [string, string]) => {
  emit('update:modelValue', range);
  emit('change', {
    startDate: range[0],
    endDate: range[1]
  });
};

/** 将字符串区间规范到合法范围：结束日期最多为开始日期后一年 */
const normalizeRange = (startStr: string, endStr: string): [string, string] => {
  let start = startOfDay(new Date(startStr.replace(/-/g, '/')));
  let end = startOfDay(new Date(endStr.replace(/-/g, '/')));

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return defaultRange();
  }

  if (start.getTime() > end.getTime()) {
    const tmp = start;
    start = end;
    end = tmp;
  }

  const maxEnd = addYears(start, 1);
  if (end.getTime() > maxEnd.getTime()) {
    end = maxEnd;
  }

  return [formatDate(start), formatDate(end)];
};

const handleRangeChange = (value: [string, string] | null) => {
  pickingDate.value = null;
  // 清空：只清值，不发 change，避免父级立刻请求接口
  if (!value || value.length !== 2 || !value[0] || !value[1]) {
    innerRange.value = null;
    emit('update:modelValue', null);
    return;
  }
  const normalized = normalizeRange(value[0], value[1]);
  innerRange.value = normalized;
  emitChange(normalized);
};

/** 挂载后再同步默认区间，确保父级已绑定 change 监听 */
onMounted(() => {
  if (innerRange.value) {
    emitChange(innerRange.value);
  }
});
</script>

<style lang="scss" scoped>
/**
 * 必须包一层 wrap：组件根若直接是 el-date-picker，
 * scoped 的 :deep(.analysis-date-range) 会变成「后代选择器」，打不到同层根节点。
 */
.analysis-date-range-wrap {
  display: inline-flex;
  flex: 0 0 220px;
  flex-shrink: 0;
  width: 220px;
  max-width: 220px;
  vertical-align: middle;

  /* 蓝湖：日期选择/区间选择/Normal 220×32，底 #F7F8FA，分隔符 → */
  :deep(.el-date-editor.analysis-date-range),
  :deep(.el-date-editor) {
    width: 220px !important;
    max-width: 220px !important;
    height: 32px !important;
    min-height: 32px !important;
    padding: 0 8px;
    box-sizing: border-box;
    background: #f7f8fa !important;
    box-shadow: none !important;
    --el-date-editor-width: 220px !important;
    --el-date-editor-daterange-width: 220px !important;
    --el-date-editor-datetimerange-width: 220px !important;
  }

  :deep(.el-range-separator) {
    width: auto !important;
    flex: 0 0 auto !important;
    padding: 0 2px;
    color: #666;
    font-size: 12px;
    line-height: 22px;
  }

  :deep(.el-range-input) {
    flex: 1 1 auto;
    width: auto !important;
    min-width: 0;
    height: 22px;
    line-height: 22px;
    color: #404040;
    font-size: 12px;
  }

  :deep(.el-range-input::placeholder) {
    color: #999;
  }

  :deep(.el-range__icon) {
    flex-shrink: 0;
    width: 16px;
    color: #177fff;
    font-size: 14px;
  }
}
</style>
