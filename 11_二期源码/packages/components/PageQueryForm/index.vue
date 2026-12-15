<!--
  标题：      PageQueryForm/index.vue
  功能：      列表页查询表单封装组件
  说明：      支持配置化字段、固定列宽多列布局、表单校验、header/actions 插槽；字段数 >= 4 时支持收起/展开；查询条件 session 缓存；monorepo 公共组件
  当前版本：   1.6
  开发信息：   Created by 郭旭东 2026-06-24
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-08-06
  修改内容：      新增收起/展开：控件数 <=3 不展示；>=4 可收起，收起时查询/重置/展开落在首行最右侧
                  末行表单项 margin-bottom 置 0，控件距卡片底边仅保留 form 16px 内边距
  修改时间：      2026-08-10
  修改内容：      保留 span=8 / xl=6 的 3、4 列响应式；仅钳制过窄 span，控件固定 220px
  修改时间：      2026-08-11
  修改内容：      弃用 el-row/el-col 栅格；改为 flex + 容器查询（默认一行 3、宽屏一行 4），控件上限 220px
                  仅收起态将查询/重置/展开固定首行右侧；展开后仍跟随末行字段
  修改时间：      2026-08-13
  修改内容：      恢复 label/控件固定宽度；按查询区宽度自动决定收起态展示 3 或 2 个表单项
                  label 与控件按 32px 行高垂直居中；label 右对齐固定宽，保证控件左缘对齐
                  展开态固定 label/控件宽度，按容器宽度自然换行，不再四等分压缩
                  展开态宽屏优先一行 4 列；列宽不低于 label+控件，放不下再换行且不压缩
  修改时间：      2026-08-14
  修改内容：      收起态用 space-between 把剩余宽度均分到表单项与操作区之间
                  展开态同样用间距铺满剩余宽度，不再按 4 列 max-width 在右侧留空
                  查询/重置/收起操作区固定为与 form-item 相同宽度
                  展开态改为 grid 共用列轨道，避免 flex 换行后两行间距各自计算导致错位
                  抽离至 packages/components，三端共用
                  展开/收起图标改为 icons 目录 SVG 文件（?raw 引用）
                  展开态一行最多 4 列，宽屏也不再因 auto-fill 超出 4 列
  修改时间：      2026-09-15
  修改内容：      查询条件 sessionStorage 缓存：进页回填、改条件/查询写入、仅点重置清除
                  缓存前缀抽至 queryCache.ts，供路由守卫切菜单清理复用
                  展开/收起状态一并缓存（同 key 内 __expanded），重置与切菜单时清除
                  点「重置」仅清查询条件，不重置展开/收起状态
                  分页 pageNum/pageSize 一并缓存（即使未配置在 fields 中）
  修改时间：      2026-09-17
  修改内容：      控件/按钮统一 32px 高，表单内边距 16px，收起态整体高度 64px（16+32+16）
                  尺寸仅在组件内用 .page-query-form 覆盖，不改各应用全局样式
  修改时间：      2026-10-16
  修改内容：      查询标签左对齐，宽度随文字收缩，短标签紧挨控件；不超过页面配置的 label-width
