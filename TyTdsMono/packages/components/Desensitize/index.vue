<!--
  标题：      Desensitize/index.vue
  功能：      敏感信息脱敏展示（手机号 / 身份证号）
  说明：      列表场景始终脱敏；详情场景默认脱敏，右侧点击图标可切换明文/脱敏
              手机号保留前3位 + **** + 后4位（176****1111）
              身份证号保留前6位 + ******** + 后4位（152333********9999，对应 18 位标准身份证）
              切换图标使用 @element-plus/icons-vue 的 View / Hide，monorepo 公共组件
  当前版本：   1.1
  开发信息：   Created by 沈鑫 2026-10-13
  修改记录：
    -  2026-10-13：v1.1 图标改用 <el-icon><View /></el-icon>、<el-icon><Hide /></el-icon>
-->
<template>
  <span class="desensitize" :class="rootClass">
    <span v-if="!hasValue" class="desensitize__empty">{{ emptyText }}</span>
    <template v-else>
      <span class="desensitize__text" :class="{ 'is-masked': !showPlain }">{{ displayText }}</span>
      <el-button
        v-if="isDetail"
        link
        type="primary"
        class="desensitize__toggle"
        :title="toggleTitle"
        :aria-label="toggleTitle"
        :aria-pressed="showPlain"
        @click="handleToggle"
      >
        <!-- 脱敏态：闭眼图标，提示「点击查看明文」 -->
        <el-icon v-if="!showPlain" class="desensitize__icon" :size="iconSize">
          <Hide />
        </el-icon>
        <!-- 明文态：睁眼图标，提示「点击收起」 -->
        <el-icon v-else class="desensitize__icon" :size="iconSize">
          <View />
        </el-icon>
      </el-button>
    </template>
  </span>
</template>

<script lang="ts" setup name="Desensitize">
import { computed, ref, watch } from 'vue'
import { ElButton, ElIcon } from 'element-plus'
import { View, Hide } from '@element-plus/icons-vue'
import type { DesensitizeProps, DesensitizeScene, DesensitizeType } from './types'

const props = withDefaults(defineProps<DesensitizeProps>(), {
  value: '',
  scene: 'detail',
  defaultVisible: false,
  emptyText: '--',
  iconSize: 16
})

const emit = defineEmits<{
  /** 仅在详情场景下，明文/脱敏切换时触发；参数为切换后的可见态 */
  change: [visible: boolean]
}>()

defineOptions({
  components: {
    ElButton,
    ElIcon,
    View,
    Hide
  }
})

/** 详情场景才允许切换明文 */
const isDetail = computed<boolean>(() => props.scene === 'detail')

/**
 * 内部可见态：列表场景下始终为 false；详情场景下默认等于 defaultVisible
 * 用户主动切换 / 通过 ref.show() / ref.hide() 改变后不会自动重置
 */
const internalVisible = ref<boolean>(props.defaultVisible)

// 外部 defaultVisible 变化时同步（如父组件异步回填数据后想默认展开）
watch(
  () => props.defaultVisible,
  val => {
    internalVisible.value = val
  }
)

/** 是否存在有效字符串（用于渲染占位） */
const hasValue = computed<boolean>(() => {
  const raw = props.value
  return typeof raw === 'string' && raw.trim().length > 0
})

/** 列表场景始终脱敏；详情场景由内部状态决定 */
const showPlain = computed<boolean>(() => isDetail.value && internalVisible.value)

const rootClass = computed(() => ({
  'is-detail': isDetail.value,
  'is-list': !isDetail.value,
  'is-revealed': showPlain.value
}))

const toggleTitle = computed<string>(() => (showPlain.value ? '隐藏敏感信息' : '查看敏感信息'))

/**
 * 脱敏规则：
 * - phone：保留前3 + **** + 后4，长度非 11 时兜底为「首1位 + * + 末1位」
 * - idCard：保留前6 + ******** + 后4，长度非 18 时兜底为「首1位 + * + 末1位」
 *
 * 注：身份证号的「年月日隐藏」即对应固定前6位 + 中间 8 位 * + 后 4 位（恰好为 18 位）
 */
const maskedText = computed<string>(() => {
  const raw = (props.value ?? '').toString()
  return maskValue(raw, props.type)
})

const displayText = computed<string>(() =>
  showPlain.value ? (props.value ?? '') : maskedText.value
)

function maskValue(value: string, type: DesensitizeType): string {
  if (!value) return ''
  if (type === 'phone') {
    if (value.length === 11) {
      return `${value.slice(0, 3)}****${value.slice(7)}`
    }
    return fallbackMask(value)
  }
  if (type === 'idCard') {
    if (value.length === 18) {
      return `${value.slice(0, 6)}********${value.slice(14)}`
    }
    return fallbackMask(value)
  }
  return value
}

/**
 * 兜底脱敏：长度 >= 2 时保留首尾各 1 位，中间全部 *；
 * 长度 <= 1 时全部 *，避免出现「单字符 + 空中间」破坏阅读。
 */
function fallbackMask(value: string): string {
  if (value.length <= 1) return '*'
  return `${value[0]}${'*'.repeat(value.length - 2)}${value[value.length - 1]}`
}

function handleToggle(): void {
  if (!isDetail.value) return
  internalVisible.value = !internalVisible.value
  emit('change', internalVisible.value)
}

defineExpose({
  /** 当前是否展示明文 */
  isVisible: computed<boolean>(() => showPlain.value),
  /** 切换明文/脱敏显示（仅详情场景生效） */
  toggle: handleToggle,
  /** 主动展开为明文（仅详情场景生效；已展开时为 no-op） */
  show(): void {
    if (!isDetail.value || internalVisible.value) return
    handleToggle()
  },
  /** 主动收起为脱敏（仅详情场景生效；已收起时为 no-op） */
  hide(): void {
    if (!isDetail.value || !internalVisible.value) return
    handleToggle()
  }
})

/** 保留类型引用，便于 IDE 跳转与后续扩展 */
const _scene: DesensitizeScene = props.scene
void _scene
</script>

<style lang="scss" scoped>
.desensitize {
  display: inline-flex;
  align-items: center;
  vertical-align: baseline;
  font-size: inherit;
  color: inherit;
  line-height: inherit;
  white-space: nowrap;
}

.desensitize__empty {
  color: #909399;
}

.desensitize__text {
  font-variant-numeric: tabular-nums;
  user-select: text;

  &.is-masked {
    /* 脱敏态禁止选择明文，避免被误复制 */
    user-select: none;
    -webkit-user-select: none;
  }
}

.desensitize__toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0 0 0 4px;
  margin-left: 2px;
  height: auto !important;
  min-height: 0 !important;
  line-height: 1;
  cursor: pointer;
  vertical-align: baseline;
}

.desensitize__icon {
  display: inline-flex;
  flex: none;
  color: var(--el-color-primary);
  transition: color 0.15s ease;
}

.desensitize__toggle:hover .desensitize__icon,
.desensitize__toggle:focus-visible .desensitize__icon {
  color: var(--el-color-primary-light-3);
}
</style>
