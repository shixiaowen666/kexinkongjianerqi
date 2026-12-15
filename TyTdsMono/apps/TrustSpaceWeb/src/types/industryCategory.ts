/*
 * 标题：      industryCategory.ts
 * 功能：      行业分类相关类型定义
 * 说明：      侧栏树节点、级联选项等；供 IndustryCategorySidebar / Cascader 共用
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

/** 行业分类级联选择器节点（兼容 el-cascader CascaderOption 的索引签名） */
export interface IndustryCategoryCascaderOption {
  label: string;
  /** 级联选中值，优先 code */
  value: string;
  /** 节点 id，用于草稿回显等按 id 匹配场景 */
  id: string;
  children?: IndustryCategoryCascaderOption[];
  [key: string]: unknown;
}

export type IndustryCategorySidebarVariant = 'page' | 'dialog';

export type IndustryCategoryCheckState = 'checked' | 'indeterminate' | 'unchecked';