-->
<template>
  <component :is="rootTag" v-bind="rootBind">
    <div v-if="$slots.header" class="query-form-header">
      <slot name="header" />
    </div>
    <el-form
      ref="queryFormRef"
      :model="model"
      :rules="rules"
      :disabled="disabled"
      :inline="inline"
      :label-width="labelWidth"
      :label-position="labelPosition"
      :size="size"
      :hide-required-asterisk="hideRequiredAsterisk"
      :status-icon="statusIcon"
      :scroll-to-error="scrollToError"
      class="query-form"
    >
      <div
        v-if="fields?.length"
        ref="formBodyRef"
        class="query-form-body"
        :class="isActionsOnFirstRow ? 'is-actions-first-row' : 'is-actions-last-row'"
        :style="formBodyStyle"
      >
        <div class="query-fields-main">
          <div v-for="field in displayFields" :key="field.prop" class="query-field">
            <el-form-item
              :label="field.label"
              :prop="getFieldProp(field)"
              :rules="field.rules"
              :required="field.required"
            >
              <slot
                v-if="$slots[getFieldSlotName(field)]"
                :name="getFieldSlotName(field)"
                :field="field"
                :model="model"
              />
              <el-input
                v-else-if="getFieldType(field) === 'input'"
                v-model="model[field.prop]"
                class="query-item-width"
                :clearable="field.clearable ?? true"
                :placeholder="field.placeholder ?? '请输入'"
                v-bind="field.componentProps"
              />
              <el-input
                v-else-if="getFieldType(field) === 'textarea'"
                v-model="model[field.prop]"
                type="textarea"
                class="query-item-width"
                :clearable="field.clearable ?? true"
                :placeholder="field.placeholder ?? '请输入'"
                v-bind="field.componentProps"
              />
              <el-select
                v-else-if="getFieldType(field) === 'select'"
                v-model="model[field.prop]"
                class="query-item-width"
                :clearable="field.clearable ?? true"
                :placeholder="field.placeholder ?? '全部'"
                v-bind="field.componentProps"
              >
                <el-option
                  v-for="item in normalizeOptions(field.options)"
                  :key="String(item.value)"
                  :label="item.label"
                  :value="item.value"
                />
              </el-select>
              <el-date-picker
                v-else-if="isDateField(field)"
                v-model="model[field.prop]"
                :type="getDatePickerType(field)"
                :class="['query-date-picker', field.componentProps?.class]"
                :clearable="field.clearable ?? true"
                :placeholder="field.placeholder"
                :range-separator="field.rangeSeparator ?? '-'"
                :start-placeholder="field.startPlaceholder ?? '开始时间'"
                :end-placeholder="field.endPlaceholder ?? '结束时间'"
                :value-format="field.valueFormat"
                :format="field.format"
                v-bind="getDateComponentProps(field)"
              />
              <el-cascader
                v-else-if="getFieldType(field) === 'cascader'"
                v-model="model[field.prop]"
                class="query-item-width"
                :options="getCascaderOptions(field)"
                :clearable="field.clearable ?? true"
                :placeholder="field.placeholder ?? '请选择'"
                v-bind="getCascaderComponentProps(field)"
              />
            </el-form-item>
          </div>
        </div>

        <div v-if="showActionButtons && shouldInlineActions" class="page-actions-wrap">
          <el-form-item label-width="0" class="page-actions">
            <slot name="actions">
              <el-button
                v-if="showPrimary"
                type="primary"
                icon="Search"
                :loading="loading"
                @click="handlePrimaryAction"
                >{{ searchText }}</el-button
              >
              <el-button
                v-if="showReset"
                :type="resetButtonType === 'primary' ? 'primary' : undefined"
                icon="Refresh"
                plain
                @click="handleReset"
              >
                {{ resetText }}
              </el-button>
            </slot>
            <el-button
              v-if="canCollapse"
              link
              type="primary"
              class="query-collapse-toggle"
              @click="handleToggleCollapse"
            >
              {{ isExpanded ? '收起' : '展开' }}
              <span
                class="query-collapse-toggle__icon"
                v-html="isExpanded ? arrowUpSvg : arrowDownSvg"
              />
            </el-button>
          </el-form-item>
        </div>
      </div>

      <slot v-if="!fields?.length" />

      <div
        v-if="showActionButtons && !shouldInlineActions"
        class="page-actions-wrap page-actions-wrap--block"
      >
        <el-form-item label-width="0" class="page-actions">
          <slot name="actions">
            <el-button
              v-if="showPrimary"
              type="primary"
              icon="Search"
              :loading="loading"
              @click="handlePrimaryAction"
              >{{ searchText }}</el-button
            >
            <el-button
              v-if="showReset"
              :type="resetButtonType === 'primary' ? 'primary' : undefined"
              icon="Refresh"
              plain
              @click="handleReset"
            >
              {{ resetText }}
            </el-button>
          </slot>
          <el-button
            v-if="canCollapse"
            link
            type="primary"
            class="query-collapse-toggle"
            @click="handleToggleCollapse"
          >
            {{ isExpanded ? '收起' : '展开' }}
            <span
              class="query-collapse-toggle__icon"
              v-html="isExpanded ? arrowUpSvg : arrowDownSvg"
            />
          </el-button>
        </el-form-item>
      </div>
    </el-form>
  </component>
