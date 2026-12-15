/*
 * 标题：      PageDataTable/types.ts
 * 功能：      PageDataTable 组件类型定义
 * 说明：      表格列、表格 props 等 TypeScript 类型
 * 当前版本：   1.0
 * 开发信息：   Created by 郭旭东 2026-06-24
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
  formatter?: (row: Record<string, unknown>, column: unknown, value: unknown, index: number) => string;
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
  /** 表格无数据时的占位文案，未传时使用 el-table 默认文案 */
  emptyText?: string;
  /** 是否将 toolbar 按钮区渲染到表格卡片容器内部，并与容器四边保持 16px 间距 */
  toolbarInside?: boolean;
}
