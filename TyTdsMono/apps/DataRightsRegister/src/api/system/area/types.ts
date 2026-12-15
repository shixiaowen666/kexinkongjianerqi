/**
 * 省市区树节点。
 * 接口字段为 value（区划编码）/ label（名称）/ children。
 */
export interface AreaTreeNode {
  value: string;
  label: string;
  children?: AreaTreeNode[];
}

/** 一次性获取完整省市区树的响应 */
export interface AreaTreeResult {
  code?: number;
  msg?: string;
  data?: AreaTreeNode[];
}