</template>

<script lang="ts" setup name="PageQueryForm">
import {
  computed,
  getCurrentInstance,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch
} from 'vue'
import {
  ElButton,
  ElCard,
  ElCascader,
  ElDatePicker,
  ElForm,
  ElFormItem,
  ElInput,
  ElOption,
  ElSelect
} from 'element-plus'
import type { FormInstance, FormItemProp } from 'element-plus'
import type {
  PageQueryCascaderOption,
  PageQueryFieldConfig,
  PageQueryFormOption,
  PageQueryFormProps,
  PageQueryFormValidateCallback
} from './types'
import arrowUpSvg from './icons/arrow-up.svg?raw'
import arrowDownSvg from './icons/arrow-down.svg?raw'
import { buildPageQueryCacheStorageKey, QUERY_CACHE_EXPANDED_KEY } from './queryCache'

defineOptions({
  name: 'PageQueryForm',
  components: {
    ElButton,
    ElCard,
    ElCascader,
    ElDatePicker,
    ElForm,
    ElFormItem,
    ElInput,
    ElOption,
    ElSelect
  }
})

/** 启用收起/展开的最小控件数 */
const COLLAPSE_FIELD_THRESHOLD = 4
/** 收起时默认首行展示控件数（预留最右侧给操作按钮） */
const DEFAULT_COLLAPSED_FIELD_COUNT = 3
/** 展开态一行最多列数（含操作区占位列） */
const MAX_COLUMNS_PER_ROW = 4
/** 控件固定宽度 */
const CONTROL_FIXED_WIDTH = 220
/** 默认一并缓存的分页字段（通常不在 fields 配置中，需显式纳入） */
const DEFAULT_QUERY_CACHE_PAGINATION_KEYS = ['pageNum', 'pageSize']
/** 查询条件写入防抖毫秒 */
const QUERY_CACHE_SAVE_DEBOUNCE_MS = 300

const props = withDefaults(defineProps<PageQueryFormProps>(), {
  loading: false,
  disabled: false,
  inline: false,
  labelWidth: '140px',
  /** 右对齐：短标签贴控件，各列表单项控件左缘对齐 */
  labelPosition: 'right',
  size: 'default',
  hideRequiredAsterisk: false,
  statusIcon: false,
  scrollToError: false,
  useCard: true,
  gutter: 20,
  showActions: true,
  showPrimary: true,
  showReset: true,
  actionsInline: false,
  actionsColSpan: 6,
  searchText: '查询',
  resetText: '重置',
  resetButtonType: 'default',
  inputBackground: '#f7f8fc',
  validateBeforeSubmit: false,
  resetFieldsOnReset: true,
  clearValidateOnReset: true,
  enableCollapse: true,
  defaultExpanded: false,
  collapsedFieldCount: DEFAULT_COLLAPSED_FIELD_COUNT,
  enableQueryCache: true,
  queryCacheExclude: () => []
})

const emit = defineEmits<{
  search: []
  submit: []
  reset: []
  'collapse-change': [expanded: boolean]
}>()

const queryFormRef = ref<FormInstance>()
const formBodyRef = ref<HTMLElement | null>(null)
const isExpanded = ref(props.defaultExpanded)
/** 收起态首行可展示的表单项数：宽够 3，不够 2 */
const collapsedColumns = ref(DEFAULT_COLLAPSED_FIELD_COUNT)
/** 展开态实际列数：按容器宽度计算，上限 MAX_COLUMNS_PER_ROW */
const expandedColumns = ref(MAX_COLUMNS_PER_ROW)
/** 回填缓存时跳过写入，避免立刻覆盖 session */
let isRestoringQueryCache = false
/** 是否已从缓存恢复过展开态（避免 canCollapse watch 覆盖） */
let hasRestoredExpandedFromCache = false
/** 查询条件写入防抖定时器 */
let queryCacheSaveTimer: ReturnType<typeof setTimeout> | null = null
/** setup 期实例，用于无硬依赖读取 $route.path */
const componentInstance = getCurrentInstance()

