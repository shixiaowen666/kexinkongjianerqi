/** 行业分类接口节点 */
export interface IndustryCategoryVO {
  id: number;
  code: string;
  name: string;
  parentId: number;
  level: number;
  children?: IndustryCategoryVO[];
}

/** 行业分类列表响应 */
export interface IndustryCategoryListResult {
  total?: number;
  rows?: IndustryCategoryVO[];
  data?: IndustryCategoryVO[] | { rows?: IndustryCategoryVO[] };
  code: number;
  msg: string;
}
