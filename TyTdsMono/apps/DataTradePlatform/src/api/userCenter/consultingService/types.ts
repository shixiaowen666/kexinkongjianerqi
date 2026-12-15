/**
 * @date 2026-07-20
 * @author 姚磊
 * 咨询管理模块类型（买方中心）
 * 对接 GET /data-trade/consult/list、GET /data-trade/consult/{id}、POST /data-trade/consult
 */

/** 列表查询入参（Apifox） */
export interface ConsultListQuery {
  /** 咨询编号 */
  no?: string;
  /** 产品名称 */
  productName?: string;
  /** 咨询类型：1售前 / 2售后 / 3数商入驻 */
  type?: number;
  /** 咨询状态：0待处理 / 1处理中 / 2已处理 */
  status?: number;
  /** 创建人 */
  createUser?: string;
  /** 开始日期 */
  startDate?: string;
  /** 结束日期 */
  endDate?: string;
  pageNum?: number;
  pageSize?: number;
  orderByColumn?: string;
  isAsc?: string;
}

/** 列表行（接口返回） */
export interface ConsultVO {
  id: number | string;
  /** 咨询编号 */
  no?: string;
  /** 关联订单 ID（跳转订单详情用，string 避免精度丢失） */
  orderId?: number | string;
  /** 订单编号 */
  orderNo?: string;
  /** 咨询类型 */
  type?: string | number;
  /** 数据类型 */
  dataType?: string;
  /** 产品编号 */
  productNo?: string;
  /** 产品名称 */
  productName?: string;
  /** 咨询内容 */
  content?: string;
  /** 咨询状态 */
  status?: string | number;
  /** 创建人 */
  createUser?: string;
  /** 创建时间 */
  createTime?: string;
}

/** 回复项 */
export interface ConsultReplyVO {
  id?: number | string;
  content?: string;
  userId?: number | string;
  userName?: string;
  replyTime?: string;
  /** 头像地址，仅用于沟通记录展示 */
  avatar?: string;
}

/** 详情（含对话记录） */
export interface ConsultDetailVO extends ConsultVO {
  replyList?: ConsultReplyVO[];
}

/** 回复入参 */
export interface ConsultReplyPayload {
  consultId: number | string;
  content: string;
}

/**
 * 新增咨询入参（Apifox RemoteConsultBo）
 * POST /data-trade/consult
 */
export interface ConsultCreatePayload {
  /** 订单ID（售后咨询；string 避免精度丢失） */
  orderId?: string;
  /** 数据产品ID */
  productId?: number;
  /** 咨询内容 */
  content: string;
  /** 咨询类型：2售后 / 3数商入驻 */
  type: number;
  /** 数据类型：1数据产品 / 2数据资源 */
  dataType?: number;
}

/** 数据产品列表查询入参 */
export interface DataProductListQuery {
  productName?: string;
  pageNum?: number;
  pageSize?: number;
}

/** 数据产品下拉选项 */
export interface DataProductOption {
  /** 产品主键，提交时作为 productId */
  prodId: number;
  /** 产品名称 */
  productName?: string;
  prodNo?: string;
  /** 售后场景：订单ID（string 避免精度丢失） */
  orderId?: string;
  /** 订单号（下拉展示） */
  orderNo?: string;
  /** 提供方名称（仅展示，不提交） */
  sellerCompanyName?: string;
}