let resizeObserver: ResizeObserver | null = null

/**
 * 解析默认缓存 key：优先路由 path，否则 location.pathname
 */
const resolveDefaultQueryCacheKey = () => {
  const proxy = componentInstance?.proxy as { $route?: { path?: string } } | null
  const routePath = proxy?.$route?.path
  if (typeof routePath === 'string' && routePath) return routePath
  if (typeof window !== 'undefined' && window.location?.pathname) {
    return window.location.pathname
  }
  return 'default'
}

/** sessionStorage 完整 key */
const queryCacheStorageKey = computed(() => {
  const custom = props.queryCacheKey?.trim()
  const key = custom || resolveDefaultQueryCacheKey()
  return buildPageQueryCacheStorageKey(key)
})

/** 参与缓存的字段名：fields.prop + 默认分页字段，再扣除 queryCacheExclude */
const queryCacheFieldProps = computed(() => {
  const exclude = new Set([...(props.queryCacheExclude ?? []), QUERY_CACHE_EXPANDED_KEY])
  const fromFields = (props.fields ?? [])
    .map(field => field.prop)
    .filter((prop): prop is string => typeof prop === 'string' && prop.length > 0 && !exclude.has(prop))
  const paginationKeys = DEFAULT_QUERY_CACHE_PAGINATION_KEYS.filter(key => !exclude.has(key))
  return Array.from(new Set([...fromFields, ...paginationKeys]))
})

/** 从 model 抽取可缓存的查询条件（含展开态） */
const pickQueryCachePayload = (): Record<string, unknown> => {
  const payload: Record<string, unknown> = {}
  const model = props.model
  if (model) {
    for (const prop of queryCacheFieldProps.value) {
      if (Object.prototype.hasOwnProperty.call(model, prop)) {
        payload[prop] = model[prop]
      }
    }
  }
  payload[QUERY_CACHE_EXPANDED_KEY] = isExpanded.value
  return payload
}

/** 读取 session 中的查询条件 */
const readQueryCache = (): Record<string, unknown> | null => {
  if (typeof sessionStorage === 'undefined') return null
  try {
    const raw = sessionStorage.getItem(queryCacheStorageKey.value)
    if (raw == null || raw === '') return null
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null
    return parsed as Record<string, unknown>
  } catch {
    return null
  }
}

/** 写入 session 查询条件与展开态 */
const writeQueryCache = () => {
  if (!props.enableQueryCache || isRestoringQueryCache) return
  if (typeof sessionStorage === 'undefined') return
  try {
    sessionStorage.setItem(queryCacheStorageKey.value, JSON.stringify(pickQueryCachePayload()))
  } catch {
    // 配额或隐私模式失败时静默忽略
  }
}

/** 清除 session 查询条件 */
const clearQueryCache = () => {
  if (typeof sessionStorage === 'undefined') return
  try {
    sessionStorage.removeItem(queryCacheStorageKey.value)
  } catch {
    // ignore
  }
}

/** 防抖写入查询条件 */
const scheduleWriteQueryCache = () => {
  if (!props.enableQueryCache || isRestoringQueryCache) return
  if (queryCacheSaveTimer != null) {
    clearTimeout(queryCacheSaveTimer)
  }
  queryCacheSaveTimer = setTimeout(() => {
    queryCacheSaveTimer = null
    writeQueryCache()
  }, QUERY_CACHE_SAVE_DEBOUNCE_MS)
}

/** 进页回填缓存到 model / 展开态（在 form 挂载后执行，避免 resetFields 把缓存值当成初始值） */
const restoreQueryCache = () => {
  if (!props.enableQueryCache) return
  const cached = readQueryCache()
  if (!cached) return
  isRestoringQueryCache = true
  try {
    for (const prop of queryCacheFieldProps.value) {
      if (Object.prototype.hasOwnProperty.call(cached, prop)) {
        props.model[prop] = cached[prop]
      }
    }
    const expandedCached = cached[QUERY_CACHE_EXPANDED_KEY]
    if (typeof expandedCached === 'boolean') {
      isExpanded.value = expandedCached
      hasRestoredExpandedFromCache = true
    }
  } finally {
    isRestoringQueryCache = false
  }
}

