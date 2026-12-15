/*
 * 标题：      IndustryCategorySidebar/types.ts
 * 功能：      行业分类侧栏组件类型定义
 * 说明：      树形多选侧栏；可由父组件传入或通过 autoFetch 拉取接口
 * 当前版本：   2.0
 * 开发信息：   Created by 郭旭东 2026-06-25
 */

export interface IndustryCategoryOption {
  label: string;
  value: string;
}

/** 行业分类树节点 */
export interface IndustryCategoryTreeNode {
  label: string;
  value: string;
  level: number;
  children?: IndustryCategoryTreeNode[];
}

/** 行业分类级联选择器节点（value 为分类 id） */
export interface IndustryCategoryCascaderOption {
  label: string;
  value: number;
  children?: IndustryCategoryCascaderOption[];
}

/** 行业分类级联选择器节点（value 为行业 code） */
export interface IndustryCategoryCodeCascaderOption {
  label: string;
  value: string;
  children?: IndustryCategoryCodeCascaderOption[];
}

export type IndustryCategorySidebarVariant = 'page' | 'dialog';

export type IndustryCategoryCheckState = 'checked' | 'indeterminate' | 'unchecked';
