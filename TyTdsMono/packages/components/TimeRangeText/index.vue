<!--
  标题：         index.vue
  功能：         时间范围统一展示组件（全系统通用）
  说明：         展示固定为 YYYY-MM-DD ~ YYYY-MM-DD；鼠标移入弹 el-tooltip 展示完整
                时间（分隔符与展示一致，用 " ~ "）：原始值带时分秒时 tip 显示原始完整值；
                纯日期（无时分秒）tip 自动补齐时间——start 侧拼 00:00:00、end 侧拼 23:59:59；
                "长期"等非日期文案原样展示不格式化；双侧均为非日期文案时不弹 tip；
                单侧有值时只展示有值一侧；双侧为空展示 placeholder。
                入参为 start / end 两个独立属性，monorepo 公共组件，
                各系统通过 import { TimeRangeText } from '@trustspace/components' 使用。
  当前版本：     1.1
  创建人：       沈鑫
  创建信息：     Created on 2026-11-09
  修改记录：
  修改人：       沈鑫
    -  2026-11-09：创建：时间范围展示组件（格式化拼接 + el-tooltip 惰性展示完整时间）
    -  2026-11-13：纯日期也弹 tip，tip 内 start 侧拼 00:00:00、end 侧拼 23:59:59；双侧均为非日期文案时不弹 tip
-->
<template>
  <!-- 日期型时间范围用 el-tooltip 惰性展示完整时间（纯日期自动补齐 00:00:00 / 23:59:59）；双侧均为非日期文案时 tooltip disabled，不产生额外渲染 -->
  <el-tooltip :content="tipText" :disabled="!tipEnabled" placement="top">
    <span class="time-range-text">{{ displayText }}</span>
  </el-tooltip>
</template>

<script lang="ts" setup name="TimeRangeText">
import { computed } from 'vue'
import { ElTooltip } from 'element-plus'
import type { TimeRangeTextProps } from './types'

defineOptions({
  components: {
    ElTooltip
  }
})

const props = withDefaults(defineProps<TimeRangeTextProps>(), {
  start: '',
  end: '',
  placeholder: '-'
})

/** 展示与 tip 统一使用的范围分隔符 */
const SEPARATOR = ' ~ '

/**
 * 判断值是否为日期型字符串（以 YYYY-MM-DD / YYYY/MM/DD 开头）
 * 非 null/undefined 且匹配开头即为日期型，其余（"长期"等）视为普通文案
 */
function isDateLike(value: string): boolean {
  return /^\d{4}[-/]\d{1,2}[-/]\d{1,2}/.test(value)
}

/** 日期部分归一化为 YYYY-MM-DD（截取前 10 位，并将 / 统一为 -） */
function toDatePart(value: string): string {
  return value.slice(0, 10).replace(/\//g, '-')
}

/** 原始值是否带时分秒（日期型且长度超过 10，如 "2023-09-08 00:00:00"） */
function hasTimePart(value: string): boolean {
  return isDateLike(value) && value.length > 10
}

/** 展示侧取值：日期型取归一化日期部分，文案原样；空返回 '' */
function toDisplaySide(value: string): string {
  if (!value) return ''
  return isDateLike(value) ? toDatePart(value) : value
}

/** 去除首尾空白后的原始值 */
const rawStart = computed<string>(() => (props.start ?? '').trim())
const rawEnd = computed<string>(() => (props.end ?? '').trim())

/** 是否至少一侧有值 */
const hasAnyValue = computed<boolean>(() => Boolean(rawStart.value || rawEnd.value))

/**
 * 展示文本：
 * - 双侧有值：`日期(或文案) ~ 日期(或文案)`
 * - 单侧有值：只展示有值一侧（支持"有效期至"类单值场景）
 * - 双侧为空：placeholder
 */
const displayText = computed<string>(() => {
  if (!hasAnyValue.value) return props.placeholder
  const left = toDisplaySide(rawStart.value)
  const right = toDisplaySide(rawEnd.value)
  if (left && right) return `${left}${SEPARATOR}${right}`
  return left || right
})

/** 纯日期补齐的边界时间：start 侧 → 00:00:00，end 侧 → 23:59:59 */
const DAY_START_TIME = '00:00:00'
const DAY_END_TIME = '23:59:59'

/**
 * tooltip 单侧取值：
 * - 空值 → ''
 * - 带时分秒的日期 → 原始完整值
 * - 纯日期（无时分秒）→ 归一化日期 + 补齐边界时间（start 拼 00:00:00，end 拼 23:59:59）
 * - 非日期文案 → 原样
 */
function toTipSide(value: string, defaultTime: string): string {
  if (!value) return ''
  if (!isDateLike(value)) return value
  if (hasTimePart(value)) return value
  return `${toDatePart(value)} ${defaultTime}`
}

/** 任一侧为日期型时启用 tooltip；双侧均为"长期"等非日期文案时 tip 内容与展示一致，无需弹出 */
const tipEnabled = computed<boolean>(
  () => hasAnyValue.value && (isDateLike(rawStart.value) || isDateLike(rawEnd.value))
)

/**
 * tooltip 内容：展示原始完整时间，用 " ~ " 拼接：
 * - 纯日期侧自动补齐 00:00:00（start）/ 23:59:59（end）
 * - 非日期文案侧原样
 */
const tipText = computed<string>(() => {
  const left = toTipSide(rawStart.value, DAY_START_TIME)
  const right = toTipSide(rawEnd.value, DAY_END_TIME)
  if (left && right) return `${left}${SEPARATOR}${right}`
  return left || right
})
</script>

<style lang="scss" scoped>
.time-range-text {
  display: inline;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  cursor: default;
  flex-shrink: 0;
  font-size: inherit;
  color: inherit;
  font-weight: inherit;
  line-height: inherit;
}
</style>