onMounted(async () => {
  restoreQueryCache()
  await nextTick()
  updateLayoutColumns()
  if (typeof ResizeObserver === 'undefined') return
  resizeObserver = new ResizeObserver(() => {
    updateLayoutColumns()
  })
  if (formBodyRef.value) {
    resizeObserver.observe(formBodyRef.value)
  }
})

watch(
  () => props.model,
  () => {
    scheduleWriteQueryCache()
  },
  { deep: true }
)

const rootTag = computed(() => (props.useCard ? ElCard : 'div'))
const rootBind = computed(() =>
  props.useCard
    ? { class: 'query-card page-query-form', shadow: 'never' }
    : { class: 'page-query-form-plain page-query-form' }
)

/** 解析 labelWidth 为像素数值 */
const parseLabelWidthPx = (value: string | number | undefined) => {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string') {
    const n = Number.parseFloat(value)
    if (Number.isFinite(n)) return n
  }
  return 140
}

const labelWidthPx = computed(() => parseLabelWidthPx(props.labelWidth))
/** 单个 form-item 固定总宽 = label + 控件 */
const formItemUnitWidth = computed(() => labelWidthPx.value + CONTROL_FIXED_WIDTH)

/** 配置中未标记 hidden 的字段（保持配置顺序） */
const configuredFields = computed(() => {
  return props.fields?.filter(field => !field.hidden) ?? []
})

const canCollapse = computed(
  () => props.enableCollapse !== false && configuredFields.value.length >= COLLAPSE_FIELD_THRESHOLD
)

const showActionButtons = computed(
  () => props.showActions && (props.showPrimary || props.showReset || canCollapse.value)
)

/** 启用收起时强制行内操作区，保证按钮可贴在首行/末行右侧 */
const shouldInlineActions = computed(() => props.actionsInline || canCollapse.value)

/** 仅收起态把操作区钉在首行；展开后回到末行跟随字段 */
const isActionsOnFirstRow = computed(() => canCollapse.value && !isExpanded.value)

/** flex 间距与固定宽（供样式绑定） */
const formBodyStyle = computed(() => ({
  '--query-col-gap': `${props.gutter ?? 20}px`,
  '--query-label-width': `${labelWidthPx.value}px`,
  '--query-control-width': `${CONTROL_FIXED_WIDTH}px`,
  '--query-form-item-width': `${formItemUnitWidth.value}px`,
  '--query-grid-columns': String(expandedColumns.value)
}))

/**
 * 按查询区总宽判断列数：
 * - 收起：能否放下「3 个固定宽 form-item + 等宽操作区」→ 展示 3，否则 2
 * - 展开：能放下几列就几列，但一行最多 MAX_COLUMNS_PER_ROW（4）列
 */
const updateLayoutColumns = () => {
  const body = formBodyRef.value
  if (!body) return

  const totalWidth = body.clientWidth
  const gap = props.gutter ?? 20
  const unit = formItemUnitWidth.value
  const fitColumns = Math.max(1, Math.floor((totalWidth + gap) / (unit + gap)))

  // 操作区与 form-item 同宽：4 列 + 3 个 gap
  const needForThree = 4 * unit + 3 * gap
  const nextCollapsed = totalWidth >= needForThree ? 3 : 2
  if (collapsedColumns.value !== nextCollapsed) {
    collapsedColumns.value = nextCollapsed
  }

  const nextExpanded = Math.min(MAX_COLUMNS_PER_ROW, fitColumns)
  if (expandedColumns.value !== nextExpanded) {
    expandedColumns.value = nextExpanded
  }
}

const getFieldType = (field: PageQueryFieldConfig) => field.type || 'input'

const isDateField = (field: PageQueryFieldConfig) => {
  const type = getFieldType(field)
  return type === 'date' || type === 'daterange' || !!field.dateType
}

