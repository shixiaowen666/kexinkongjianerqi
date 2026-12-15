/*
 * 标题：      PageQueryForm/types.ts
 * 功能：      PageQueryForm 组件类型定义
 * 说明：      查询字段、表单 props 等 TypeScript 类型
 * 当前版本：   1.5
 * 开发信息：   Created by 郭旭东 2026-06-24
 * 修改记录：
 * 修改人：        郭旭东
 * 修改时间：      2026-08-06
 * 修改内容：      补充收起/展开相关 props
 * 修改时间：      2026-08-10
 * 修改内容：      默认 actionsColSpan 改为 6；说明组件内会钳制过窄 span / 同 row 自动分行
 * 修改时间：      2026-08-11
 * 修改内容：      布局改为 flex，span/row/actionsColSpan/actionsRow 仅兼容保留、不再参与排版
 * 修改时间：      2026-08-13
 * 修改内容：      说明收起态按查询区宽度自动在 3/2 个表单项间切换
 * 修改时间：      2026-08-14
 * 修改内容：      抽离至 packages/components
 * 修改时间：      2026-09-15
 * 修改内容：      新增查询条件 session 缓存相关 props（enableQueryCache / queryCacheKey / queryCacheExclude）
 *                 分页 pageNum/pageSize 默认纳入缓存；queryCacheExclude 可排除任意字段
 */
import type { FormInstance, FormItemRule, FormRules } from 'element-plus'

export interface PageQueryFormOption {
  label: string
  value: string | number
}

/** 级联选择器选项（与 Element Plus Cascader 选项结构对齐） */
export interface PageQueryCascaderOption {
  label?: string
  value?: string | number
  disabled?: boolean
  children?: PageQueryCascaderOption[]
  leaf?: boolean
  [key: string]: unknown
}

export interface PageQueryFieldConfig {
  /** 绑定字段名，对应 model 中的 key */
  prop: string
  /** 表单项标签 */
  label: string
  /** 控件类型 */
  type?: 'input' | 'textarea' | 'select' | 'date' | 'daterange' | 'cascader'
  /**
   * @deprecated 布局已改为 flex，不再使用栅格 span；保留仅为兼容旧配置
   */
  span?: number
  /**
   * @deprecated 布局已改为 flex 自然换行，不再按 row 拆行；保留仅为兼容旧配置
   */
  row?: number
  /** 占位符 */
  placeholder?: string
  /** 是否可清空，默认 true */
  clearable?: boolean
  /** 是否必填（仅展示星号，需配合 rules 生效） */
  required?: boolean
  /** 字段级校验规则，优先级高于表单 rules */
  rules?: FormItemRule | FormItemRule[]
  /** select 选项，支持 string[] 或 { label, value }[] */
  options?: Array<string | number | PageQueryFormOption>
  /** cascader 选项（type 为 cascader 时使用） */
  cascaderOptions?: PageQueryCascaderOption[]
  /** date / daterange 类型，默认与 type 一致 */
  dateType?: 'date' | 'daterange' | 'datetime' | 'datetimerange'
  /** 日期值格式 */
  valueFormat?: string
  /** 日期显示格式 */
  format?: string
  /** 日期范围分隔符 */
  rangeSeparator?: string
  /** 开始日期占位符 */
  startPlaceholder?: string
  /** 结束日期占位符 */
  endPlaceholder?: string
  /** 自定义插槽名，插槽名为 slot 值或 field-{prop} */
  slot?: string
  /** 是否隐藏 */
  hidden?: boolean
  /** 透传给控件的额外属性 */
  componentProps?: Record<string, unknown>
}

export interface PageQueryFormProps {
  /** 表单绑定对象 */
  model: Record<string, any>
  /** 表单项配置，传入后按配置渲染 */
  fields?: PageQueryFieldConfig[]
  /** 表单级校验规则 */
  rules?: FormRules
  /** 主按钮 loading */
  loading?: boolean
  /** 是否禁用整个表单 */
  disabled?: boolean
  /** 行内表单模式 */
  inline?: boolean
  /** 表单项 label 宽度 */
  labelWidth?: string | number
  /** 表单项 label 位置，默认 right（固定宽 + 右对齐，保证控件左缘对齐） */
  labelPosition?: 'left' | 'right' | 'top'
  /** 表单控件尺寸 */
  size?: 'large' | 'default' | 'small'
  /** 是否隐藏必填星号 */
  hideRequiredAsterisk?: boolean
  /** 是否显示校验状态图标 */
  statusIcon?: boolean
  /** 校验失败时是否滚动到第一个错误项 */
  scrollToError?: boolean
  /** 是否使用 el-card 包裹 */
  useCard?: boolean
  /** 字段水平间距（flex column-gap），默认 20 */
  gutter?: number
  /** 是否展示操作按钮区 */
  showActions?: boolean
  /** 是否展示主按钮（查询/提交） */
  showPrimary?: boolean
  /** 是否展示重置按钮 */
  showReset?: boolean
  /** 操作按钮是否与表单项同一行 */
  actionsInline?: boolean
  /**
   * @deprecated flex 布局下操作区为内容宽度，不再占栅格列
   */
  actionsColSpan?: number
  /**
   * @deprecated flex 布局下操作区固定跟在字段后，不再按行号插入
   */
  actionsRow?: number
  /** 重置按钮样式：default 普通 plain，primary 主色 plain */
  resetButtonType?: 'default' | 'primary'
  /** 输入框/选择器背景色 */
  inputBackground?: string
  /** 主按钮文案（查询/提交） */
  searchText?: string
  /** 主按钮图标 */
  primaryIcon?: string
  /** 重置按钮文案 */
  resetText?: string
  /** 主按钮点击前是否先校验表单 */
  validateBeforeSubmit?: boolean
  /** 重置时是否恢复字段默认值 */
  resetFieldsOnReset?: boolean
  /** 重置时是否清除校验状态 */
  clearValidateOnReset?: boolean
  /**
   * 是否启用收起/展开
   * 字段总数（未 hidden）>= 4 时展示展开收起；<= 3 不展示
   * @default true
   */
  enableCollapse?: boolean
  /**
   * 启用收起时初始是否展开
   * @default false（默认收起，首行展示部分控件 + 操作按钮）
   */
  defaultExpanded?: boolean
  /**
   * 收起时最多展示的查询控件数量（操作按钮贴当前行右侧）
   * 实际展示数还会受查询区宽度约束：够宽最多 3，不够则 2
   * @default 3
   */
  collapsedFieldCount?: number
  /**
   * 是否缓存查询条件与分页（sessionStorage）
   * 进入页回填；仅点「重置」清除；默认开启
   * @default true
   */
  enableQueryCache?: boolean
  /**
   * 查询条件缓存 key（不含前缀）
   * 默认取路由 path；同 path 多实例时需传不同 key
   */
  queryCacheKey?: string
  /**
   * 不参与缓存的 model 字段（可排除查询项或 pageNum/pageSize 等）
   */
  queryCacheExclude?: string[]
}

export type PageQueryFormValidateCallback = Parameters<FormInstance['validate']>[0]
