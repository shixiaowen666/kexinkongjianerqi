/**
 * 标题：      StatusPillSelect/options.ts
 * 功能：      「样式属性」下拉选项常量（色点 + 文案），与 @trustspace/styles/status-pill.scss 语义色一一对应
 * 说明：      各应用字典管理页共用，新增状态语义色时只需同步本表与 status-pill.scss
 * 当前版本：   1.0
 * 创建人：     沈鑫
 * 创建信息：   Created by 沈鑫 on 2026-11-26
 */

/** 下拉选项结构 */
export interface StatusPillOption {
  /** css_class 值：两段类名「status-pill status-pill--xxx」 */
  value: string;
  /** 选项文案 */
  label: string;
  /** 色点颜色：与 status-pill.scss 中对应语义文字色保持一致 */
  color: string;
}

// 语义色对照：code → 文案 → 颜色（与 @trustspace/styles/status-pill.scss 的 $status-pill-colors 一致）
export const STATUS_PILL_OPTIONS: StatusPillOption[] = [
  { value: 'status-pill status-pill--normal', label: '正常', color: '#177fff' },
  { value: 'status-pill status-pill--abnormal', label: '异常', color: '#d83437' },
  { value: 'status-pill status-pill--processing', label: '处理中', color: '#3bd92c' },
  { value: 'status-pill status-pill--canceled', label: '注销', color: '#888888' },
  { value: 'status-pill status-pill--pending', label: '待审批', color: '#ffbf36' }
];