const displayFields = computed(() => {
  // 收起：按容器宽度展示 2 或 3 个，操作区钉在首行右侧
  if (isActionsOnFirstRow.value) {
    const propMax = props.collapsedFieldCount ?? DEFAULT_COLLAPSED_FIELD_COUNT
    const count = Math.min(propMax, collapsedColumns.value)
    return configuredFields.value.slice(0, count)
  }
  // 展开：全部字段按配置顺序自然换行，操作区落在末行右侧
  return configuredFields.value
})

watch(canCollapse, enabled => {
  if (!enabled) {
    isExpanded.value = true
    return
  }
  // 已从缓存恢复过展开态时，不再用 defaultExpanded 覆盖
  if (hasRestoredExpandedFromCache) return
  if (!props.defaultExpanded) {
    isExpanded.value = false
  }
})

watch([labelWidthPx, () => props.gutter, isActionsOnFirstRow], async () => {
  await nextTick()
  updateLayoutColumns()
})

onBeforeUnmount(() => {
  if (queryCacheSaveTimer != null) {
    clearTimeout(queryCacheSaveTimer)
    queryCacheSaveTimer = null
  }
  resizeObserver?.disconnect()
  resizeObserver = null
})

const getFieldSlotName = (field: PageQueryFieldConfig) => field.slot || `field-${field.prop}`

const getFieldProp = (field: PageQueryFieldConfig) => {
  if (field.rules) return field.prop
  if (props.rules && field.prop in props.rules) return field.prop
  return undefined
}

const getDatePickerType = (field: PageQueryFieldConfig) => {
  if (field.dateType) return field.dateType
  return getFieldType(field) === 'daterange' ? 'daterange' : 'date'
}

const getDateComponentProps = (field: PageQueryFieldConfig) => {
  const { ...rest } = field.componentProps || {}
  return rest
}

const getCascaderOptions = (field: PageQueryFieldConfig): PageQueryCascaderOption[] => {
  return field.cascaderOptions ?? []
}

const getCascaderComponentProps = (field: PageQueryFieldConfig) => {
  const { options, ...rest } = field.componentProps || {}
  if (rest.props) {
    return { filterable: true, ...rest }
  }
  return {
    filterable: true,
    ...rest,
    props: { expandTrigger: 'hover' as const, emitPath: true }
  }
}

const normalizeOptions = (options: PageQueryFieldConfig['options'] = []): PageQueryFormOption[] => {
  // 防御：调用方可能误传 null、ref/computed 对象（漏 .value）等非数组值，此时按空选项处理而非抛错
  if (!Array.isArray(options)) {
    return []
  }
  return options.map(option => {
    if (typeof option === 'string' || typeof option === 'number') {
      return { label: String(option), value: option }
    }
    return { label: option.label, value: option.value }
  })
}

const validate = (callback?: PageQueryFormValidateCallback) => {
  if (!queryFormRef.value) {
    return Promise.reject(new Error('form ref is not ready'))
  }
  return queryFormRef.value.validate(callback)
}

const validateField = (fieldProps: FormItemProp, callback?: PageQueryFormValidateCallback) => {
  if (!queryFormRef.value) {
    return Promise.reject(new Error('form ref is not ready'))
  }
  return queryFormRef.value.validateField(fieldProps, callback)
}

const resetFields = (fieldProps?: FormItemProp | FormItemProp[]) => {
  queryFormRef.value?.resetFields(fieldProps)
}

const clearValidate = (fieldProps?: FormItemProp | FormItemProp[]) => {
  queryFormRef.value?.clearValidate(fieldProps)
}

const scrollToField = (prop: FormItemProp) => {
  queryFormRef.value?.scrollToField(prop)
}

const handlePrimaryAction = async () => {
  if (props.validateBeforeSubmit) {
    try {
      await validate()
      writeQueryCache()
      emit('search')
      emit('submit')
    } catch {
      // 校验未通过
    }
    return
  }
  writeQueryCache()
  emit('search')
  emit('submit')
}

