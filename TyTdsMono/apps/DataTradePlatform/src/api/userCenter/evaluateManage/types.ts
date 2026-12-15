/** 评价查询参数 */
export interface CommentQuery {
  /** 产品名称 */
  productName?: string;
  /** 提供方 */
  dataProvider?: string;
  /** 评分等级，1: 差评, 2: 中评, 3: 好评 */
  gradeLevel?: number;
  /** 开始日期 */
  startDate?: string;
  /** 结束日期 */
  endDate?: string;
  pageNum?: number;
  pageSize?: number;
  orderByColumn?: string;
  isAsc?: string;
}

/** 评价列表/详情返回对象 */
export interface CommentVO {
  id?: number | string;
  commentId?: number | string;
  productName?: string;
  dataProvider?: string;
  score?: number;
  grade?: number;
  gradeDesc?: string;
  content?: string;
  commentContent?: string;
  commentTime?: string;
  evaluateTime?: string;
  createTime?: string;
  [property: string]: any;
}
