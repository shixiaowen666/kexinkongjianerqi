/**
 * 标题：      consultingService/types.ts
 * 功能：      咨询管理模块类型定义
 * 说明：      对接 GET /data-trade/consult/list、GET /data-trade/consult/{consultId}
 * 开发信息：   Updated 2026-07-20
 */

/** 咨询类型：1售前 / 2售后 / 3数商入驻 */
export const CONSULT_TYPE = {
  PRE_SALE: 1,
  POST_SALE: 2,
  MOVE_IN: 3
} as const;

/**
 * 咨询状态（与字典 mer_consulting_service_status 的 value 对齐）
 * 展示文案请用 useDict('mer_consulting_service_status') + selectDictLabel，勿硬编码中文
 */
export const CONSULT_STATUS = {
  PENDING: 0,
  IN_HAND: 1,
  PROCESSED: 2
} as const;

export type ConsultTypeValue = (typeof CONSULT_TYPE)[keyof typeof CONSULT_TYPE];
export type ConsultStatusValue = (typeof CONSULT_STATUS)[keyof typeof CONSULT_STATUS];

export const CONSULT_TYPE_LABEL_MAP: Record<string, string> = {
  [CONSULT_TYPE.PRE_SALE]: '售前服务咨询',
  [CONSULT_TYPE.POST_SALE]: '售后服务咨询',
  [CONSULT_TYPE.MOVE_IN]: '数商入驻咨询',
  PRE_SALE: '售前服务咨询',
  POST_SALE: '售后服务咨询',
  MOVE_IN: '数商入驻咨询'
};

/** 类型枚举/数值 → 展示文案（仅展示用，不改字段名） */
export const resolveConsultTypeLabel = (type?: string | number) => {
  if (type == null || type === '') {
    return '-';
  }
  return CONSULT_TYPE_LABEL_MAP[String(type)] || String(type);
};

/** 列表查询入参（与后端一致） */
export interface ConsultListQuery {
  /** 咨询编号 */
  no?: string;
  /** 数据资源/产品名称 */
  productName?: string;
  /** 咨询类型：1售前 / 2售后 / 3数商入驻 */
  type?: ConsultTypeValue | number;
  /** 咨询状态：字典 mer_consulting_service_status */
  status?: ConsultStatusValue | number | string;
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

/** 列表/详情 VO（与后端一致） */
export interface ConsultVO {
  id: number | string;
  /** 咨询编号 */
  no?: string;
  /** 关联订单 ID（跳转订单详情用） */
  orderId?: number | string;
  /** 关联订单编号 */
  orderNo?: string;
  /** 咨询类型 */
  type?: string | number;
  /** 产品编号 */
  productNo?: string;
  /** 数据产品名称 */
  productName?: string;
  /** 数据类型 */
  dataType?: string;
  /** 问题描述/咨询内容 */
  content?: string;
  /** 咨询状态（字典 mer_consulting_service_status） */
  status?: string | number;
  /** 创建人 */
  createUser?: string;
  /** 创建时间 */
  createTime?: string;
}

/** 回复项 VO */
export interface ConsultReplyVO {
  id?: number | string;
  content?: string;
  userId?: number | string;
  userName?: string;
  replyTime?: string;
  /** 头像地址，仅用于沟通记录展示 */
  avatar?: string;
}

/** 详情 VO */
export interface ConsultDetailVO extends ConsultVO {
  replyList?: ConsultReplyVO[];
}

/** 回复入参 */
export interface ConsultReplyPayload {
  consultId: number | string;
  content: string;
}

/** 分页响应 */
export interface ConsultListResult {
  total: number;
  rows: ConsultVO[];
  code?: number;
  msg?: string;
}

/**
 * 页面查询表单
 * 字段名与接口入参对齐；validTime 仅前端日期控件使用，请求时拆成 startDate/endDate
 */
export interface QueryParam {
  no: string;
  productName: string;
  /** 字典 mer_consulting_service_status */
  status: string | number;
  createUser: string;
  validTime: string[];
  pageNum: number;
  pageSize: number;
}