const handleReset = () => {
  // 重置只清查询条件；展开/收起保持不变，缓存中仅保留展开态
  if (typeof sessionStorage !== 'undefined' && props.enableQueryCache) {
    try {
      sessionStorage.setItem(
        queryCacheStorageKey.value,
        JSON.stringify({ [QUERY_CACHE_EXPANDED_KEY]: isExpanded.value })
      )
    } catch {
      // ignore
    }
  } else {
    clearQueryCache()
  }
  if (props.resetFieldsOnReset) {
    resetFields()
  }
  if (props.clearValidateOnReset) {
    clearValidate()
  }
  emit('reset')
}

const handleToggleCollapse = async () => {
  isExpanded.value = !isExpanded.value
  hasRestoredExpandedFromCache = true
  writeQueryCache()
  emit('collapse-change', isExpanded.value)
  await nextTick()
  updateLayoutColumns()
}

defineExpose({
  queryFormRef,
  validate,
  validateField,
  resetFields,
  clearValidate,
  scrollToField,
  isExpanded,
  toggleCollapse: handleToggleCollapse
})
</script>

<style lang="scss" scoped>
.query-card {
  border: 0;
  border-radius: 2px;

  /* 内边距由 .query-form 承担，避免与 card body 叠加 */
  :deep(> .el-card__body) {
    padding: 0 !important;
  }
}

.page-query-form-plain {
  box-sizing: border-box;
}

.query-form-header {
  padding: 0 16px;
}

.query-form {
  overflow-x: hidden;
  padding: 16px;
  box-sizing: border-box;
}

.query-form-body {
  display: flex;
  align-items: flex-start;
  justify-content: flex-start;
  column-gap: var(--query-col-gap, 20px);
}

/*
 * 收起：字段与操作区同一行；固定列宽，剩余宽度用间距均分铺满。
 */
.query-form-body.is-actions-first-row {
  flex-wrap: nowrap;
  justify-content: space-between;

  .query-fields-main {
    display: contents;
  }

  .page-actions-wrap {
    align-self: flex-start;
  }
}

/*
 * 展开：grid 共用列宽，剩余宽度加在列间距上；两行列位置一致。
 * 操作区落在最后一列，末行不足时仍贴右侧。
 * 列数由 --query-grid-columns 控制，上限 4，避免宽屏 auto-fill 超出 4 列。
 */
.query-form-body.is-actions-last-row {
  display: grid;
  grid-template-columns: repeat(var(--query-grid-columns, 4), var(--query-form-item-width, 360px));
  justify-content: space-between;
  column-gap: var(--query-col-gap, 20px);
  row-gap: 18px;

  .query-fields-main {
    display: contents;
  }

  .page-actions-wrap {
    grid-column: -2 / -1;
    align-self: start;
  }
}

/* 表单项固定宽：label + 控件，不随容器压缩；放不下则换行 */
.query-field {
  flex: 0 0 var(--query-form-item-width, 360px);
  width: var(--query-form-item-width, 360px);
  max-width: var(--query-form-item-width, 360px);
  min-width: var(--query-form-item-width, 360px);
  box-sizing: border-box;

  :deep(.el-form-item) {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    margin-bottom: 0;
    width: 100%;
  }

  :deep(.el-form-item__label) {
    flex: 0 0 auto !important;
    width: auto !important;
    max-width: var(--query-label-width, 140px) !important;
    height: 32px !important;
    line-height: 32px !important;
    padding-right: 8px !important;
    align-items: center !important;
    justify-content: flex-start !important;
    text-align: left !important;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  :deep(.el-form-item__content) {
    flex: 0 0 var(--query-control-width, 220px) !important;
    width: var(--query-control-width, 220px) !important;
    max-width: var(--query-control-width, 220px) !important;
    min-width: var(--query-control-width, 220px) !important;
    min-height: 32px;
    align-items: center;
  }
}

.query-form {
  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper),
  :deep(.el-date-editor .el-input__wrapper),
  :deep(.el-cascader .el-input__wrapper) {
    height: 32px !important;
    min-height: 32px !important;
    border-radius: 2px;
    background: v-bind(inputBackground);
    box-shadow: none;
  }

  :deep(.el-textarea__inner) {
    border-radius: 2px;
    background: v-bind(inputBackground);
    box-shadow: none;
  }

  :deep(.el-date-editor.query-date-picker) {
    width: var(--query-control-width, 220px) !important;
    max-width: var(--query-control-width, 220px) !important;
    min-width: 0 !important;
    box-sizing: border-box;
    --el-date-editor-width: var(--query-control-width, 220px) !important;
    --el-date-editor-daterange-width: var(--query-control-width, 220px) !important;
    --el-date-editor-datetimerange-width: var(--query-control-width, 220px) !important;
  }

  :deep(.query-date-picker .el-range-separator) {
    width: auto !important;
    flex: 0 0 auto !important;
    padding: 0 4px;
  }

  :deep(.query-date-picker .el-range-input) {
    flex: 1 1 auto;
    min-width: 0;
    width: auto !important;
    font-size: 12px;
    line-height: 20px;
  }
}

