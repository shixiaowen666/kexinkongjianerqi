/*
 * 标题：      PageDataTable/types.ts
 * 功能：      PageDataTable 组件类型定义
 * 说明：      表格列、表格 props 等 TypeScript 类型
 * 当前版本：   1.1
 * 开发信息：   Created by 郭旭东 2026-06-24
 * 修改记录：
 * 修改人：       沈鑫
 *   -  2026-11-09：修正 PageTableColumn.formatter 签名为 (value, row)，与全库列配置用法及组件包装函数保持一致，修复列渲染 [object Object] 回归
 *   -  2026-12-08：从数据交易平台复刻至产权登记系统（接口前缀沿用 /data-trade）
 */
export interface PageTableColumn {
  type?: 'index' | 'selection' | 'image' | 'status' | 'text';
  prop?: string;
  label: string;
  width?: number | string;
  minWidth?: number | string;
  align?: 'left' | 'center' | 'right';
  fixed?: boolean | 'left' | 'right';
  showOverflowTooltip?: boolean;
  className?: string;
  /** status 类型：CSS 类名前缀，如 audit-status */
  statusClassPrefix?: string;
  /** status 类型：状态值到 CSS 后缀的映射 */
  statusTypeMap?: Record<string, string>;
  /** status 类型：格式化显示文本 */
  statusFormatter?: (value: unknown, row: Record<string, unknown>) => string;
  /** image 类型：图片宽度 */
  imageWidth?: number | string;
  /** image 类型：图片高度 */
  imageHeight?: number | string;
  /** 使用具名插槽渲染，插槽名默认为 slot 值或 column-{prop} */
  slot?: string;
  /** selection 类型：仅对 type=selection 生效，控制行是否可选 */
  selectable?: (row: Record<string, unknown>, index: number) => boolean;
  /** selection 类型：跨页保留选中状态，需配合表格 rowKey */
  reserveSelection?: boolean;
  /**
   * 格式化显示文本
   * 说明：与组件包装函数约定一致，第一个参数为单元格值、第二个参数为行数据
   * （注意区别于 el-table 原生 formatter 的 (row, column, value, index) 签名）
   */
  formatter?: (value: unknown, row: Record<string, unknown>) => string;
}

export interface PageDataTableProps {
  /** 表格数据 */
  data: Record<string, unknown>[];
  /** 列配置 */
  columns: PageTableColumn[];
  /** 总条数 */
  total?: number;
  /** 当前页码 */
  page?: number;
  /** 每页条数 */
  limit?: number;
  /** 表格 loading */
  loading?: boolean;
  /** 行唯一标识字段 */
  rowKey?: string;
  /** 是否显示边框 */
  border?: boolean;
  /** 是否斑马纹 */
  stripe?: boolean;
  /** 表格自定义 class */
  tableClass?: string;
  /** 是否展示分页器 */
  showPagination?: boolean;
}
