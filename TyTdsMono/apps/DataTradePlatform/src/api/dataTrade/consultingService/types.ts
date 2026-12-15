// 列表数据类型
export interface TableRow {
  content: string;
  createTime: string;
  createUser: string;
  id: number;
  no: string;
  /** 关联订单 ID（跳转订单详情用，string 避免精度丢失） */
  orderId?: number | string;
  orderNo: string;
  productName: string;
  productNo: string;
  status: string;
  type: string;
}

// 查询参数
export interface QueryParam {
  no: string;
  createUser: string;
  status: string;
  pageNum: number;
  pageSize: number;
  startDate: string;
  endDate: string;
  type: string;
}

// 回复项类型
export interface ReplyItem {
  id?: number;
  content: string;
  userId?: number;
  userName: string;
  replyTime: string;
  /** 头像地址 */
  avatar?: string;
}

// 详情数据类型
export interface DetailResponse {
  id: number;
  no: string;
  orderNo: string;
  type: string;
  status: string;
  productNo: string;
  productName: string;
  content: string;
  createUser: string;
  createTime: string;
  replyList: ReplyItem[];
}