:deep(.query-item-width),
:deep(.query-item-width.el-select),
:deep(.query-item-width.el-input),
:deep(.query-item-width.el-cascader),
:deep(.query-date-picker) {
  width: var(--query-control-width, 220px) !important;
  max-width: var(--query-control-width, 220px) !important;
  box-sizing: border-box;
}

/* 操作区与 form-item 同宽，按钮在区内右对齐 */
.page-actions-wrap {
  flex: 0 0 var(--query-form-item-width, 360px);
  width: var(--query-form-item-width, 360px);
  max-width: var(--query-form-item-width, 360px);
  min-width: var(--query-form-item-width, 360px);
  box-sizing: border-box;

  :deep(.page-actions.el-form-item),
  :deep(.el-form-item.page-actions) {
    width: 100% !important;
  }

  :deep(.el-form-item) {
    margin-bottom: 0;
  }
}

.page-actions-wrap--block {
  flex: none;
  width: 100%;
  min-width: 0;
  max-width: none;
  margin-top: 18px;
}

.page-actions {
  :deep(.el-form-item__content) {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    flex-wrap: nowrap;
    gap: 16px;
    height: 32px;
    min-height: 32px;
  }

  /* 覆盖 EP 默认 .el-button+.el-button 的 12px，保证查询/重置/展开间距恒为 16px */
  :deep(.el-button),
  :deep(.el-button + .el-button) {
    flex-shrink: 0;
    margin-left: 0 !important;
  }

  :deep(.el-button:not(.is-link):not(.is-text)) {
    height: 32px;
    min-height: 32px;
  }
}

.query-collapse-toggle {
  padding: 0;
  height: auto;
  margin-left: 0 !important;

  .query-collapse-toggle__icon {
    display: inline-flex;
    margin-left: 2px;
    vertical-align: middle;
    font-size: 12px;
    line-height: 1;

    :deep(svg) {
      display: block;
    }
  }
}

.el-button {
  margin-left: 0;
}
</style>

<!--
  非 scoped：仅挂在本组件根类 .page-query-form 下，用于覆盖各应用全局 34px / card 内边距，
  不修改任何应用 assets 全局样式。
-->
<style lang="scss">
.page-query-form.page-query-form.query-card.el-card > .el-card__body {
  padding: 0 !important;
}

.page-query-form.page-query-form .query-form {
  padding: 16px !important;
  box-sizing: border-box;
}

.page-query-form.page-query-form .query-field .el-form-item__label,
.page-query-form.page-query-form .el-form-item__label {
  flex: 0 0 auto !important;
  width: auto !important;
  max-width: var(--query-label-width, 140px) !important;
  height: 32px !important;
  line-height: 32px !important;
  justify-content: flex-start !important;
  text-align: left !important;
}

.page-query-form.page-query-form .el-input__wrapper,
.page-query-form.page-query-form .el-select__wrapper,
.page-query-form.page-query-form .el-date-editor .el-input__wrapper,
.page-query-form.page-query-form .el-cascader .el-input__wrapper,
.page-query-form.page-query-form .el-range-editor.el-input__wrapper {
  height: 32px !important;
  min-height: 32px !important;
}

.page-query-form.page-query-form .page-actions .el-form-item__content {
  height: 32px !important;
  min-height: 32px !important;
}

.page-query-form.page-query-form .page-actions .el-button:not(.is-link):not(.is-text) {
  height: 32px !important;
  min-height: 32px !important;
}
</style>
