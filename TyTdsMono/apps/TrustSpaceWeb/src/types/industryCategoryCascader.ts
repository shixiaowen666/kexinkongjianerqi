/*
 * 标题：      industryCategoryCascader.ts
 * 功能：      行业分类级联选择器类型定义
 * 开发信息：   Created by 郭旭东 2026-07-13
 */
import type { IndustryCategoryCascaderOption } from '@/types/industryCategory';
import type { IndustryCategoryVO } from '@/api/industryCategory/types';

export interface IndustryCategoryCascaderProps {
  /** 级联选中路径（节点 code 数组） */
  modelValue?: string[] | null;
  /** 外部传入的级联选项，传入后不再自动请求接口 */
  options?: IndustryCategoryCascaderOption[];
  /** 是否在挂载时自动请求行业分类接口 */
  autoFetch?: boolean;
  /**
   * 级联最多展示层数
   * - 不传 / <=0：展示全部层级
   * - 例如 2：仅展示两级
   */
  maxLevel?: number;
  placeholder?: string;
  clearable?: boolean;
  filterable?: boolean;
  disabled?: boolean;
}

export interface IndustryCategoryCascaderExpose {
  /** 重新加载行业分类数据 */
  reload: () => Promise<void>;
  /** 获取接口查询用的行业分类值（优先 code，其次 name） */
  getQueryValue: (path?: string[] | null) => string;
  /** 原始行业分类数据 */
  categoryRows: IndustryCategoryVO[];
}
