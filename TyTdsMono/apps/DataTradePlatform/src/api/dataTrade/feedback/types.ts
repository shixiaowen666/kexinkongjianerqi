/** 体验产品反馈分页查询参数。 */
export interface FeedbackListQuery {
  /** 数据产品名称 */
  productName?: string;
  /** 数据提供方 */
  dataProvider?: string;
  /** 评分：1 至 5 分 */
  grade?: number;
  /** 评价时间开始日期 */
  startDate?: string;
  /** 评价时间结束日期 */
  endDate?: string;
  /** 产品类型：2 体验产品 */
  productType: 2;
  /** 每页条数 */
  pageSize: number;
  /** 当前页码 */
  pageNum: number;
  /** 排序字段 */
  orderByColumn?: string;
  /** 排序方向：desc 或 asc */
  isAsc?: string;
}

/** 体验产品反馈列表记录。 */
export interface FeedbackVo extends Record<string, unknown> {
  /** 评论 ID，字符串兼容超出 JavaScript 安全整数范围的长整型 */
  id?: string | number;
  /** 序号 */
  no?: string | number;
  /** 订单编号 */
  orderNo?: string;
  /** 产品名称 */
  productName?: string;
  /** 产品编号 */
  productNo?: string;
  /** 数据提供方 */
  dataProvider?: string;
  /** 数据提供方标识 */
  dataProviderIdentifier?: string;
  /** 评价等级 */
  grade?: number;
  /** 评价等级描述 */
  gradeDesc?: string;
  /** 评价内容 */
  content?: string;
  /** 评价时间 */
  commentTime?: string;
  /** 评价状态 */
  status?: number;
  /** 评价用户 */
  user?: string;
  /** 评价用户标识 */
  userIdentifier?: string;
  /** 产品类型：1 正式产品、2 体验产品 */
  productType?: number;
  /** 产品平均评分 */
  rating?: string | number;
}

/** 体验产品反馈详情。 */
export interface FeedbackDetailVo extends Record<string, unknown> {
  /** 评论 ID，字符串兼容超出 JavaScript 安全整数范围的长整型 */
  id?: string | number;
  /** 订单编号 */
  orderNo?: string;
  /** 产品名称 */
  productName?: string;
  /** 产品编号 */
  productNo?: string;
  /** 数据提供方 */
  dataProvider?: string;
  /** 数据提供方标识 */
  dataProviderIdentifier?: string;
  /** 评价等级 */
  grade?: number;
  /** 评价等级描述 */
  gradeDesc?: string;
  /** 评价内容 */
  content?: string;
  /** 评价时间 */
  commentTime?: string;
  /** 评价状态 */
  status?: number;
  /** 累计体验次数 */
  experienceCount?: number;
  /** 产品平均评分 */
  rating?: string | number;
  /** 首次上架时间 */
  listTime?: string;
  /** 产品类型：1 正式产品、2 体验产品 */
  productType?: number;
  /** 买家名称 */
  buyerName?: string;
}

/** 分页响应。 */
export interface TableDataInfo<T> {
  /** 总记录数 */
  total?: number;
  /** 当前页数据 */
  rows?: T[];
  /** 消息状态码 */
  code?: number;
  /** 消息内容 */
  msg?: string;
}

/** 通用响应。 */
export interface R<T> {
  /** 消息状态码 */
  code?: number;
  /** 消息内容 */
  msg?: string;
  /** 返回数据 */
  data?: T;
}
