/**
 * Info
 * 功能：@trustspace/components 公共组件导出入口
 * 版本：v1.3.0
 * 创建人：黄斌斌
 * 修改人：沈鑫
 * 修改记录：
 * 2026-08-05 新增 AuditTimeline
 * 2026-08-14 新增 PageQueryForm
 * 2026-08-28 移除 CertificatePreview（迁入各业务项目）
 * 2026-09-15 导出 PageQueryForm 查询缓存工具（切菜单清缓存）
 * 2026-09-16 新增 AgreementPreview（登录用户服务协议预览）
 * 2026-10-13 新增 Desensitize（手机号/身份证号脱敏展示）
 * 2026-10-27 新增 BatchAudit（通用批量审核：弹窗 + 工具栏按钮 + useBatchAudit，由 DataTradePlatform 迁入公共包）
 * 2026-11-09 新增 TimeRangeText（全系统统一时间范围展示：YYYY-MM-DD ~ YYYY-MM-DD，带时分秒时 hover 弹完整时间）
 * 2026-11-16 新增 BackBar（详情页顶部返回栏：统一样式规格，点击逻辑由页面绑定）
 * 2026-11-26 新增 StatusPillSelect（字典管理「样式属性」下拉：色点 + 文案，选项对应 @trustspace/styles/status-pill.scss）
 */

export { default as AuditTimeline } from './AuditTimeline/index.vue'
export type { ApprovalProgressNode, AuditUiStatus } from './AuditTimeline/types'

export { default as PageQueryForm } from './PageQueryForm/index.vue'
export type {
  PageQueryCascaderOption,
  PageQueryFieldConfig,
  PageQueryFormOption,
  PageQueryFormProps,
  PageQueryFormValidateCallback
} from './PageQueryForm/types'
export {
  PAGE_QUERY_CACHE_KEY_PREFIX,
  QUERY_CACHE_EXPANDED_KEY,
  buildPageQueryCacheStorageKey,
  resolvePageQueryMenuKey,
  removePageQueryCache,
  clearPageQueryCacheOnMenuSwitch
} from './PageQueryForm/queryCache'
export type { PageQueryCacheRouteLike } from './PageQueryForm/queryCache'

export { default as AgreementPreview } from './AgreementPreview/index.vue'

export { default as Desensitize } from './Desensitize/index.vue'
export type {
  DesensitizeProps,
  DesensitizeScene,
  DesensitizeType
} from './Desensitize/types'

export { default as BatchAuditDialog } from './BatchAudit/index.vue'
export { default as BatchAuditButton } from './BatchAudit/BatchAuditButton.vue'
export { default as useBatchAudit } from './BatchAudit/useBatchAudit'
export type {
  BatchAuditColumn,
  BatchAuditRow,
  BatchAuditSubmitFn,
  BatchAuditSubmitPayload,
  UseBatchAuditOptions
} from './BatchAudit/types'

export { default as TimeRangeText } from './TimeRangeText/index.vue'
export type { TimeRangeTextProps } from './TimeRangeText/types'

export { default as BackBar } from './BackBar/index.vue'
export type { BackBarProps } from './BackBar/types'

export { default as StatusPillSelect } from './StatusPillSelect/index.vue'
export type { StatusPillSelectProps } from './StatusPillSelect/types'
export { STATUS_PILL_OPTIONS } from './StatusPillSelect/options'
export type { StatusPillOption } from './StatusPillSelect/options'
